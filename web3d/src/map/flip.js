// Peacehaven soi gương trái phải quanh trục x = MIRROR / 2 (map/village.js). Toạ độ làng ghi trong mã (lịch dân làng, điểm nhiệm vụ) là toạ độ
// trước khi lật, khớp với bản nướng, nên phải bọc trong các hàm này.
import { Vector3 } from '../gd/math.js';

export const MIRROR = 37;
export const flipX = (x) => MIRROR - x;
export const flip3 = (x, y, z) => new Vector3(flipX(x), y, z);
/** Hướng nhìn dir8 (0 nam, 2, 4 bắc, 6) sau khi lật. */
export const flipDir = (d) => (8 - d) % 8;
