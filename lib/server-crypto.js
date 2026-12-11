import crypto from "crypto";
// keys derived from server-only secrets; nothing here reaches the browser
const key = (salt) => crypto.createHash("sha256").update(salt + ":" + (process.env.GOOGLE_CLIENT_SECRET || process.env.TELEGRAM_BOT_TOKEN || "")).digest();
export const b64u = (b) => Buffer.from(b).toString("base64url");
export function seal(text) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", key("tajer-g-enc"), iv);
  const enc = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return b64u(Buffer.concat([iv, c.getAuthTag(), enc]));
}
export function open(s) {
  const b = Buffer.from(s, "base64url"), d = crypto.createDecipheriv("aes-256-gcm", key("tajer-g-enc"), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28)); return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
}
export const sign = (data) => { const p = b64u(JSON.stringify(data)); return p + "." + b64u(crypto.createHmac("sha256", key("tajer-state")).update(p).digest()); };
export function verify(s) {
  const [p, sig] = String(s || "").split("."); if (!p || !sig) return null;
  const ok = b64u(crypto.createHmac("sha256", key("tajer-state")).update(p).digest());
  if (ok.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(ok), Buffer.from(sig))) return null;
  try { return JSON.parse(Buffer.from(p, "base64url").toString()); } catch { return null; }
}
export const tgSecret = () => crypto.createHash("sha256").update("tg-hook:" + (process.env.TELEGRAM_BOT_TOKEN || "")).digest("hex").slice(0, 48);
