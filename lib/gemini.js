// Google Gemini (free tier from aistudio.google.com) — used when GEMINI_API_KEY is set and ANTHROPIC_API_KEY is not.
const MODEL = () => process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
export const geminiOn = () => !!process.env.GEMINI_API_KEY && !process.env.ANTHROPIC_API_KEY;

// Gemini accepts an OpenAPI subset: drop keys it rejects
function clean(s) {
  if (Array.isArray(s)) return s.map(clean);
  if (!s || typeof s !== "object") return s;
  const o = {};
  for (const [k, v] of Object.entries(s)) if (!["additionalProperties", "$schema", "default"].includes(k)) o[k] = clean(v);
  // free-form objects/arrays are not allowed: ask for JSON text instead (parsed back in fixArgs)
  if (o.type === "object" && (!o.properties || !Object.keys(o.properties).length)) return { type: "string", description: (o.description ? o.description + " " : "") + "(JSON object as text)" };
  if (o.type === "array" && !o.items) return { type: "string", description: (o.description ? o.description + " " : "") + "(JSON array as text)" };
  if (o.type === "object" && o.required && !o.required.length) delete o.required;
  return o;
}

export async function gemini({ system, contents, tools }) {
  const body = { systemInstruction: { parts: [{ text: system }] }, contents, generationConfig: { temperature: 0.6 } };
  if (tools?.length) body.tools = [{ functionDeclarations: tools.map(t => ({ name: t.name, description: t.description, ...(t.input_schema?.properties && Object.keys(t.input_schema.properties).length ? { parameters: clean(t.input_schema) } : {}) })) }];
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL()}:generateContent`, {
    method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY }, body: JSON.stringify(body),
  });
  const b = await r.json().catch(() => ({}));
  if (r.status === 429) { const e = new Error("busy"); e.busy = true; throw e; }
  if (!r.ok) throw new Error(b.error?.message || "Gemini " + r.status);
  return b.candidates?.[0]?.content || { role: "model", parts: [] };
}
export const textOf = c => (c.parts || []).filter(p => p.text).map(p => p.text).join("").trim();

// turn JSON-text arguments back into objects/arrays
export function fixArgs(a) {
  if (Array.isArray(a)) return a.map(fixArgs);
  if (a && typeof a === "object") return Object.fromEntries(Object.entries(a).map(([k, v]) => [k, fixArgs(v)]));
  if (typeof a === "string" && /^\s*[\[{]/.test(a)) { try { return JSON.parse(a); } catch {} }
  return a;
}
