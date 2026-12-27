// The yarn drawer, and the sums that decide what clashes.

export const YARN = [
  ["Regret Mustard", "#d9a404"], ["Casserole Green", "#6b7a1e"], ["Aunt Carol's Lipstick", "#e8175d"], ["Dentist Mint", "#7ff0c8"],
  ["Basement Carpet", "#8a4b1f"], ["Highlighter Incident", "#d7ff1f"], ["Fax Machine Beige", "#d8c9a3"], ["Traffic Cone", "#ff6a13"],
  ["Grape Medicine", "#7a1fa2"], ["Swimming Pool Tile", "#19b5d8"], ["Fruitcake Red", "#b3131b"], ["Bridesmaid Salmon", "#ff9a8b"],
  ["Office Computer Teal", "#008080"], ["Bubblegum Under Desk", "#ff5fc4"], ["Santa's Other Suit", "#1e8c3a"], ["Burnt Toast", "#3b2314"],
  ["Motel Curtain", "#c46f9b"], ["Error Message Blue", "#1034d6"], ["Old Snow", "#e9eef2"], ["Pickle Jar", "#93a80d"],
  ["Lost Sock Grey", "#8b8f98"], ["Disco Tangerine", "#ffb000"], ["Blue Raspberry Tongue", "#3f7cff"], ["Turkey Gravy", "#a8782f"],
].map(([name, hex]) => ({ name, hex }));

const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
/** Colour in OKLab, where distance is close to what an eye sees. */
export function lab(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return { L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s };
}
const LAB = YARN.map((y) => lab(y.hex));
const chroma = (c) => Math.hypot(c.a, c.b);

/** How far apart two yarns look. */
export const distance = (i, j) => Math.hypot(LAB[i].L - LAB[j].L, LAB[i].a - LAB[j].a, LAB[i].b - LAB[j].b);

/** How badly two yarns fight, 0 to 1. Strong colours, equally bright, on opposite sides of the wheel shimmer the most. */
export function clash(i, j) {
  if (i === j) return 0;
  const p = LAB[i], q = LAB[j], strong = Math.min(1, Math.sqrt(chroma(p) * chroma(q)) / 0.2), level = 1 - Math.min(1, Math.abs(p.L - q.L) / 0.5);
  const turn = Math.abs(Math.atan2(p.b, p.a) - Math.atan2(q.b, q.a)), apart = (turn > Math.PI ? 2 * Math.PI - turn : turn) / Math.PI;
  return Math.min(1, strong * (0.35 + 0.65 * apart) * (0.45 + 0.55 * level));
}

/** The yarn that fights hardest with everything in `against`, but still shows up on top of it. */
export function worstWith(against, used, pick, least = 0.24) {
  const ranked = YARN.map((_, i) => i).filter((i) => !against.includes(i) && against.every((j) => distance(i, j) >= least))
    .map((i) => ({ i, score: against.reduce((t, j) => t + clash(i, j), 0) / Math.max(1, against.length) - 0.07 * used.filter((u) => u === i).length })).sort((p, q) => q.score - p.score);
  return ranked[Math.min(ranked.length - 1, Math.floor(pick * 4))].i;
}
