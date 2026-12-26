// Các loài quái thường: đặt được trong F2 (tab Quái), dùng chung cho quái ven đường, quân canh hang ổ, sự kiện, nhiệm vụ.
import { Color } from '../ch1/gd.js';

const RED = [0.95, 0.24, 0.28], GREEN = [0.62, 0.86, 0.3], BONE = [0.85, 0.85, 0.72];
/**
 * shift: 'day' chỉ ra ban ngày, 'night' chỉ ra ban đêm. px: cỡ điểm ảnh (m); tall: thanh máu cao bao nhiêu mét.
 * rows: 24 là tờ hình có thêm tám hàng ra đòn (tools/monsters). windup: giây lấy đà; cd: giây nghỉ giữa hai đòn; skit: chém xong thì nhảy lùi mấy giây.
 * hit: đòn riêng thay cho nhát chém (ch1/shots.js).
 *   { kind: 'bắn', shot, range, near, pace }: bắn thẳng, đứng cách Kael từ near tới range mét; back: bay về tay như bùa lượn; hunt: lượn theo Kael (rad/giây); slow: làm chậm mấy giây.
 *   { kind: 'ném', shot, range, near, r }: ném vòng cung xuống chỗ Kael đang đứng, vòng đỏ bán kính r báo trước.
 *   { kind: 'giậm', range, r }: nện xuống đất trước mặt, trúng cả vòng tròn.
 * heal: chữa thương cho đồng bọn; roar: gầm lên cho đồng bọn hăng máu.
 */
