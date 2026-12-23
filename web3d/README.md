# Bản three.js (đang chuyển dần từ bản Godot)

Đợt 1: Rừng Dawnlight chạy trên web bằng three.js, dùng chung ảnh trong `../assets/`.

- Chạy thử: `npm install` rồi `npm run dev`, mở địa chỉ Vite in ra.
- Dựng bản web: `npm run build` (ra `dist/`). Khi gộp vào main, GitHub Pages đưa bản này lên `/three/`, cạnh bản Godot.
- Điều khiển: WASD hoặc phím mũi tên để đi, giữ Shift để chạy, T để tua đồng hồ thêm 1 giờ.
- Tham số URL khi thử: `?at=hub` (hoặc `village_spawn`, `well_spawn`…), `?x=..&z=..`, `?t=1380` (phút trong ngày), `?dpr=1`.

## Đã chuyển
- `src/woods.js` ← `scripts/hd2d/woods_big.gd`: đường mòn, khe suối 3 tầng vách, nước, cầu gỗ, thác, đồi cỏ, rừng thông, khung đồi quanh bản đồ.
- `src/terrain.js` ← `octo_terrain.gd` (blob, terrace).
- `src/materials.js` ← `trail_path`, `stream_water`, `sway_sprite` (gdshader).
- `src/post.js` ← `hd2d_3d_dof.gdshader` (tilt-shift, bloom, bụi nắng, vignette).
- `src/daylight.js` ← `_tod_preset` / `_apply_outdoor_light` (ngày và đêm).
- `src/player.js`: Kael đi 8 hướng bằng sheet `assets/anim8/kael.png`.

## Chưa chuyển
Làng, nhà thờ, các khu nhiệm vụ, NPC, hội thoại, chiến đấu, quái, bản lưu, menu.
