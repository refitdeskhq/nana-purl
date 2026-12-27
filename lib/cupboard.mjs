// Where sweaters are kept: two JSON files on the Sprite's own disk, still there after a nap.
// The front door writes nana.json and the evening routine writes evening.json. They run as separate programs, so neither may write the other's.
import { mkdirSync, readFileSync, writeFileSync, renameSync, statSync } from "node:fs";
import { join } from "node:path";
import { castOn } from "./sweater.mjs";

const FULL = 400, THOUGHTS_A_DAY = Number(process.env.NANA_THOUGHTS) || 250;
export function cupboard(dir) {
  mkdirSync(dir, { recursive: true }); const door = join(dir, "nana.json"), night = join(dir, "evening.json");
  const read = (file, otherwise) => { try { return JSON.parse(readFileSync(file, "utf8")); } catch { return otherwise(); } }, write = (file, v) => { const t = `${file}.new`; writeFileSync(t, JSON.stringify(v)); renameSync(t, file); };
  const d = read(door, () => ({ visitors: 0, kept: {}, thoughts: {} })), moved = new Date().toISOString();
  let n, stamp; const stampOf = () => { try { const s = statSync(night); return `${s.ino}/${s.mtimeMs}`; } catch { return ""; } };
  /** What the last evening left behind, read again only when there has been another one. */
  const evening = () => { const s = stampOf(); if (!n || s !== stamp) { stamp = s; n = read(night, () => ({ window: castOn({ owner: "nana" }), diary: [{ at: moved, text: "Moved in. Small place, good light. Found my needles." }], seen: [] })); } return n; };
  let due = null; const save = () => write(door, d), later = () => { due ??= setTimeout(() => { due = null; save(); }, 400).unref(); };
  return {
    window: () => evening().window, diary: () => evening().diary, visitors: () => d.visitors, count: () => { d.visitors++; later(); },
    find: (id) => (Object.hasOwn(d.kept, id) ? d.kept[id] : undefined),
    keep: (id, v) => { delete d.kept[id]; d.kept[id] = v; const ids = Object.keys(d.kept); for (const old of ids.slice(0, Math.max(0, ids.length - FULL))) delete d.kept[old]; later(); },
    /** Counts the times she has used the model today, so a busy day can't run up a bill. */
    mayThink: () => { const day = new Date().toISOString().slice(0, 10); if (!(day in d.thoughts)) d.thoughts = { [day]: 0 }; if (d.thoughts[day] >= THOUGHTS_A_DAY) return false; d.thoughts[day]++; later(); return true; },
    seen: () => new Set(evening().seen), evening: ({ window, note, seen }) => { const was = evening(); write(night, { window, diary: [...was.diary, note].slice(-60), seen: [...was.seen, ...seen].slice(-500) }); }, save,
  };
}