export const MOBS = {
  wolf: { name: 'Sói Rừng', note: 'chỉ ra ban ngày', shift: 'day', sheet: 'wolf_grey', hp: 45, dmg: 8, speed: 3.1, aggro: 6, gold: 5, bar: [0.95, 0.24, 0.28] },
  ghost: { name: 'Bóng Ma Không Mặt', note: 'chỉ ra ban đêm', shift: 'night', sheet: 'ghost', hp: 50, dmg: 9, speed: 2.4, aggro: 6.5, gold: 6, glow: true, tint: [0.62, 0.78, 1], bar: [0.55, 0.8, 1] },
  bandit: { name: 'Tên cướp rừng', sheet: 'ranger', hp: 55, dmg: 9, speed: 2.7, aggro: 7.5, gold: 6, tint: [0.78, 0.7, 0.66], bar: [0.95, 0.24, 0.28] },
  raider: { name: 'Cướp Đường', sheet: 'vex', hp: 75, dmg: 11, speed: 3, aggro: 8, gold: 9, tint: [0.92, 0.72, 0.66], bar: [0.95, 0.24, 0.28] },
  brute: { name: 'Gã Đồ Tể', note: 'trâu bò, đánh đau', sheet: 'smith', hp: 140, dmg: 15, speed: 2.1, aggro: 7, gold: 16, px: 0.042, tint: [0.95, 0.76, 0.7], bar: [0.95, 0.24, 0.28] },
  deserter: { name: 'Lính Đào Ngũ', sheet: 'guard2', hp: 95, dmg: 12, speed: 2.5, aggro: 8, gold: 12, tint: [0.72, 0.72, 0.78], bar: [0.8, 0.8, 0.9] },
  slime: { name: 'Nhớt Đầm Lầy', sheet: 'slime', hp: 40, dmg: 7, speed: 1.9, aggro: 6, gold: 4, px: 0.045, bar: [0.4, 0.85, 1] },
  thrall: { name: 'Xác Sống', sheet: 'thrall', hp: 70, dmg: 10, speed: 2.4, aggro: 7, gold: 6, tint: [0.72, 0.66, 0.86], bar: [0.7, 0.35, 0.95] },
  knight: { name: 'Kẻ Canh Mộ', note: 'khó', sheet: 'knight', hp: 170, dmg: 15, speed: 2.2, aggro: 8, gold: 25, tint: [0.62, 0.52, 0.78], bar: [0.85, 0.4, 1] },
  alpha: { name: 'Sói Đầu Đàn', note: 'rất khó', sheet: 'wolf_silver', hp: 260, dmg: 16, speed: 3.4, aggro: 6.5, gold: 40, px: 0.056, bar: [0.8, 0.86, 1] },
  goblin: { name: 'Goblin Lính', note: 'nhanh, chém xong nhảy lùi', sheet: 'goblin', rows: 24, tall: 1.6, hp: 42, dmg: 8, speed: 3.5, aggro: 8, gold: 5, windup: 0.4, cd: 1.1, skit: 0.7, bar: GREEN },
  goblin_bow: { name: 'Goblin Cung Thủ', note: 'bắn cung', sheet: 'goblin_bow', rows: 24, tall: 1.6, hp: 34, dmg: 8, speed: 2.9, aggro: 12, leash: 12, gold: 6, windup: 0.85, cd: 1.7, bar: GREEN, hit: { kind: 'bắn', shot: 'tên', range: 10, near: 5, pace: 13 } },
  goblin_spear: { name: 'Goblin Ném Lao', note: 'ném lao', sheet: 'goblin_spear', rows: 24, tall: 1.75, hp: 46, dmg: 11, speed: 3, aggro: 10.5, leash: 11, gold: 6, windup: 0.75, cd: 2, bar: GREEN, hit: { kind: 'bắn', shot: 'lao', range: 7.5, near: 3.4, pace: 11 } },
  goblin_bomb: { name: 'Goblin Ném Bom', note: 'bom nổ cả vòng', sheet: 'goblin_bomb', rows: 24, tall: 1.6, hp: 44, dmg: 14, speed: 2.5, aggro: 10.5, leash: 11, gold: 8, windup: 0.7, cd: 2.6, bar: GREEN, hit: { kind: 'ném', shot: 'bom', range: 8.5, near: 4, r: 1.9 } },
  goblin_shaman: { name: 'Goblin Pháp Sư', note: 'cầu lửa lượn theo, chữa thương cho đồng bọn', sheet: 'goblin_shaman', rows: 24, tall: 1.8, hp: 58, dmg: 10, speed: 2.4, aggro: 11, leash: 11, gold: 12, windup: 0.9, cd: 2.4, heal: true, bar: [0.5, 1, 0.45], hit: { kind: 'bắn', shot: 'phép', range: 9, near: 5, pace: 6, hunt: 1 } },
  orc: { name: 'Orc Chiến Binh', note: 'chậm mà đau', sheet: 'orc', rows: 24, px: 0.04, tall: 2.2, hp: 135, dmg: 17, speed: 2.4, aggro: 8, gold: 15, windup: 0.7, cd: 1.6, reach: 1.8, bar: RED },
  orc_axe: { name: 'Orc Ném Rìu', note: 'rìu bay đi rồi quay về', sheet: 'orc_axe', rows: 24, px: 0.039, tall: 2.15, hp: 105, dmg: 13, speed: 2.5, aggro: 10.5, leash: 11, gold: 15, windup: 0.75, cd: 2.8, bar: RED, hit: { kind: 'bắn', shot: 'rìu', range: 7, near: 2.6, pace: 9, back: true } },
  orc_chief: { name: 'Orc Đầu Lĩnh', note: 'rất khó, gầm cho đồng bọn hăng máu', sheet: 'orc_chief', rows: 24, px: 0.046, tall: 2.75, hp: 300, dmg: 22, speed: 2.3, aggro: 9, leash: 10, gold: 45, windup: 0.95, cd: 1.9, roar: true, bar: [1, 0.55, 0.2], hit: { kind: 'giậm', range: 2.3, r: 2.1 } },
  skeleton: { name: 'Xương Kiếm Sĩ', note: 'chỉ ra ban đêm', shift: 'night', sheet: 'skeleton', rows: 24, tall: 1.8, glow: true, tint: [0.72, 0.8, 0.94], hp: 60, dmg: 11, speed: 2.6, aggro: 7.5, gold: 7, windup: 0.5, cd: 1.3, bar: BONE },
  skeleton_bow: { name: 'Xương Cung Thủ', note: 'chỉ ra ban đêm, bắn cung xa', shift: 'night', sheet: 'skeleton_bow', rows: 24, tall: 1.8, glow: true, tint: [0.72, 0.8, 0.94], hp: 48, dmg: 11, speed: 2.2, aggro: 13, leash: 13, gold: 8, windup: 1, cd: 2, bar: BONE, hit: { kind: 'bắn', shot: 'tên', range: 11.5, near: 5.5, pace: 14 } },
  lizard: { name: 'Người Thằn Lằn', note: 'ném lao, hợp chỗ gần nước', sheet: 'lizard', rows: 24, px: 0.037, tall: 1.95, hp: 82, dmg: 13, speed: 3, aggro: 10, leash: 11, gold: 11, windup: 0.7, cd: 2, bar: [0.35, 0.85, 0.75], hit: { kind: 'bắn', shot: 'lao', range: 7, near: 3, pace: 12 } },
  spider: { name: 'Nhện Độc', note: 'phun tơ làm chậm chân', sheet: 'spider', rows: 24, px: 0.042, tall: 1.5, hp: 62, dmg: 9, speed: 3.2, aggro: 9, leash: 10, gold: 8, windup: 0.6, cd: 2.2, bar: [0.75, 0.45, 0.95], hit: { kind: 'bắn', shot: 'nọc', range: 6, near: 2, pace: 8, slow: 2.4 } },
  troll: { name: 'Troll Đá', note: 'rất khó, ném tảng đá', sheet: 'troll', rows: 24, px: 0.054, tall: 2.9, hp: 340, dmg: 24, speed: 1.9, aggro: 11, leash: 11, gold: 50, windup: 1.15, cd: 2.6, bar: [0.7, 0.75, 0.85], hit: { kind: 'ném', shot: 'đá', range: 9, near: 0, r: 2.3 } },
  golem: { name: 'Golem Đá', note: 'rất khó, đấm đất làm sóng đá chạy tới', sheet: 'golem', rows: 24, px: 0.054, tall: 2.65, hp: 420, dmg: 22, speed: 1.6, aggro: 9, leash: 10, gold: 55, windup: 1.05, cd: 2.4, bar: [0.92, 0.72, 0.4], hit: { kind: 'bắn', shot: 'sóng', range: 6.5, near: 0, pace: 7.5 } },
};

/** Phần chung của một con quái loài k, để dựng bằng SideQuests._spawn_enemy; chỗ nào thả thì thêm aggro, leash, bounds. */
export const mobCfg = (k) => ({
  display_name: k.name, sheet_path: `res://assets/anim8/${k.sheet}.png`, tint: new Color(...(k.tint ?? [1, 1, 1])), max_hp: k.hp, dmg: k.dmg, speed: k.speed, gold_drop: k.gold, px: k.px ?? 0.035, glow: !!k.glow, bar_color: new Color(...k.bar),
  rows: k.rows ?? 16, tall: k.tall ?? 2.05, windup_t: k.windup ?? 0.45, cd_base: k.cd ?? 1.3, reach: k.reach ?? 1.5, skit: k.skit ?? 0, hit: k.hit ?? null, heal: !!k.heal, roar: !!k.roar,
});
export const MOB_SHEETS = [...new Set(Object.values(MOBS).map((k) => k.sheet))];
