// A sweater is data: bands of knitting from the hem up, a few decorations, and the reasons for all of it.
import { YARN, clash, worstWith } from "./yarn.mjs";
import { MOTIFS, MEANING, ONE, motifFor, lettering } from "./motifs.mjs";

export const WIDTH = 96, MAX_BANDS = 8, MIN_BANDS = 6, DECOR = { lights: 24, pompoms: 12, bells: 8, tinsel: 4, eyes: 6, carrot: 1 };

/** Repeatable random numbers, so the same person always gets the same sweater. */
export function dice(seed) {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const day = (iso) => iso.slice(0, 10);
/** "2026-12-08" as she would say it: 8 December. */
export const spoken = (date) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
const tally = (list) => { const n = {}; for (const x of list) n[x] = (n[x] ?? 0) + 1; return Object.entries(n).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); };

/** Picks the busiest days, keeps them in order, and gives each one a band: what there was most of, or something else from that day if the band below (`last`) already shows it. */
export function bandsFrom(events, limit = MAX_BANDS - 1, last) {
  const days = new Map(), used = {};
  for (const e of events) days.set(day(e.created_at), [...(days.get(day(e.created_at)) ?? []), e]);
  return [...days].sort((a, b) => b[1].length - a[1].length || b[0].localeCompare(a[0])).slice(0, limit).sort((a, b) => a[0].localeCompare(b[0])).map(([date, list]) => {
    const all = tally(list.map(motifFor)), other = all.slice(1).filter(([, n]) => n > 1).sort((a, b) => (used[a[0]] ?? 0) - (used[b[0]] ?? 0) || b[1] - a[1])[0];
    const [motif, n] = all[0][0] === last && other ? other : all[0], [[repo]] = tally(list.filter((e) => motifFor(e) === motif).map((e) => e.repo?.name ?? "somewhere")), total = list.length;
    last = motif; used[motif] = (used[motif] ?? 0) + 1;
    const why = total === 1 ? `${ONE[motif]} on ${spoken(date)}, in ${repo}` : `${total} things on ${spoken(date)}, ${n === total ? `all ${MEANING[motif]}` : n * 2 > total ? `mostly ${MEANING[motif]}` : `${n} of them ${n === 1 ? ONE[motif] : MEANING[motif]}`}, in ${repo}`;
    return { kind: "motif", motif, count: total, date, repo, why };
  });
}

export function castOn({ owner, events = [], seed = owner }) {
  const s = { version: 1, owner, seed: String(seed), bands: [], decor: { lights: 0, pompoms: 0, bells: 0, tinsel: 0, eyes: 0, carrot: 0 }, turns: 0, events: events.length, since: events.map((e) => day(e.created_at)).toSorted()[0] };
  const bands = bandsFrom(events), middle = Math.ceil(bands.length / 2);
  // Fewer than six bands is a scarf. Quiet people get snowflakes to make up the length, and are told so.
  const filler = Array.from({ length: Math.max(0, MIN_BANDS - 1 - bands.length) }, (_, i) => ({ kind: "motif", motif: "snowflake", count: [5, 3, 6, 4, 7][i], filler: true, why: bands.length ? "a quiet patch, so snowflakes" : "nothing to go on, so snowflakes" })), below = Math.ceil(filler.length / 2);
  for (const b of [...filler.slice(0, below), ...bands.slice(0, middle)]) addBand(s, b);
  addBand(s, { kind: "words", text: owner, why: "so you don't lose it at the party" });
  for (const b of [...bands.slice(middle), ...filler.slice(below)]) addBand(s, b);
  s.decor.lights = Math.min(DECOR.lights, 4 + Math.floor(events.length / 12)); s.decor.pompoms = Math.min(4, Math.floor(events.length / 40));
  return s;
}

