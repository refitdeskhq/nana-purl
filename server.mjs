// Nana's front door. Plain Node, no packages.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createHash, randomBytes } from "node:crypto";
import { gzipSync } from "node:zlib";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { YARN } from "./lib/yarn.mjs";
import { castOn, chart, ugliness, shopping } from "./lib/sweater.mjs";
import { converse, handOver, polite } from "./lib/nana.mjs";
import { lookUp } from "./lib/github.mjs";
import { cupboard } from "./lib/cupboard.mjs";
import { connector, glasses } from "./lib/glasses.mjs";
import { patternSvg } from "./lib/pattern.mjs";

const here = fileURLToPath(new URL(".", import.meta.url)), open = join(here, "public");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png" };

const kept = new Map();
/** A page file, read once, with a tag so a browser that already has it needn't fetch it again and one with an old copy always does. */
async function shelf(path) { if (!kept.has(path)) { const whole = await readFile(join(open, path)); kept.set(path, { whole, small: /\.(html|js|css|svg)$/.test(path) ? gzipSync(whole) : undefined, tag: `"${createHash("sha256").update(whole).digest("base64url").slice(0, 16)}"` }); } return kept.get(path); }

export const view = (s) => ({ owner: s.owner, yarn: YARN, rows: chart(s).map((r) => r.map((c) => String.fromCharCode(97 + c)).join("")), bands: s.bands.map(({ kind, motif, text, why, date, count, ground, main, second, from, to, left, wide }) => ({ kind, motif, text, why, date, count, ground, main, second, from, to, left, wide })), decor: s.decor, ugliness: ugliness(s), shopping: shopping(s) });

export function nanaServer({ store = cupboard(join(here, "data")), ask = glasses(), github = lookUp(connector("github")), now = Date.now, proxied = !!process.env.NANA_BEHIND_PROXY } = {}) {
  const visits = new Map();
  let told = false;
  /** Who is calling, from Fly.io's own header. Of a list, only the last address was added by the proxy; anyone can make up the others. */
  const visitor = (req) => { const name = ["fly-client-ip", "x-real-ip", "x-forwarded-for"].find((h) => req.headers[h]); if (!told && req.url === "/") { told = true; console.log(`Visitors are told apart by ${name ?? "nothing"}. Headers: ${Object.keys(req.headers).filter((h) => /ip|forward|via|sprite/.test(h)).join(", ")}`); } return name && String(req.headers[name]).split(",").at(-1).trim(); };
  /** A few goes at once, then one every few seconds. */
  const mayI = (who, kind, burst, every) => { const k = `${kind}:${who}`, v = visits.get(k) ?? { left: burst, at: now() }; v.left = Math.min(burst, v.left + (now() - v.at) / every); v.at = now(); visits.set(k, v); if (visits.size > 5000) visits.clear(); if (v.left < 1) return false; v.left--; return true; };
  const send = (res, code, body, type = "application/json; charset=utf-8", more = {}) => { res.writeHead(code, { "content-type": type, "cache-control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "content-security-policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors *", ...more }); res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
  const body = async (req) => { let s = ""; for await (const c of req) { s += c; if (s.length > 4000) throw Object.assign(new Error("too much"), { code: 413 }); } try { return JSON.parse(s || "{}"); } catch { throw Object.assign(new Error("not JSON"), { code: 400 }); } };
  const sorry = { name: "That's not a GitHub name, dear. No spaces, no slashes.", nobody: "I asked round. Nobody by that name on GitHub.", busy: "GitHub has stopped answering the door. Give it an hour, or look at mine.", broken: "GitHub is having one of its turns. Try again in a minute." };

  const routes = {
    "GET /api/window": async () => { const s = store.window(); store.count(); return { sweater: view(s), nana: { diary: store.diary().slice(-8).reverse(), visitors: store.visitors(), thinks: !!ask }, says: store.diary().at(-1)?.text ?? "Come in, wipe your feet." }; },
    "POST /api/knit": async (req, who) => {
      if (!mayI(who, "knit", 6, 20e3)) return [429, { says: "One at a time. My hands." }];
      const { name } = await body(req); let got;
      try { got = await github(String(name ?? "").trim().replace(/^@/, "")); } catch (e) { return [e.kind === "busy" || e.kind === "broken" ? 503 : 400, { says: sorry[e.kind] ?? sorry.broken }]; }
      const s = castOn({ owner: got.login, events: got.events }), id = randomBytes(9).toString("base64url"); store.keep(id, { sweater: s, talk: [] });
      return { id, sweater: view(s), says: handOver(s) };
    },
    "POST /api/say": async (req, who) => {
      if (!mayI(who, "say", 8, 6e3)) return [429, { says: "Slow down. I'm counting stitches." }];
      const { id, text } = await body(req), kept = store.find(String(id ?? "")), t = String(text ?? "").trim().slice(0, 240);
      if (!kept) return [404, { says: "I gave that one to the church sale. Start a new one." }]; if (!t) return [400, { says: "Hm?" }]; if (!polite(t)) return [400, { says: "Not in my kitchen." }];
      const was = kept.sweater.bands.length, out = await converse(kept.sweater, t, ask && store.mayThink() ? ask : undefined, kept.talk);
      kept.talk = [...kept.talk, { role: "user", content: t }, { role: "assistant", content: out.says }].slice(-6); store.keep(String(id), kept);
      return { ...out, grew: kept.sweater.bands.length - was, sweater: view(kept.sweater) };
    },
    "GET /api/pattern": async (_, __, url) => { const id = url.searchParams.get("id"), s = id ? store.find(id)?.sweater : store.window(); return s ? [200, patternSvg(s), "image/svg+xml", { "content-disposition": `attachment; filename="nana-purl-${s.owner.replace(/[^\w-]/g, "")}.svg"` }] : [404, { says: "Lost it." }]; },
    "GET /healthz": async () => ({ ok: true }),
  };
  return createServer(async (req, res) => {
    const url = new URL(req.url, "http://nana"), who = (proxied && visitor(req)) || req.socket.remoteAddress;
    try {
      const route = routes[`${req.method} ${url.pathname}`];
      if (route) { const out = await route(req, who, url); return Array.isArray(out) ? send(res, ...out) : send(res, 200, out); }
      if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, { says: "We don't do that here." });
      const path = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\.])+/, "") || "index.html", type = TYPES[extname(path)];
      if (!type) return send(res, 404, { says: "Nothing in that drawer." });
      const file = await shelf(path), head = { "cache-control": "no-cache", etag: file.tag, vary: "accept-encoding" };
      if (req.headers["if-none-match"]?.replace(/^W\//, "") === file.tag) { res.writeHead(304, head); return res.end(); }
      return file.small && /\bgzip\b/.test(req.headers["accept-encoding"] ?? "") ? send(res, 200, file.small, type, { ...head, "content-encoding": "gzip" }) : send(res, 200, file.whole, type, head);
    } catch (e) { if (e.code === "ENOENT") return send(res, 404, { says: "Nothing in that drawer." }); if (e instanceof URIError) return send(res, 400, { says: "Hm?" }); if (!e.code || typeof e.code !== "number") console.error(e); send(res, typeof e.code === "number" ? e.code : 500, { says: "I dropped a stitch. Try that again." }); }
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const port = Number(process.env.PORT) || 8080; nanaServer().listen(port, () => console.log(`Nana is in, on http://localhost:${port}`)); }
