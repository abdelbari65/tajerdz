import { accessToken } from "@/lib/gsheets";
import { wName } from "@/lib/wilayas";
import { activeCols, colLetter } from "@/lib/sheetcols";
export const dynamic = "force-dynamic";
const ST = { pending: "جديدة", confirmed: "مؤكدة", shipped: "تم الشحن", delivered: "تم التسليم", returned: "مرتجعة", cancelled: "ملغاة", no_answer: "لم يرد" };
export async function POST(req) {
  try {
    const { t, sheet, event, o, cols } = await req.json();
    if (!t || !/^[\w-]{20,}$/.test(sheet || "") || !o?.id) return Response.json({ ok: false }, { status: 400 });
    const tok = await accessToken(t), H = { Authorization: "Bearer " + tok, "Content-Type": "application/json" }, base = `https://sheets.googleapis.com/v4/spreadsheets/${sheet}/values`;
    const C = activeCols(cols), id = String(o.id).slice(0, 8), last = colLetter(C.length - 1);
    const status = (event === "test" ? "🧪 تجربة — " : "") + (ST[o.status] || o.status);
    const val = {
      id, date: o.date, name: o.name, phone: "'" + o.phone, phone2: o.phone2 ? "'" + o.phone2 : "", wilaya: wName(o.wilaya), commune: o.commune,
      address: o.address || "", delivery: o.delivery, product: o.product, variant: o.variant || "", offer: o.offer || "", qty: o.qty, price: o.price,
      delivery_fee: o.delivery_fee, discount: o.discount, total: o.total, status, tracking: o.tracking || "", note: o.note || "", source: o.source || "",
    };
    const idCol = colLetter(C.findIndex(c => c.k === "id"));
    if (event === "update") {
      const ids = (await fetch(`${base}/${idCol}2:${idCol}`, { headers: H }).then(r => r.json())).values || [];
      const i = ids.findIndex(r => r[0] === id);
      if (i >= 0) {
        const data = ["status", "tracking"].map(k => [k, C.findIndex(c => c.k === k)]).filter(([, j]) => j >= 0)
          .map(([k, j]) => ({ range: `${colLetter(j)}${i + 2}`, values: [[val[k]]] }));
        if (data.length) await fetch(`${base}:batchUpdate`, { method: "POST", headers: H, body: JSON.stringify({ valueInputOption: "USER_ENTERED", data }) });
        return Response.json({ ok: true });
      }
    }
    const r = await fetch(`${base}/A1:${last}1:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`, { method: "POST", headers: H, body: JSON.stringify({ values: [C.map(c => val[c.k] ?? "")] }) });
    return Response.json({ ok: r.ok });
  } catch (e) { return Response.json({ ok: false, error: String(e.message || e) }, { status: 500 }); }
}