/** Adds a band in the worst yarns for the spot it lands in. The oldest band makes room if the sweater is full. */
export function addBand(s, band) {
  const roll = dice(`${s.seed}/${s.turns++}`), last = s.bands.at(-1), used = s.bands.flatMap((b) => [b.ground, b.main]);
  const ground = band.ground ?? worstWith(last ? [last.ground, last.main] : [Math.floor(roll() * YARN.length)], used, roll(), 0.16);
  const main = band.main ?? worstWith([ground], used, roll()), second = band.second ?? worstWith([ground, main], used, roll(), 0.2);
  const made = { ...band, ground, main, second, edge: ["zigzag", "check", "lice", "rope"][Math.floor(roll() * 4)] };
  if (s.bands.length >= MAX_BANDS) { const spare = s.bands.findIndex((b) => b.filler), old = spare >= 0 ? spare : s.bands.findIndex((b) => b.kind !== "words"); s.bands.splice(Math.max(0, old), 1); }
  s.bands.push(made); return made;
}
export function recolour(s) { const old = s.bands; s.bands = []; for (const { ground, main, second, edge, ...b } of old) addBand(s, b); return s; }
export function unravel(s, n = 1) { return s.bands.splice(Math.max(1, s.bands.length - n), n); }
export function decorate(s, kind, by) { if (!(kind in DECOR)) return 0; const was = s.decor[kind]; s.decor[kind] = Math.max(0, Math.min(DECOR[kind], was + by)); return s.decor[kind] - was; }

const EDGES = {
  zigzag: (x, y) => (x + (y ? 1 : 0)) % 4 < 2 === (y === 0), check: (x, y) => (x + y) % 2 === 0, lice: (x, y) => y === 1 && x % 4 === 1, rope: (x, y) => (x + y) % 3 === 0,
};
/** The whole chart: rows from the hem up, each a list of yarn numbers, one for each stitch. */
export function chart(s) {
  const rows = [], first = s.bands[0], push = (f) => rows.push(Array.from({ length: WIDTH }, (_, x) => f(x)));
  for (let y = 0; y < 6; y++) push((x) => (Math.floor(y / 2) % 2 ? first.main : first.second));
  s.bands.forEach((b, k) => {
    const art = b.kind === "words" ? lettering(b.text) : MOTIFS[b.motif], h = art.length, w = Math.max(...art.map((r) => r.length));
    const across = b.kind === "words" ? Math.max(1, Math.floor(WIDTH / (w + 3))) : Math.max(1, Math.min(Math.floor(WIDTH / (w + 2)), Math.max(3, b.count ?? 1))), slot = WIDTH / across, shift = across % 2 ? 0 : slot / 2; // so there is always one in the middle of the front
    b.from = rows.length; b.left = Math.max(0, Math.floor(shift + (slot - w) / 2)); b.wide = Math.min(w, WIDTH);
    for (let y = 0; y < 2; y++) push((x) => (EDGES[b.edge](x, y) ? b.main : b.ground));
    push(() => b.ground);
    for (let y = h - 1; y >= 0; y--) push((x) => { const at = x - shift, u = Math.floor(at - Math.floor(at / slot) * slot - (slot - w) / 2), c = art[y][u] ?? "."; return c === "#" ? b.main : c === "o" ? b.second : b.ground; });
    push(() => b.ground); b.to = rows.length - 1;
  });
  const top = s.bands.at(-1);
  for (let y = 0; y < 4; y++) push((x) => ((x + y) % 2 ? top.main : top.second));
  return rows;
}

/** Ugliness out of 100. Two thirds is how hard touching stitches fight, the rest is variety and things sewn on. */
export function ugliness(s) {
  const rows = chart(s); let fight = 0, edges = 0;
  rows.forEach((r, y) => r.forEach((c, x) => { for (const d of [r[(x + 1) % WIDTH], rows[y + 1]?.[x]]) if (d !== undefined && d !== c) { fight += clash(c, d); edges++; } }));
  const clashing = fight / Math.max(1, edges), yarns = new Set(rows.flat()).size, sewn = Object.entries(s.decor).reduce((t, [k, n]) => t + n / DECOR[k], 0) / Object.keys(DECOR).length;
  const score = Math.round(100 * Math.min(1, 0.66 * Math.min(1, clashing / 0.72) + 0.17 * Math.min(1, yarns / 14) + 0.17 * Math.min(1, sewn * 1.25)));
  return { score, clashing: Math.round(clashing * 100), yarns, sewn: Math.round(sewn * 100), stitches: rows.length * WIDTH, rows: rows.length };
}

/** What you'd need to knit it for real, at 22 stitches and 24 rows to 10 cm. Stranded knitting carries a second yarn behind. */
export function shopping(s) {
  const n = new Map(); for (const c of chart(s).flat()) n.set(c, (n.get(c) ?? 0) + 1);
  const perStitch = (10 / 22) * 3 * 1.35 / 100; // metres: about three stitch widths of yarn, plus the strand behind
  return [...n].sort((a, b) => b[1] - a[1]).map(([i, k]) => ({ ...YARN[i], stitches: k, metres: Math.ceil(k * perStitch * 2) })); // front and back
}
