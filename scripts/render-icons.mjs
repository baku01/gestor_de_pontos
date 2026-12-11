/**
 * Gera todos os ícones do app a partir de um único desenho SVG original
 * (folha de ponto + relógio).
 *
 *   npm i --no-save playwright-core
 *   BROWSER="/caminho/do/Chrome" node scripts/render-icons.mjs
 *
 * Variantes geradas em public/icons/:
 *   icon.svg                      vetor (manifest "any")
 *   favicon.svg / favicon-32.png  aba do navegador (desenho simplificado)
 *   icon-192.png, icon-512.png    "any": cantos arredondados, fundo transparente
 *   icon-maskable-192/512.png     "maskable": fundo até a borda, desenho na zona segura (80%)
 *   apple-touch-icon.png (180)    iOS: sem transparência (o iOS arredonda sozinho)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons');
mkdirSync(OUT, { recursive: true });

const C = {
  bgTop: '#23806d',
  bgBottom: '#0b3b32',
  paper: '#ffffff',
  paperHead: '#d3ece3',
  ink: '#1b6b5c',
  rowBar: '#dbe8e3',
  clockRing: '#ffffff',
  clockFace: '#f5b83d',
  hands: '#0b3b32',
};

const defs = `<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${C.bgTop}"/><stop offset="1" stop-color="${C.bgBottom}"/>
  </linearGradient>
  <clipPath id="round"><rect width="512" height="512" rx="112"/></clipPath>
  <clipPath id="paper"><rect x="112" y="88" width="236" height="300" rx="30"/></clipPath>
  <filter id="sh" x="-20%" y="-20%" width="140%" height="140%">
    <feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#021a15" flood-opacity="0.30"/>
  </filter>
</defs>`;

/** Folha de ponto com linhas (data + horário). */
function sheet({ rows = true } = {}) {
  const lines = rows
    ? [196, 246, 296].map((y, i) => `
      <rect x="146" y="${y}" width="44" height="20" rx="10" fill="${C.ink}" opacity="${1 - i * 0.18}"/>
      <rect x="202" y="${y}" width="${i === 2 ? 70 : 112}" height="20" rx="10" fill="${C.rowBar}"/>`).join('')
    : `<rect x="146" y="206" width="168" height="26" rx="13" fill="${C.rowBar}"/>
       <rect x="146" y="262" width="110" height="26" rx="13" fill="${C.rowBar}"/>`;
  return `<g filter="url(#sh)">
    <rect x="112" y="88" width="236" height="300" rx="30" fill="${C.paper}"/>
    <rect x="112" y="88" width="236" height="70" fill="${C.paperHead}" clip-path="url(#paper)"/>
    <rect x="146" y="113" width="96" height="20" rx="10" fill="${C.ink}"/>
    ${lines}
  </g>`;
}

/** Relógio âmbar sobreposto ao canto da folha. */
function clock({ ticks = true } = {}) {
  const cx = 344;
  const cy = 346;
  const tickMarks = ticks
    ? [0, 90, 180, 270].map((a) => {
      const r = (a * Math.PI) / 180;
      const x1 = cx + Math.sin(r) * 70; const y1 = cy - Math.cos(r) * 70;
      const x2 = cx + Math.sin(r) * 82; const y2 = cy - Math.cos(r) * 82;
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.hands}" stroke-width="10" stroke-linecap="round" opacity="0.55"/>`;
    }).join('')
    : '';
  return `<g filter="url(#sh)">
    <circle cx="${cx}" cy="${cy}" r="110" fill="${C.clockRing}"/>
    <circle cx="${cx}" cy="${cy}" r="94" fill="${C.clockFace}"/>
    ${tickMarks}
    <path d="M${cx} ${cy}V${cy - 58}M${cx} ${cy}l42 26" fill="none" stroke="${C.hands}" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${cx}" cy="${cy}" r="13" fill="${C.hands}"/>
  </g>`;
}

/**
 * rounded: cantos arredondados (ícone "any") ou fundo até a borda (maskable/iOS).
 * scale < 1 encolhe o desenho para caber na zona segura do maskable.
 */
function svg({ rounded = true, scale = 1, simple = false } = {}) {
  // O conjunto (folha + relógio) ocupa x 112–454 e y 88–456: centralizamos em 256,256.
  // Favicon (simple): só o relógio, grande, para ficar legível em 16–32 px.
  const t = simple
    ? `translate(256 256) scale(${scale}) translate(-344 -346)`
    : `translate(256 256) scale(${scale}) translate(-283 -272)`;
  const bg = rounded
    ? `<rect width="512" height="512" rx="112" fill="url(#bg)"/>
       <circle cx="80" cy="60" r="220" fill="#ffffff" opacity="0.07" clip-path="url(#round)"/>`
    : `<rect width="512" height="512" fill="url(#bg)"/>
       <circle cx="80" cy="60" r="240" fill="#ffffff" opacity="0.07"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${defs}${bg}
  <g transform="${t}">${simple ? '' : sheet()}${clock({ ticks: !simple })}</g></svg>`;
}

const variants = [
  { file: 'icon-192.png', size: 192, svg: svg() },
  { file: 'icon-512.png', size: 512, svg: svg() },
  { file: 'icon-maskable-192.png', size: 192, svg: svg({ rounded: false, scale: 0.74 }) },
  { file: 'icon-maskable-512.png', size: 512, svg: svg({ rounded: false, scale: 0.74 }) },
  { file: 'apple-touch-icon.png', size: 180, svg: svg({ rounded: false, scale: 0.84 }) },
  { file: 'favicon-32.png', size: 32, svg: svg({ simple: true, scale: 1.85 }) },
];

writeFileSync(join(OUT, 'icon.svg'), svg());
writeFileSync(join(OUT, 'favicon.svg'), svg({ simple: true, scale: 1.85 }));

const browser = await chromium.launch(process.env.BROWSER ? { executablePath: process.env.BROWSER } : {});
const page = await browser.newPage();
for (const v of variants) {
  await page.setViewportSize({ width: v.size, height: v.size });
  await page.setContent(`<html><body style="margin:0;background:transparent">${v.svg.replace('<svg ', `<svg width="${v.size}" height="${v.size}" `)}</body></html>`);
  await page.screenshot({ path: join(OUT, v.file), omitBackground: true });
  console.log('ok', v.file);
}
await browser.close();
