// Mép nước của cảng Aethelport, tách riêng để bản đồ lớn (map/south.js) uốn bờ biển theo mà không phải nạp cả thành phố.
/** Cầu cảng thẳng ở giữa (|z| <= QUAY.z), bãi cát lượn hai đầu. */
export const QUAY = { x: -212, z: 150 };
/** Mép bãi cát cách tâm thành bao xa về phía tây. */
export const beach = (z) => 183 - 4 * Math.sin(z * 0.06) - 3 * Math.sin(z * 0.17 + 1);
export const coast = (z) => (Math.abs(z) <= QUAY.z ? QUAY.x : -beach(z));
