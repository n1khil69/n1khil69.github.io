import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const output = new URL('../public/', import.meta.url);
const file = name => fileURLToPath(new URL(name, output));
const paper = '#f5f5f2';
const ink = '#161615';
const orange = '#ff4b1e';
const mark = 'M0 38 7 2H17L27 23 31 2H41L34 38H24L14 17 10 38ZM41 28H59Q62 28 62 25.5Q62 24 59 24H52Q40 24 42 13Q44 2 56 2H74L72 12H55Q52 12 52 14Q52 16 55 16H62Q74 16 72 27Q70 38 58 38H39Z';

function icon(size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="18" fill="${ink}"/>
  <path transform="translate(13 30)" fill="white" d="${mark}"/>
</svg>`;
}

if (!process.argv.includes('--card-only')) {
  await writeFile(file('favicon.svg'), icon(48));
  for (const size of [192, 512]) {
    await sharp(Buffer.from(icon(size))).png().toFile(file(`icon-${size}.png`));
  }
}

// Compose at twice the final resolution so the curved letter edges stay sharp.
const width = 2400, height = 1260;
const card = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${paper}"/>
  <path transform="translate(57 46)" fill="${ink}" d="${mark}"/>
  <circle cx="1129" cy="362" r="14" fill="${orange}"/>
  <path d="M58 520H1143" stroke="#c3c3bf"/>
  <g font-family="Consolas, monospace" font-size="19" letter-spacing=".5" fill="${ink}">
    <text x="1142" y="74" text-anchor="end">IDENTITY GOVERNANCE ENGINEER</text>
    <text x="58" y="573">Senior Associate &#183; PwC</text>
    <text x="1142" y="573" text-anchor="end">Gurugram, India</text>
  </g>
</svg>`;
const name = `<svg xmlns="http://www.w3.org/2000/svg" width="3300" height="490">
  <text x="35" y="392" font-family="Arial, sans-serif" font-weight="bold" font-size="370" letter-spacing="-22" fill="${ink}">NIKHIL SHARMA</text>
</svg>`;
const lettering = await sharp(Buffer.from(name)).trim().resize(2104,244,{fit:'fill'}).png().toBuffer();
const source = await sharp(Buffer.from(card))
  .composite([{input:lettering, left:116, top:508}])
  .removeAlpha().raw().toBuffer();

// Sample the type through a convex lens. Refraction is slight at the
// optical centre, then accelerates across the bevel at the rim.
function lens(cx,cy,radius) {
  const pixels = Buffer.from(source);
  const bell = x => Math.exp(-x*x);
  for (let y=2*(cy-radius-20); y<2*(cy+radius+50); y++) {
    for (let x=2*(cx-radius-25); x<2*(cx+radius+45); x++) {
      const u = (x/2-cx)/radius, v = (y/2-cy)/radius;
      const r = Math.hypot(u,v);
      const p = (y*width + x)*3;
      if (r>=1) {
        const d = Math.hypot(u-.035,v-.09)-.97;
        const shadow = .14*bell(d/.095)+.05*bell(d/.19)+.14*bell((r-1)/.017);
        for (let c=0;c<3;c++) pixels[p+c] *= 1-shadow;
        continue;
      }
      const slope = (u*.64+v*.77)/r || 0;
      const rim = r**14;
      const power = .855 + .125*r*r - .14*rim + .157*r**54;
      const fringe = .002 + .009*rim;
      const glint = .56*bell((r-.963)/.016) + .89*bell((r-.992)/.006);
      const reflection = .24*bell((r-.915)/.082)*bell((slope+.65)/.35);
      const shade = .045*r*r + .23*bell((r-.938)/.042) + .46*bell((r-.98)/.008);
      for (let c=0;c<3;c++) {
        const scale = 2*radius*(power + (c-1)*fringe);
        const sx = Math.round(2*cx + scale*u), sy = Math.round(2*cy + scale*v);
        const sample = source[(sy*width+sx)*3+c];
        const transmitted = sample*(1-shade) + (c*2+1)*r*r;
        const shine = Math.min(1,glint + reflection + .15*bell((slope+.83)/.21)*r**3);
        pixels[p+c] = Math.min(255,transmitted + (255-transmitted)*shine);
      }
    }
  }
  return pixels;
}
const pixels = lens(769,312,132);
await sharp(pixels,{raw:{width,height,channels:3}}).resize(1200,630).png().toFile(file('og.png'));
