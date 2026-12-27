// A real knitting chart: one square for each stitch, a key, and how much yarn to buy.
import { YARN } from "./yarn.mjs";
import { chart, shopping, ugliness, WIDTH } from "./sweater.mjs";
const x = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.codePointAt(0)};`), MARK = "●○×△▽□◇+−|/\\*=~:<>^#@%&?".split("");

export function patternSvg(s) {
  const rows = chart(s), yarns = shopping(s), mark = new Map(yarns.map((y, i) => [YARN.findIndex((q) => q.name === y.name), MARK[i]])), S = 11, L = 46, T = 118, W = L + WIDTH * S + 330, H = Math.max(T + rows.length * S + 40, T + yarns.length * 26 + 220), dark = (h) => parseInt(h.slice(1, 3), 16) * 0.3 + parseInt(h.slice(3, 5), 16) * 0.59 + parseInt(h.slice(5, 7), 16) * 0.11 < 128;
  let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="Verdana, sans-serif"><rect width="100%" height="100%" fill="#fffdf5"/><text x="${L}" y="44" font-size="26" font-weight="700">The ${x(s.owner)} sweater</text><text x="${L}" y="70" font-size="13">Front and back alike. ${WIDTH} stitches a side, ${rows.length} rows, about 22 stitches and 24 rows to 10 cm. Read from the bottom up, right to left.</text><text x="${L}" y="92" font-size="13">Ugliness ${ugliness(s).score} of 100. Make one sleeve longer. It doesn't matter which.</text>`;
  rows.forEach((r, y) => { const top = T + (rows.length - 1 - y) * S; for (let i = 0; i < r.length; ) { let j = i; while (r[j] === r[i]) j++; out += `<rect x="${L + i * S}" y="${top}" width="${(j - i) * S}" height="${S}" fill="${YARN[r[i]].hex}"/>`; i = j; } r.forEach((c, i) => { if (mark.get(c)) out += `<text x="${L + i * S + S / 2}" y="${top + 8.4}" font-size="7" text-anchor="middle" fill="${dark(YARN[c].hex) ? "#fff" : "#000"}" opacity=".55">${x(mark.get(c))}</text>`; }); if ((y + 1) % 5 === 0) out += `<text x="${L - 6}" y="${top + 9}" font-size="9" text-anchor="end">${y + 1}</text>`; });
  for (let i = 0; i <= WIDTH; i++) out += `<path d="M${L + i * S} ${T}V${T + rows.length * S}" stroke="#000" stroke-opacity="${i % 10 ? 0.18 : 0.6}" stroke-width=".6"/>`;
  for (let y = 0; y <= rows.length; y++) out += `<path d="M${L} ${T + y * S}H${L + WIDTH * S}" stroke="#000" stroke-opacity="${(rows.length - y) % 10 ? 0.18 : 0.6}" stroke-width=".6"/>`;
  const K = L + WIDTH * S + 26; out += `<text x="${K}" y="${T + 6}" font-size="15" font-weight="700">Yarn to buy</text>`;
  yarns.forEach((y, i) => { const v = T + 24 + i * 26; out += `<rect x="${K}" y="${v}" width="20" height="18" fill="${y.hex}" stroke="#000"/><text x="${K + 10}" y="${v + 13}" font-size="11" text-anchor="middle" fill="${dark(y.hex) ? "#fff" : "#000"}">${x(MARK[i])}</text><text x="${K + 28}" y="${v + 13}" font-size="12">${x(y.name)}, ${y.metres} m</text>`; });
  return `${out}<text x="${K}" y="${T + yarns.length * 26 + 60}" font-size="11">Lengths are estimates for a front and a back.</text></svg>`;
}
