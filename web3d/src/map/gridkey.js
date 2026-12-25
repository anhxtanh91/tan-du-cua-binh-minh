// Đánh khoá cho đỉnh lưới (ix, iz) của địa hình, đồi, núi: một số nguyên dùng làm khoá Map. Đủ chỗ cho ix từ -2048 tới 14335, iz từ -8192.
export const SIDE = 16384, COL = 2048, ROW = 8192;
export const key = (ix, iz) => (iz + ROW) * SIDE + ix + COL;
export const unkey = (k) => [(k % SIDE) - COL, Math.floor(k / SIDE) - ROW];
