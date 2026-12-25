// Nơi đang mở: cảng Aethelport hay trấn Dawnlight. Mỗi trang chọn một nơi bằng open() trước khi dựng cảnh, bản đồ lớn có nhiều nơi thì gọi open() trước mỗi lần đụng tới một nơi; nav, ground, crowd, cityHud
// và scenes/city.js chỉ đọc số liệu từ đây nên dùng chung được cho mọi thành phố.
import { CELL } from './kit.js';

/**
 * site: { WORLD: khung đất, height(x, z): chỗ đặt chân, level(x, z)?: mặt đất nếu khác chỗ đặt chân, district(x, z), makePlan(), makePeople(plan, world, doorOf), TALK, TERRACES, models(batch, plan), more(plan, cửa lệch của nhà)?: rải lớp chi tiết thứ hai,
 *   heart: [x, z] điểm chắc chắn đi được, deep(x, z): nước sâu, sea: biển hoặc null, SPOTS, start, ABOUT, NAMES, LABELS, wallColor, hint, F2,
 *   floor(x, z)?: mặt sàn dựng trên nước, null nếu ở đó chỉ có đất của bản đồ lớn,
 *   water(grp)?: làng dựng trên mặt biển: trang riêng tự vẽ biển bằng hàm này, trên bản đồ lớn thì đã có đất và biển của bản đồ,
 *   forest: có nền rừng, đá rêu và hình người Elf, air(scene): hạt bay trong không khí, trả về hàm (điểm nhìn, độ tối) gọi mỗi khung hình }
 */
/** NX, NZ: số ô đất; NW, NH: số ô 1 m của lưới đi lại. */
export let site = null, WORLD = null, NX = 0, NZ = 0, NW = 0, NH = 0, height = null;
export function open(s) { site = s; WORLD = s.WORLD; NX = (WORLD.x1 - WORLD.x0) / CELL; NZ = (WORLD.z1 - WORLD.z0) / CELL; NW = WORLD.x1 - WORLD.x0; NH = WORLD.z1 - WORLD.z0; height = s.height; }
