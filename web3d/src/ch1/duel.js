// Đấu tay đôi với nhân vật: Kael động tới thứ người ấy liều mạng giữ thì người ấy đánh Kael. Trái ý thường thì không đánh (người chơi yêu cầu).
// Người ấy tạm nấp đi, một SideEnemy mặc đúng hình của họ ra đánh thay. Thua thì họ chịu, đứng lại đúng chỗ vừa ngã và truyện đi tiếp theo lựa chọn của Kael.
import { $add, Color, Dict, Rect2, Vector3 } from './gd.js';

const FAR = 34;      // Kael chạy xa chừng này mét là bỏ cuộc

/** Vỏ chung cho hai kiểu nhân vật: người trong làng (từ điển của host._npcs) và Actor (map/actor.js). */
function body(who) {
  if (who.node && who.spr && !who.draw) {
    const kids = who.node.get_children().map((n) => [n, n.visible]);
    return {
      spr: who.spr, at: () => who.node.global_position.copy(),
      hide() { who.talk_hold = 1e6; for (const [n] of kids) n.visible = false; },
      show(p, dir) { for (const [n, on] of kids) n.visible = on; if (p) { who.node.position = $add(who.node.position, new Vector3(p.x - who.node.global_position.x, 0, p.z - who.node.global_position.z)); who.dir = dir; } who.moving = false; who.talk_hold = 3; },
    };
  }
  return { spr: who.spr, at: () => new Vector3(who.x, who.y, who.z), hide() { who.hidden = true; }, show(p, dir) { who.hidden = false; if (p) { who.x = p.x; who.z = p.z; who.dir = dir; } } };
}

/**
 * Đánh nhau với who cho tới khi người ấy chịu thua. Trả về false nếu Kael bỏ chạy (nói chuyện lại thì được chọn lại).
 * o: {name, hp, dmg, speed, toast, hit: đòn riêng như trong map/mobs.js, windup, cd, stay: không cho bỏ cuộc, chạy xa thì coi như xong}.
 */
export async function duel(h, who, { name, hp = 100, dmg = 10, speed = 2.6, toast = `${name} lao vào đánh Kael!`, hit = null, windup = 0.5, cd = 1.35, stay = false }) {
  const side = h._side, b = body(who), start = b.at(), kael = h._player.position.copy(), zone = h._cur_zone, o = h.ZONE_OFFSETS[zone], lock = h._cinematic_lock, ph = h.map.physics;
  const sheet = who.sheet ? `res://assets/anim8/${who.sheet}.png` : '';
  const node = side._spawn_enemy(zone, 'đấu tay đôi', new Dict({
    display_name: name, ...(sheet ? { sheet_path: sheet } : {}), max_hp: hp, dmg, speed, hit, windup_t: windup, cd_base: cd, gold_drop: 0, aggro: 60, leash: 60, yields: true, scares: 0,
    px: b.spr.pixel_size, tint: b.spr.modulate.copy(), bar_color: new Color(0.9, 0.62, 0.3), bounds: new Rect2(start.x - o.x - 9, start.z - o.z - 9, 18, 18),
  }), new Vector3(start.x - o.x, start.y - o.y, start.z - o.z)), row = side._enemies.at(-1);
  if (!sheet) { node._spr.texture = b.spr.texture; node._base_tex = b.spr.texture; }
  node._spr.offset = b.spr.offset; node._dir = who.dir ?? 0;
  /** Chỗ đứng được: không trong tường, không ra khỏi sàn, không rơi xuống nước. */
  const solid = (p) => {
    const y = ph.groundAt(p.x, p.z, p.y + 0.4, 1.4), keep = ph.curY; if (y === null || y < start.y - 1.2) return null;
    ph.curY = y; const bad = ph.blocked({ x: p.x, y: p.z }); ph.curY = keep; return bad ? null : y;
  };
  let good = solid(start) === null ? null : start, won = false;
  b.hide(); side.fight_on = true; h._cinematic_lock = false; h._play_sfx('clang', -8, 0.8); h._toast(toast); h._sync_hud();
  try {
    for (;;) {
      await h.get_tree().process_frame;
      if (node.dead) { won = true; break; }
      if (h._cur_zone !== zone && !h.OUTDOOR_ZONES.includes(h._cur_zone)) break;
      row.zone = h._cur_zone;
      const p = node.global_position, y = solid(p), k = h._player.position;
      if (y !== null) { node.position.y += y - p.y; good = node.global_position.copy(); } else if (good) node.position = new Vector3(good.x - o.x, good.y - o.y, good.z - o.z);
      if (Math.hypot(k.x - p.x, k.z - p.z) > FAR) { won = stay; break; }
      if (h._p_hp <= 1) {      // Kael gục: đánh lại từ đầu, như với các trùm
        h._cinematic_lock = true; h._play_sfx('hiss', -2, 0.5); h._flash(new Color(0.25, 0, 0.08, 0.92), 1.2);
        await h.get_tree().create_timer(0.8).timeout; await h._say([['Kael', 'Chưa... ta chưa thể gục ở đây được.']]);
        h._p_hp = h._p_max_hp; h._p_st = h._p_max_st; h._player.position = kael.copy(); h._player.velocity = Vector3.ZERO.copy();
        node.hp = node.max_hp; node._windup = node._strike = 0; node._atk_cd = 1.2; node.position = new Vector3(start.x - o.x, start.y - o.y, start.z - o.z); good &&= start;
        h._cinematic_lock = false; h._sync_hud();
      }
    }
  } finally {
    const end = good ?? start, k = h._player.position;
    side._enemies.splice(side._enemies.indexOf(row), 1); side.fight_on = false;
    b.show(won ? end : null, h._vec_to_dir8({ x: k.x - end.x, y: k.z - end.z, length: () => Math.hypot(k.x - end.x, k.z - end.z) })); node.queue_free();
    h._cinematic_lock = lock;
  }
  if (won) { h._p_hp = Math.max(h._p_hp, 30); h._player.velocity = Vector3.ZERO.copy(); } else h._toast(`${name} thôi không đuổi nữa.`);
  h._sync_hud();
  return won;
}
