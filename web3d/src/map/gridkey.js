// Đánh khoá cho đỉnh lưới (ix, iz) của địa hình, đồi, núi: một số nguyên dùng làm khoá Map. Đủ chỗ cho ix từ -2048 tới 6143, iz từ -2400.
export const SIDE = 8192, COL = 2048, ROW = 2400;
export const key = (ix, iz) => (iz + ROW) * SIDE + ix + COL;
export const unkey = (k) => [(k % SIDE) - COL, Math.floor(k / SIDE) - ROW];
