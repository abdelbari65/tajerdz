import { accessToken } from "@/lib/gsheets";
import { activeCols, labelOf } from "@/lib/sheetcols";
export const dynamic = "force-dynamic";
// rewrites the header row of the merchant's sheet to match the chosen columns
export async function POST(req) {
  try {
    const { t, sheet, cols, color } = await req.json();
    if (!t || !/^[\w-]{20,}$/.test(sheet || "")) return Response.json({ error: "bad" }, { status: 400 });
    const H = { Authorization: "Bearer " + await accessToken(t), "Content-Type": "application/json" }, api = `https://sheets.googleapis.com/v4/spreadsheets/${sheet}`;
    const C = activeCols(cols), meta = await fetch(api + "?fields=sheets.properties", { headers: H }).then(r => r.json());
    if (!meta.sheets) return Response.json({ error: meta.error?.message || "لم نجد الجدول — ربما حُذف. افصل ثم اربط من جديد." }, { status: 400 });
    const p = meta.sheets[0].properties, gid = p.sheetId, title = p.title.replace(/'/g, "''");
    await fetch(`${api}/values/'${title}'!1:1:clear`, { method: "POST", headers: H });
    await fetch(`${api}/values/'${title}'!A1?valueInputOption=RAW`, { method: "PUT", headers: H, body: JSON.stringify({ values: [C.map(labelOf)] }) });
    const hex = /^#[0-9a-f]{6}$/i.test(color || "") ? color : "#6c47ff", rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    await fetch(`${api}:batchUpdate`, { method: "POST", headers: H, body: JSON.stringify({ requests: [
      { repeatCell: { range: { sheetId: gid, startRowIndex: 0, endRowIndex: 1 }, cell: { userEnteredFormat: { backgroundColor: { red: rgb[0], green: rgb[1], blue: rgb[2] }, textFormat: { bold: true, foregroundColor: { red: 1, green: 1, blue: 1 } }, horizontalAlignment: "CENTER" } }, fields: "userEnteredFormat(backgroundColor,textFormat,horizontalAlignment)" } },
      { updateSheetProperties: { properties: { sheetId: gid, gridProperties: { frozenRowCount: 1 } }, fields: "gridProperties.frozenRowCount" } },
      { autoResizeDimensions: { dimensions: { sheetId: gid, dimension: "COLUMNS", startIndex: 0, endIndex: C.length } } },
    ] }) });
    return Response.json({ ok: true });
  } catch (e) { return Response.json({ error: String(e.message || e) }, { status: 500 }); }
}
