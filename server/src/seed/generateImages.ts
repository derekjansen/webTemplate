/**
 * Generates PLACEHOLDER product images: cyanotype-style (sun print) SVG illustrations.
 *   npm run images
 * Writes 3 images per product to server/media/products/ and a hero image to server/media/site/.
 * These are stand-ins until real product photos exist. See TODO.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import { env } from '../config/env.js';
import { IMAGES_PER_PRODUCT, PLACEHOLDER_PRODUCTS, type ArtItem, type ArtMotif, type ArtTone } from './products.js';

// ---------- helpers ----------

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}
function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Rand = ReturnType<typeof rng>;
const r1 = (n: number) => Math.round(n * 10) / 10;
const between = (rand: Rand, a: number, b: number) => a + rand() * (b - a);

interface Tone {
  a: string; // fill gradient start
  b: string; // fill gradient end
  ink: string; // motif color
  inkOpacity: number;
  vein: string; // detail lines inside motifs
}
const TONES: Record<ArtTone, Tone> = {
  indigo: { a: '#163a6a', b: '#2d5f9f', ink: '#f5f8fc', inkOpacity: 0.92, vein: '#2a568f' },
  sky: { a: '#2c6aa6', b: '#5f9ed6', ink: '#ffffff', inkOpacity: 0.9, vein: '#4a86c0' },
  sage: { a: '#55735a', b: '#88a585', ink: '#f4f2e8', inkOpacity: 0.9, vein: '#6f8e70' },
  tan: { a: '#b07a46', b: '#d3a372', ink: '#5a3618', inkOpacity: 0.55, vein: '#b8854f' },
  chestnut: { a: '#6e3c20', b: '#9a5a33', ink: '#2e160a', inkOpacity: 0.6, vein: '#7d4727' },
  espresso: { a: '#35241b', b: '#5a3f30', ink: '#d9b590', inkOpacity: 0.55, vein: '#3f2b21' },
  natural: { a: '#e3d6bd', b: '#efe5d2', ink: '#1f4a80', inkOpacity: 0.85, vein: '#d9caa9' },
  wood: { a: '#163a6a', b: '#2d5f9f', ink: '#f5f8fc', inkOpacity: 0.92, vein: '#2a568f' },
};

const BACKGROUNDS = [
  ['#f4efe6', '#ebe3d4'],
  ['#e8ede5', '#dbe3d8'],
  ['#f3e8e1', '#eadbd1'],
  ['#e5ebf2', '#d7e0ea'],
];

// ---------- motifs (drawn around 0,0, roughly 200 units tall, growing upward) ----------

function fern(rand: Rand, t: Tone): string {
  const L = 210;
  const bend = between(rand, -30, 30);
  let s = `<path d="M0,0 Q${r1(bend)},${-L / 2} 0,${-L}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>`;
  const n = 15;
  for (let i = 1; i < n; i++) {
    const k = i / n;
    const y = -k * L;
    const x = bend * 2 * k * (1 - k); // follow the stem curve
    const size = (1 - k) * 30 + 7;
    const tilt = 30 + k * 15;
    s += `<ellipse cx="${r1(x - size * 0.9)}" cy="${r1(y)}" rx="${r1(size)}" ry="${r1(size * 0.3)}" transform="rotate(${tilt} ${r1(x - size * 0.9)} ${r1(y)})"/>`;
    s += `<ellipse cx="${r1(x + size * 0.9)}" cy="${r1(y)}" rx="${r1(size)}" ry="${r1(size * 0.3)}" transform="rotate(${-tilt} ${r1(x + size * 0.9)} ${r1(y)})"/>`;
  }
  void t;
  return s;
}

function leaf(_rand: Rand, t: Tone): string {
  let s = `<path d="M0,0 C48,-45 50,-130 0,-190 C-50,-130 -48,-45 0,0 Z"/>`;
  s += `<path d="M0,10 L0,-175" stroke="${t.vein}" stroke-width="3" fill="none" opacity=".7"/>`;
  for (let i = 1; i <= 6; i++) {
    const y = -i * 26;
    const w = 30 - Math.abs(i - 3) * 4;
    s += `<path d="M0,${y} L${-w},${y - 22} M0,${y} L${w},${y - 22}" stroke="${t.vein}" stroke-width="2" fill="none" opacity=".55"/>`;
  }
  s += `<path d="M0,0 L0,35" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>`;
  return s;
}

function daisy(rand: Rand, t: Tone): string {
  const petals = 14;
  const cy = -120;
  let s = `<path d="M0,0 Q${r1(between(rand, -25, 25))},-60 0,${cy}" fill="none" stroke="currentColor" stroke-width="4"/>`;
  s += `<ellipse cx="-22" cy="-45" rx="22" ry="7" transform="rotate(-30 -22 -45)"/>`;
  for (let i = 0; i < petals; i++) {
    const a = (360 / petals) * i;
    s += `<ellipse cx="0" cy="${cy - 40}" rx="9" ry="30" transform="rotate(${r1(a)} 0 ${cy})"/>`;
  }
  s += `<circle cx="0" cy="${cy}" r="15" fill="${t.vein}" opacity=".55"/>`;
  return s;
}

function ginkgo(_rand: Rand, t: Tone): string {
  let s = `<path d="M0,0 L0,60" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>`;
  s += `<path d="M0,0 L-78,-88 Q-50,-130 -9,-122 L0,-98 L9,-122 Q50,-130 78,-88 Z"/>`;
  for (let i = -4; i <= 4; i++) {
    const a = (i / 4) * 0.75;
    s += `<path d="M0,-4 L${r1(Math.sin(a) * 105)},${r1(-Math.cos(a) * 105)}" stroke="${t.vein}" stroke-width="1.6" opacity=".45"/>`;
  }
  return s;
}

function grass(rand: Rand): string {
  let s = '';
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 12;
    const h = between(rand, 150, 220);
    const dx = between(rand, -50, 50);
    s += `<path d="M${r1(x)},0 Q${r1(x + dx / 2)},${r1(-h / 2)} ${r1(x + dx)},${r1(-h)} Q${r1(x + dx / 2 + 7)},${r1(-h / 2)} ${r1(x + 7)},0 Z"/>`;
    if (i % 2 === 0) {
      for (let j = 0; j < 6; j++) {
        const yy = -h + j * 11;
        s += `<ellipse cx="${r1(x + dx + 4)}" cy="${r1(yy)}" rx="4" ry="8" transform="rotate(${j % 2 ? 30 : -30} ${r1(x + dx + 4)} ${r1(yy)})"/>`;
      }
    }
  }
  return s;
}

function lace(rand: Rand): string {
  const top = -150;
  let s = `<path d="M0,0 L0,${top}" stroke="currentColor" stroke-width="4"/>`;
  const rays = 11;
  for (let i = 0; i < rays; i++) {
    const a = -Math.PI / 2 + ((i - (rays - 1) / 2) / rays) * 2.6;
    const ex = Math.cos(a) * 85;
    const ey = top + Math.sin(a) * 45 - 10;
    s += `<path d="M0,${top} L${r1(ex)},${r1(ey)}" stroke="currentColor" stroke-width="2"/>`;
    for (let j = 0; j < 7; j++) {
      const b = (j / 7) * Math.PI * 2;
      s += `<circle cx="${r1(ex + Math.cos(b) * 11)}" cy="${r1(ey + Math.sin(b) * 9)}" r="${r1(between(rand, 3, 5))}"/>`;
    }
    s += `<circle cx="${r1(ex)}" cy="${r1(ey)}" r="4"/>`;
  }
  return s;
}

const MOTIFS: Record<ArtMotif, (rand: Rand, t: Tone) => string> = { fern, leaf, daisy, ginkgo, grass, lace };

/** Scatter motifs over a box using a jittered grid so coverage looks hand-placed but even. */
function scatter(motif: ArtMotif, box: [number, number, number, number], rand: Rand, t: Tone, cell: number, scale: [number, number]) {
  const [x, y, w, h] = box;
  const cols = Math.max(1, Math.round(w / cell));
  const rows = Math.max(1, Math.round(h / cell));
  let s = '';
  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (rand() < 0.12) continue; // leave some gaps
      const cx = x + ((col + 0.5 + (row % 2 ? 0.35 : -0.15)) / cols) * w + between(rand, -cell * 0.2, cell * 0.2);
      const cy = y + ((row + 0.6) / rows) * h + between(rand, -cell * 0.2, cell * 0.2);
      const rot = between(rand, -45, 45) + (rand() < 0.25 ? 180 : 0);
      const sc = between(rand, scale[0], scale[1]);
      s += `<g transform="translate(${r1(cx)} ${r1(cy)}) rotate(${r1(rot)}) scale(${r1(sc * 100) / 100})">${MOTIFS[motif](rand, t)}</g>`;
    }
  }
  return s;
}

