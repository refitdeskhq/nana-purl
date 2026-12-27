// Reads public GitHub activity. Uses the Sprite's GitHub connector if there is one, and the public API if not.
const NAME = /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?(?:\[bot\])?$/i, cache = new Map();
export const looksLikeAName = (s) => NAME.test(s);

export async function activity(name, { base = "https://api.github.com", fetcher = fetch, now = Date.now() } = {}) {
  if (!looksLikeAName(name)) throw Object.assign(new Error("not a name"), { kind: "name" });
  const key = name.toLowerCase(), kept = cache.get(key); if (kept && now - kept.at < 15 * 60e3) return kept.value;
  const get = async (path) => { const r = await fetcher(`${base}${path}`, { headers: { accept: "application/vnd.github+json", "user-agent": "nana-purl" }, signal: AbortSignal.timeout(8000) }); if (r.status === 404) throw Object.assign(new Error("nobody"), { kind: "nobody" }); if (r.status === 403 || r.status === 429) throw Object.assign(new Error("busy"), { kind: "busy" }); if (!r.ok) throw Object.assign(new Error(`GitHub said ${r.status}`), { kind: "broken" }); return r.json(); };
  const events = []; let login = name;
  for (let page = 1; page <= 3; page++) { const list = await get(`/users/${encodeURIComponent(name)}/events/public?per_page=100&page=${page}`); events.push(...list); if (list.length < 100) break; }
  if (events[0]) login = events[0].actor.login;
  const value = { login, events: events.filter((e) => e.public !== false).map(({ type, created_at, repo, actor }) => ({ type, created_at, repo: { name: repo?.name }, actor: { login: actor?.login } })) };
  cache.set(key, { at: now, value }); if (cache.size > 300) cache.delete(cache.keys().next().value); return value;
}

/** Looks people up through the connector's gateway, which GitHub lets ask far more often, and on the open API if the gateway is out of order. */
export const lookUp = (gate, options = {}) => async (name) => {
  if (gate) try { return await activity(name, { ...options, base: gate }); } catch (e) { if (e.kind === "name" || e.kind === "nobody") throw e; console.warn("GitHub connector:", e.message); }
  return activity(name, options);
};
