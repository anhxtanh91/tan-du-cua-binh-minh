// Khung hình soi gương trái phải: cả thế giới Chương 1 (làng, rừng, biển) đổi bên mà toạ độ trong mã giữ nguyên.
// Chỉ tấm canvas bị lật, nên chỗ nào đổi qua lại giữa thế giới và màn hình (phím, chuột, nhãn chữ) phải nhân x với mirror.k.
export const mirror = { k: 1 };
/** Bật, tắt soi gương cho canvas el. */
export function setMirror(el, on) { mirror.k = on ? -1 : 1; el.style.transform = on ? 'scaleX(-1)' : ''; }
