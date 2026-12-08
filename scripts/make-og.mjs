const output = new URL('../public/', import.meta.url);
import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const file = name => fileURLToPath(new URL(name, output));
function icon(size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
    <rect width="100" height="100" rx="16" fill="#20211f"/>
    <text x="12" y="72" fill="#f7f7f4" font-family="Arial,sans-serif" font-size="56" letter-spacing="-4">NS</text>
  </svg>`;
}
const card = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <rect width="1200" height="630" fill="#f7f7f4"/>
  <path d="M64 80H1136M64 550H1136" stroke="#babbb6"/>
  <g font-family="Arial,sans-serif" fill="#20211f">
    <text x="64" y="158" font-size="32">Nikhil Sharma</text>
    <text x="62" y="310" font-size="90" letter-spacing="-5">Identity governance</text>
    <text x="62" y="405" font-size="90" letter-spacing="-5">at PwC.</text>
    <text x="64" y="503" font-size="24">Senior Associate, Identity and Access Management · Gurugram, India</text>
  </g>
</svg>`;
await sharp(Buffer.from(card)).png().toFile(file('og.png'));
await writeFile(file('favicon.svg'), icon(48));
for (const size of [192, 512]) {
  await sharp(Buffer.from(icon(size))).png().toFile(file(`icon-${size}.png`));
}
