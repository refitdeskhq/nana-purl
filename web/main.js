import { Sweater3D } from "./sweater3d.js";
const $ = (id) => document.getElementById(id), el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const threeD = new Sweater3D($("sweater")); let id = null, now = null, busy = false, idle;

/** She nods off when nobody talks to her, just as her Sprite does. */
function stir(working = false) { const c = $("chair").classList; c.remove("napping"); c.toggle("busy", working); clearTimeout(idle); idle = setTimeout(() => c.add("napping"), 45e3); }
const speak = (text, did = []) => { $("says").textContent = text; $("did").replaceChildren(...did.map((d) => el("li", { textContent: d }))); };
const NAMES = { tree: "Trees", moon: "Moons", mug: "Coffee mugs", reindeer: "Reindeer", beetle: "Beetles", chatter: "Chatter", star: "Stars", fork: "Forks", gift: "Presents", moth: "Moths", rocket: "Rockets", heart: "Hearts", robot: "Robots", cat: "Cats", snowflake: "Snowflakes" };

function show(s, from = 0) {
  now = s; const yarn = s.yarn.map((y) => y.hex), rows = s.rows.map((r) => [...r].map((c) => c.charCodeAt(0) - 97)), u = s.ugliness;
  threeD.onknit = (n) => { $("count").textContent = n < rows.length ? `row ${n} of ${rows.length}` : `${u.stitches.toLocaleString()} stitches a side`; if (n >= rows.length) stir(); }; stir(from < 1);
  threeD.wear({ rows, yarn, decor: s.decor, bands: s.bands }, from); $("count").textContent = `${u.stitches.toLocaleString()} stitches a side`;
  $("whose").textContent = id ? `For ${s.owner}` : `In the window: ${s.owner}'s`; $("score").textContent = u.score; $("bar").style.width = `${100 - u.score}%`;
  $("why-score").textContent = `Colours that touch fight at ${u.clashing} of 100. ${u.yarns} different yarns. ${u.sewn ? `The trimmings box is ${u.sewn}% used.` : "Nothing sewn on yet."}`;
  $("bands").replaceChildren(...s.bands.map((b) => { const n = b.to - b.from + 1, c = el("canvas", { width: 16, height: 16 }), g = c.getContext("2d"), wide = Math.min(16, b.wide + 2); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const r = rows[b.from + Math.floor(((15 - y) / 16) * n)]; g.fillStyle = yarn[r[(b.left - 1 + Math.floor((x / 16) * wide) + r.length) % r.length]]; g.fillRect(x, y, 1, 1); } return el("li", {}, c, el("div", {}, el("b", { textContent: b.kind === "words" ? `“${b.text}”` : NAMES[b.motif] ?? b.motif }), `${b.why[0].toUpperCase()}${b.why.slice(1)}. ${s.yarn[b.main].name} on ${s.yarn[b.ground].name}.`)); }));
  $("yarn").replaceChildren(...s.shopping.map((y) => { const dot = el("i"); dot.style.background = y.hex; return el("li", {}, dot, y.name, el("span", { textContent: `${y.metres} m` })); })); $("pattern").href = id ? `api/pattern?id=${id}` : "api/pattern";
}
/** Her computer naps too, and a message sent just as it nods off can get lost. So nothing waits for ever, and looking (never changing) is tried twice. */
async function call(path, data, goes = data ? 1 : 2) {
  const r = await fetch(path, { signal: AbortSignal.timeout(data ? 25e3 : 8e3), ...(data && { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) }) }).catch(() => null), j = await r?.json().catch(() => null);
  if (r?.ok && j) return j; if (!r && goes > 1) return call(path, data, goes - 1); return { failed: true, says: j?.says ?? "I must have nodded off. Say that again, dear." };
}
const wait = (on) => { busy = on; for (const b of document.querySelectorAll("button")) b.disabled = on; };

async function order(name) { if (busy || !name) return; wait(true); stir(true); speak(`Let me see what ${name} has been up to...`); const r = await call("api/knit", { name }); wait(false); if (r.failed) { stir(); return speak(r.says); } id = r.id; show(r.sweater, 0); speak(r.says); history.replaceState(null, "", `?for=${encodeURIComponent(r.sweater.owner)}`); }
async function say(text) {
  if (busy || !text) return; if (!id) return speak("That one's not yours to fuss with. Tell me your GitHub name and I'll knit you your own."); wait(true); stir(true); const before = now.rows.length; const r = await call("api/say", { id, text }); wait(false); if (r.failed) { stir(); return speak(r.says); }
  const same = r.sweater.rows.join() === now.rows.join(), top = r.sweater.bands.at(-1); show(r.sweater, same ? 1 : r.grew > 0 || r.sweater.rows.length > before || r.did.some((d) => d.startsWith("Knitted")) ? top.from / r.sweater.rows.length : r.did.some((d) => d.startsWith("New colours")) ? 0 : 0.86); speak(r.says, r.did);
}
$("ask-name").addEventListener("submit", (e) => { e.preventDefault(); order($("name").value.trim().replace(/^@/, "")); });
$("talk").addEventListener("submit", (e) => { e.preventDefault(); const t = $("text").value.trim(); $("text").value = ""; say(t || "make it uglier"); });
$("ideas").addEventListener("click", (e) => { if (e.target.matches("button")) say(e.target.textContent); });

const w = await call("api/window");
if (w.failed) speak(w.says); else {
  show(w.sweater, 0.55); speak(w.says); $("note").hidden = !w.nana.thinks; $("visitors").textContent = String(w.nana.visitors).padStart(6, "0"); $("ticker").textContent = ["*** WELCOME TO MY CORNER OF THE INFORMATION SUPERHIGHWAY ***", ...w.nana.diary.slice(0, 3).map((d) => d.text), "*** NO SWEATER RETURNED SINCE 1998 ***"].join("     ~*~     ");
  $("diary").replaceChildren(...w.nana.diary.map((d) => el("li", {}, el("time", { dateTime: d.at, textContent: new Date(d.at).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }) }), d.text)));
}
const asked = new URLSearchParams(location.search).get("for"); if (asked) { $("name").value = asked; order(asked); }
Object.assign(window, { nana: { threeD, order, say } });
