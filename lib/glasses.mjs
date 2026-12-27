// How she thinks: a language model called through a Sprites connector, so no key is ever on this computer.
import { execFileSync } from "node:child_process";

/** Asks the Sprite which connector it may use. Returns the address of its gateway, or nothing. */
export function connector(name, run = (a) => execFileSync("sprite-env", a, { encoding: "utf8", timeout: 5000, stdio: ["ignore", "pipe", "ignore"] })) {
  try { const r = JSON.parse(run(["connectors", "find", name])); return r.match === "connected" ? r.connector.gateway_base_url.replace(/\/$/, "") : undefined; } catch { return undefined; }
}
// Free models that can use tools. OpenRouter tries each set in order when one is busy, and she tries the second set if the first is no help.
const FREE = [["prime-intellect/intellect-4:free", "z-ai/glm-5.3:free", "nvidia/nemotron-3.5-lightning:free"], ["google/gemma-4-31b-it:free", "google/gemma-4-26b-a4b-it:free", "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free"]];
/** Returns `ask(messages, tools)`, or undefined when there's no connector and she has to make do. */
export function glasses({ base = process.env.NANA_MODEL_URL ?? connector("openrouter"), sets = process.env.NANA_MODEL ? [[process.env.NANA_MODEL]] : FREE, fetcher = fetch } = {}) {
  if (!base) return undefined;
  const url = /\/v1$/.test(base) ? `${base}/chat/completions` : `${base}/v1/chat/completions`;
  return async (messages, tools) => {
    let why;
    for (const models of sets) {
      const r = await fetcher(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ model: models[0], models, messages, tools, max_tokens: 900, temperature: 0.8, reasoning: { effort: "low" } }), signal: AbortSignal.timeout(6500) });
      if (r.ok) { const m = (await r.json()).choices?.[0]?.message; if (m?.content?.trim() || m?.tool_calls?.length) return m; why = "the model said nothing"; }
      else { why = `the model said ${r.status}`; if (r.status !== 429 && r.status < 500 && r.status !== 404) break; }
    }
    throw new Error(why);
  };
}
