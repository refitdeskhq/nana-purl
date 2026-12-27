// Her evening. A Sprites automation wakes her, she looks at what happened on GitHub, knits it in, writes it down and naps again.
import { join } from "node:path"; import { fileURLToPath } from "node:url";
import { cupboard } from "../lib/cupboard.mjs"; import { activity } from "../lib/github.mjs"; import { connector, glasses } from "../lib/glasses.mjs"; import { castOn, addBand, bandsFrom, decorate, ugliness } from "../lib/sweater.mjs"; import { polite } from "../lib/nana.mjs";

const key = (e) => `${e.created_at}/${e.type}/${e.repo?.name}`;
export async function evening({ store, owner, events, ask, at = new Date() }) {
  const seen = store.seen(), fresh = events.filter((e) => !seen.has(key(e))); let s = store.window(), text;
  if (s.owner !== owner) { s = castOn({ owner, events }); text = `Started a new one, for ${owner}. ${ugliness(s).score} out of 100 already.`; }
  else if (!fresh.length) { decorate(s, ["pompoms", "bells", "lights"][at.getUTCDate() % 3], 1); text = "Nothing on GitHub today. I sewed something on instead. Idle hands."; }
  else { const [band] = bandsFrom(fresh, 1, s.bands.findLast((b) => b.motif && !b.filler)?.motif); addBand(s, band); text = `${band.why[0].toUpperCase()}${band.why.slice(1)}. Knitted a ${band.motif} band. ${ugliness(s).score} out of 100.`; }
  if (ask && fresh.length) try { const r = await ask([{ role: "system", content: "You are Nana Purl, a blunt, warm grandmother who knits ugly sweaters from people's GitHub activity. Write tonight's diary line: one or two short sentences, under 200 characters, plain text, no emoji. Use only the facts given." }, { role: "user", content: text }]); const t = String(r?.content ?? "").replace(/\s+/g, " ").trim(); if (t && t.length < 260 && polite(t)) text = t; } catch (e) { console.warn("wrote it without glasses:", e.message); }
  const note = { at: at.toISOString(), text }; store.evening({ window: s, note, seen: fresh.map(key) }); return note;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const owner = process.env.NANA_KNITS_FOR ?? "octocat", base = connector("github"), got = await activity(owner, base ? { base } : {});
  console.log(await evening({ store: cupboard(join(fileURLToPath(new URL("..", import.meta.url)), "data")), owner: got.login, events: got.events, ask: glasses() }));
}
