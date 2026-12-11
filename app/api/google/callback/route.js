import { verify, seal, b64u } from "@/lib/server-crypto";
export const dynamic = "force-dynamic";
const HEAD = ["رقم الطلب", "التاريخ", "الاسم", "الهاتف", "هاتف 2", "الولاية", "البلدية", "العنوان", "التوصيل", "المنتج", "المتغير", "العرض", "الكمية", "سعر التوصيل", "التخفيض", "المجموع", "الحالة", "التتبع", "ملاحظة", "المصدر"];
export async function GET(req) {
  const u = new URL(req.url), back = (h) => Response.redirect(u.origin + "/dashboard/integrations#" + h, 302);
  if (u.searchParams.get("error")) return back("gs_err=" + encodeURIComponent("تم إلغاء الربط"));
  const st = verify(u.searchParams.get("state"));
  if (!st || Date.now() - st.t > 15 * 60e3) return back("gs_err=" + encodeURIComponent("انتهت مدة الربط، عاود جرب"));
  const tok = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code: u.searchParams.get("code"), client_id: process.env.GOOGLE_CLIENT_ID, client_secret: process.env.GOOGLE_CLIENT_SECRET, redirect_uri: u.origin + "/api/google/callback", grant_type: "authorization_code" }) }).then(r => r.json());
  if (!tok.refresh_token) return back("gs_err=" + encodeURIComponent("ما قدرناش نكملو الربط مع Google، عاود جرب"));
  const H = { Authorization: "Bearer " + tok.access_token, "Content-Type": "application/json" };
  const sh = await fetch("https://sheets.googleapis.com/v4/spreadsheets", { method: "POST", headers: H, body: JSON.stringify({
    properties: { title: "طلبيات " + (st.n || "متجري") + " — TajerDZ", locale: "ar" },
    sheets: [{ properties: { title: "الطلبيات", rightToLeft: true, gridProperties: { frozenRowCount: 1 } } }] }) }).then(r => r.json());
  if (!sh.spreadsheetId) return back("gs_err=" + encodeURIComponent("ما قدرناش ننشئو الجدول: " + (sh.error?.message || "")));
  const gid = sh.sheets[0].properties.sheetId;
  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${sh.spreadsheetId}/values/A1:T1?valueInputOption=RAW`, { method: "PUT", headers: H, body: JSON.stringify({ values: [HEAD] }) });
  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${sh.spreadsheetId}:batchUpdate`, { method: "POST", headers: H, body: JSON.stringify({ requests: [
    { repeatCell: { range: { sheetId: gid, startRowIndex: 0, endRowIndex: 1 }, cell: { userEnteredFormat: { backgroundColor: { red: .42, green: .28, blue: 1 }, textFormat: { bold: true, foregroundColor: { red: 1, green: 1, blue: 1 } }, horizontalAlignment: "CENTER" } }, fields: "userEnteredFormat(backgroundColor,textFormat,horizontalAlignment)" } },
    { autoResizeDimensions: { dimensions: { sheetId: gid, dimension: "COLUMNS", startIndex: 0, endIndex: 20 } } },
    { setBasicFilter: { filter: { range: { sheetId: gid, startRowIndex: 0, startColumnIndex: 0, endColumnIndex: 20 } } } },
  ] }) });
  let email = "";
  try { email = (await fetch("https://www.googleapis.com/oauth2/v2/userinfo", { headers: H }).then(r => r.json())).email || ""; } catch {}
  return back("gs=" + b64u(JSON.stringify({ t: seal(tok.refresh_token), s: sh.spreadsheetId, e: email, store: st.s })));
}