// ---------- item shapes ----------

interface Shape {
  clip: string; // shape elements for the printed area
  box: [number, number, number, number];
  under?: string;
  over?: string;
}

const STROKE = 'fill="none" stroke="#000" stroke-opacity=".16" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"';
const STITCH = 'fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2.5" stroke-dasharray="9 8"';

function shapeFor(item: ArtItem, t: Tone): Shape {
  switch (item) {
    case 'tee':
      return {
        clip: '<path d="M250,170 L330,140 Q400,190 470,140 L550,170 L665,255 L605,345 L550,315 L550,660 L250,660 L250,315 L195,345 L135,255 Z"/>',
        box: [135, 140, 530, 520],
        over: `<path d="M330,140 Q400,190 470,140" ${STROKE}/><path d="M318,146 Q400,212 482,146" ${STROKE}/><path d="M250,315 L250,250 M550,315 L550,250" ${STROKE}/><path d="M250,640 L550,640" ${STROKE}/>`,
      };
    case 'sweatshirt':
      return {
        clip: '<path d="M250,170 L330,140 Q400,195 470,140 L550,170 Q630,205 668,330 L712,560 L648,580 L595,385 L565,360 L565,665 L235,665 L235,360 L205,385 L152,580 L88,560 L132,330 Q170,205 250,170 Z"/>',
        box: [88, 140, 624, 525],
        over: `<path d="M330,140 Q400,195 470,140" ${STROKE}/><path d="M316,147 Q400,218 484,147" ${STROKE}/><path d="M235,630 L565,630 M235,645 L565,645 M93,540 L156,560 M707,540 L644,560" ${STROKE}/>`,
      };
    case 'tote':
      return {
        under: '<path d="M300,305 C300,130 500,130 500,305" fill="none" stroke="#7a4e30" stroke-width="20" stroke-linecap="round"/><rect x="205" y="290" width="390" height="410" rx="10" fill="#e6dac3"/><rect x="205" y="290" width="390" height="410" rx="10" filter="url(#grain)" opacity=".25"/>',
        clip: '<rect x="245" y="345" width="310" height="310" rx="6"/>',
        box: [245, 345, 310, 310],
        over: `<rect x="290" y="282" width="20" height="45" rx="4" fill="#7a4e30"/><rect x="490" y="282" width="20" height="45" rx="4" fill="#7a4e30"/><rect x="205" y="290" width="390" height="410" rx="10" ${STROKE}/>`,
      };
    case 'crossbody':
      return {
        under: `<path d="M235,335 C220,40 580,40 565,335" fill="none" stroke="${t.a}" stroke-width="18" stroke-linecap="round"/>`,
        clip: '<rect x="195" y="320" width="410" height="310" rx="44"/>',
        box: [195, 320, 410, 310],
        over: `<path d="M196,370 Q400,505 604,370" ${STROKE}/><rect x="213" y="338" width="374" height="274" rx="32" ${STITCH}/><circle cx="400" cy="465" r="13" fill="#c9a24a"/><circle cx="400" cy="465" r="13" ${STROKE}/>`,
      };
    case 'clutch':
      return {
        clip: '<rect x="165" y="290" width="470" height="275" rx="26"/>',
        box: [165, 290, 470, 275],
        over: `<path d="M168,315 L400,455 L632,315" ${STROKE}/><rect x="182" y="307" width="436" height="241" rx="16" ${STITCH}/>`,
      };
    case 'wallet':
      return {
        clip: '<rect x="255" y="230" width="290" height="380" rx="24"/>',
        box: [255, 230, 290, 380],
        over: `<path d="M262,400 L538,400" ${STROKE}/><path d="M330,232 Q400,268 470,232" ${STROKE}/><rect x="270" y="245" width="260" height="350" rx="14" ${STITCH}/>`,
      };
    case 'keychain':
      return {
        under: '<circle cx="400" cy="235" r="62" fill="none" stroke="#c9a24a" stroke-width="13"/><circle cx="400" cy="235" r="62" fill="none" stroke="#000" stroke-opacity=".15" stroke-width="2"/><rect x="384" y="290" width="32" height="55" rx="6" fill="#b8913d"/>',
        clip: '<rect x="320" y="320" width="160" height="340" rx="80"/>',
        box: [320, 320, 160, 340],
        over: `<rect x="334" y="334" width="132" height="312" rx="66" ${STITCH}/><circle cx="400" cy="372" r="11" fill="#c9a24a"/>`,
      };
    case 'ornament':
      return {
        under: '<path d="M400,40 L400,225" stroke="#9d7b4c" stroke-width="3"/><path d="M400,40 C330,90 470,90 400,40" fill="none" stroke="#9d7b4c" stroke-width="3"/>',
        clip: '<circle cx="400" cy="465" r="235"/>',
        box: [165, 230, 470, 470],
        over: '<circle cx="400" cy="465" r="235" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="4"/><ellipse cx="310" cy="365" rx="70" ry="38" fill="#fff" opacity=".22" transform="rotate(-35 310 365)"/><rect x="362" y="208" width="76" height="42" rx="7" fill="#c9a24a"/><path d="M370,218 L430,218 M370,230 L430,230" stroke="#000" stroke-opacity=".18" stroke-width="3"/><circle cx="400" cy="200" r="13" fill="none" stroke="#c9a24a" stroke-width="5"/>',
      };
    case 'ornament-trio': {
      const balls: [number, number, number][] = [
        [225, 520, 150],
        [575, 520, 150],
        [400, 400, 160],
      ];
      return {
        under: balls.map(([x, y, r]) => `<path d="M${x},30 L${x},${y - r}" stroke="#9d7b4c" stroke-width="3"/>`).join(''),
        clip: balls.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join(''),
        box: [75, 240, 650, 430],
        over: balls
          .map(
            ([x, y, r]) =>
              `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="4"/><ellipse cx="${x - r * 0.38}" cy="${y - r * 0.42}" rx="${r * 0.3}" ry="${r * 0.16}" fill="#fff" opacity=".22" transform="rotate(-35 ${x - r * 0.38} ${y - r * 0.42})"/><rect x="${x - 26}" y="${y - r - 26}" width="52" height="32" rx="6" fill="#c9a24a"/>`,
          )
          .join(''),
      };
    }
    case 'disc':
      return {
        under:
          '<path d="M400,40 L400,198" stroke="#8b6b45" stroke-width="5"/><circle cx="400" cy="455" r="250" fill="#d6b484"/><circle cx="400" cy="455" r="250" fill="none" stroke="#9b7046" stroke-width="16"/><circle cx="400" cy="455" r="225" fill="none" stroke="#b58d5e" stroke-width="3" opacity=".6"/><circle cx="400" cy="232" r="10" fill="#7a5532"/>',
        clip: '<circle cx="400" cy="470" r="175"/>',
        box: [225, 295, 350, 350],
        over: '<circle cx="400" cy="470" r="175" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="3"/>',
      };
    case 'print':
      return {
        under: '<rect x="165" y="95" width="470" height="610" rx="6" fill="#c9a676"/><rect x="190" y="120" width="420" height="560" fill="#fbf9f4"/>',
        clip: '<rect x="245" y="175" width="310" height="420"/>',
        box: [245, 175, 310, 420],
        over: '<rect x="165" y="95" width="470" height="610" rx="6" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="4"/><path d="M465,630 Q490,615 515,630" fill="none" stroke="#1f3f6b" stroke-width="2" opacity=".6"/>',
      };
    case 'towel':
      return {
        under: '<path d="M170,140 L630,140" stroke="#8a6a4a" stroke-width="14" stroke-linecap="round"/>',
        clip: '<path d="M225,145 L575,145 L575,660 Q400,676 225,660 Z"/>',
        box: [225, 145, 350, 525],
        over: `<path d="M225,190 L575,190 M225,620 Q400,636 575,620" ${STROKE}/><path d="M340,200 L340,640 M460,200 L460,640" stroke="#000" stroke-opacity=".06" stroke-width="10"/>`,
      };
    case 'pillow':
      return {
        clip: '<path d="M185,205 Q400,160 615,205 Q660,400 615,615 Q400,660 185,615 Q140,400 185,205 Z"/>',
        box: [140, 160, 520, 500],
        over: `<path d="M185,205 Q400,160 615,205 Q660,400 615,615 Q400,660 185,615 Q140,400 185,205 Z" ${STROKE}/><path d="M250,260 Q400,300 550,260 M250,560 Q400,520 550,560" stroke="#fff" stroke-opacity=".12" stroke-width="18" fill="none"/>`,
      };
    case 'cards':
      return {
        under: '<rect x="215" y="195" width="300" height="410" rx="8" fill="#fbf9f4" transform="rotate(-9 365 400)"/><rect x="215" y="195" width="300" height="410" rx="8" fill="none" stroke="#000" stroke-opacity=".1" stroke-width="3" transform="rotate(-9 365 400)"/><rect x="330" y="230" width="270" height="360" rx="6" fill="#efe4cf" transform="rotate(7 465 410)"/>',
        clip: '<rect x="285" y="210" width="290" height="390" rx="8" transform="rotate(4 430 405)"/>',
        box: [285, 210, 290, 390],
        over: '<rect x="285" y="210" width="290" height="390" rx="8" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="3" transform="rotate(4 430 405)"/>',
      };
  }
}

