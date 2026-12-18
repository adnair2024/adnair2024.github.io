import { readFileSync } from 'node:fs';

/** Pixel size of a baseline or progressive JPEG, read from its header at build time. */
export function jpegSize(path: string): { width: number; height: number } | null {
  let d: Buffer;
  try { d = readFileSync(path); } catch { return null; }
  let i = 2;
  while (i + 9 < d.length) {
    if (d[i] !== 0xff) return null;
    const marker = d[i + 1];
    const len = d.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xc3) return { height: d.readUInt16BE(i + 5), width: d.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  return null;
}
