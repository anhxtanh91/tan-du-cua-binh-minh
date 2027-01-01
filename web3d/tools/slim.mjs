// Lúc dựng bản web: ảnh PNG trong dist chuyển thành WebP không mất nét (từng điểm ảnh giữ nguyên, nhẹ hơn khoảng một nửa).
// Tên file vẫn là .png để mã game khỏi phải đổi: trình duyệt nhận loại ảnh theo nội dung chứ không theo đuôi. Ảnh gốc trong public/ để nguyên PNG cho dễ sửa.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

export async function slim(out) {
  const files = readdirSync(out, { recursive: true }).filter((n) => /\.png$/i.test(n) && !/^app-icon/.test(n)).map((n) => join(out, n));
  let was = 0, now = 0;
  const work = async () => {
    for (let f; (f = files.pop());) {
      const png = readFileSync(f), webp = await sharp(png, { limitInputPixels: false }).webp({ lossless: true, exact: true, effort: 4 }).toBuffer(), less = webp.length < png.length;
      if (less) {
        const [a, b] = await Promise.all([png, webp].map((d) => sharp(d, { limitInputPixels: false }).ensureAlpha().raw({ depth: 'uchar' }).toBuffer()));
        if (!a.equals(b)) { console.warn('giữ PNG, WebP không khớp:', f); was += png.length; now += png.length; continue; }
        writeFileSync(f, webp);
      }
      was += png.length; now += less ? webp.length : png.length;
    }
  };
  await Promise.all(cpus().map(work));
  console.log(`ảnh: ${(was / 1e6).toFixed(1)} MB còn ${(now / 1e6).toFixed(1)} MB`);
}