// ---------- rendering ----------

function defs(t: Tone, bg: string[], clip: string): string {
  return `<defs>
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></linearGradient>
<linearGradient id="fill" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.a}"/><stop offset="1" stop-color="${t.b}"/></linearGradient>
<radialGradient id="shade" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></radialGradient>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
<filter id="blur"><feGaussianBlur stdDeviation="14"/></filter>
<clipPath id="clip">${clip}</clipPath>
</defs>`;
}

function printedArea(motif: ArtMotif, box: Shape['box'], rand: Rand, t: Tone, cell: number, scale: [number, number]) {
  return `<g clip-path="url(#clip)">
<rect width="800" height="800" fill="url(#fill)"/>
<g color="${t.ink}" fill="currentColor" opacity="${t.inkOpacity}">${scatter(motif, box, rand, t, cell, scale)}</g>
<rect width="800" height="800" filter="url(#grain)" opacity=".16"/>
<rect width="800" height="800" fill="url(#shade)"/>
</g>`;
}

function renderProduct(item: ArtItem, motif: ArtMotif, tone: ArtTone, seed: string, variant: number): string {
  const t = TONES[tone];
  const rand = rng(hash(`${seed}:${variant}`));
  const bg = BACKGROUNDS[hash(seed + variant) % BACKGROUNDS.length];

  if (variant === 2) {
    // Close-up of the print texture.
    const box: Shape['box'] = [-100, -100, 1000, 1000];
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">${defs(t, bg, '<rect width="800" height="800"/>')}
${printedArea(motif, box, rand, t, 330, [1.5, 2.2])}</svg>`;
  }

  const shape = shapeFor(item, t);
  const small = Math.min(shape.box[2], shape.box[3]) < 360;
  const cell = small ? 120 : 165;
  const scale: [number, number] = small ? [0.45, 0.7] : [0.6, 0.95];
  const tilt = variant === 3 ? `rotate(${between(rand, -7, 7).toFixed(1)} 400 420)` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">${defs(t, bg, shape.clip)}
<rect width="800" height="800" fill="url(#bg)"/>
<ellipse cx="400" cy="735" rx="250" ry="24" fill="#000" opacity=".16" filter="url(#blur)"/>
<g transform="${tilt}">${shape.under ?? ''}
${printedArea(motif, shape.box, rand, t, cell, scale)}
${shape.over ?? ''}</g></svg>`;
}

function renderHero(): string {
  const t = TONES.indigo;
  const rand = rng(hash('hero'));
  const box: Shape['box'] = [-150, -100, 1900, 1000];
  const motifs = (['fern', 'lace', 'leaf', 'ginkgo', 'daisy', 'grass'] as ArtMotif[])
    .map((m) => scatter(m, box, rand, t, 520, [1.1, 1.8]))
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 800" preserveAspectRatio="xMidYMid slice">${defs(t, ['#fff', '#fff'], '<rect width="1600" height="800"/>')}
<g clip-path="url(#clip)"><rect width="1600" height="800" fill="url(#fill)"/>
<g color="${t.ink}" fill="currentColor" opacity=".8">${motifs}</g>
<rect width="1600" height="800" filter="url(#grain)" opacity=".14"/></g></svg>`;
}

// ---------- write files ----------

const productDir = path.join(env.paths.media, 'products');
const siteDir = path.join(env.paths.media, 'site');
fs.mkdirSync(productDir, { recursive: true });
fs.mkdirSync(siteDir, { recursive: true });

let count = 0;
for (const p of PLACEHOLDER_PRODUCTS) {
  for (let v = 1; v <= IMAGES_PER_PRODUCT; v++) {
    fs.writeFileSync(path.join(productDir, `${p.slug}-${v}.svg`), renderProduct(p.art.item, p.art.motif, p.art.tone, p.slug, v));
    count++;
  }
}
fs.writeFileSync(path.join(siteDir, 'hero.svg'), renderHero());
console.log(`[images] Wrote ${count} product images and 1 hero image to ${path.relative(process.cwd(), env.paths.media)}`);
