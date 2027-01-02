import { randomFillSync } from "node:crypto";
import { crc32, deflateSync } from "node:zlib";

export const pdf = (name: string) => ({
  name,
  mimeType: "application/pdf",
  buffer: Buffer.from("%PDF-1.7\nmade up for a test"),
});

export function picture(width: number, height: number) {
  const row = 1 + width * 3;
  const pixels = randomFillSync(Buffer.alloc(row * height));
  for (let y = 0; y < height; y++) pixels[y * row] = 0;
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8);

  const part = (type: string, content: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), content]);
    const size = Buffer.alloc(4);
    const check = Buffer.alloc(4);
    size.writeUInt32BE(content.length);
    check.writeUInt32BE(crc32(body));
    return Buffer.concat([size, body, check]);
  };
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    part("IHDR", header),
    part("IDAT", deflateSync(pixels, { level: 0 })),
    part("IEND", Buffer.alloc(0)),
  ]);
}
