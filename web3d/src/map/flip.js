// Peacehaven giữ nguyên toạ độ gốc khi cả bản đồ bỏ soi gương (scenes/chapter1.js): vị trí nhà cửa trong làng không đổi.
import { Vector3 } from '../gd/math.js';

export const MIRROR = 37;
export const flipX = (x) => x;
export const flip3 = (x, y, z) => new Vector3(x, y, z);
/** Hướng nhìn dir8 giữ nguyên khi không lật làng. */
export const flipDir = (d) => d;
