/* Handles all communication with Google Sheets (gviz JSON endpoint). */

function gvizUrl(sheetName) {
  return `https://docs.google.com/spreadsheets/d/${CONFIG.SHEET_ID}/gviz/tq`
       + `?tqx=out:json`
       + `&headers=1`                               // force exactly ONE header row
       + `&sheet=${encodeURIComponent(sheetName)}`;
}

/**
 * Fetches a sheet and returns { headers: string[], rows: (string)[][] }.
 * Merged cells come back as "" in their non-leading positions — renderers
 * that care about merges (e.g. Targets) handle that themselves.
 */
async function fetchSheet(sheetName) {
  const res = await fetch(gvizUrl(sheetName));
  const txt = await res.text();

  // gviz wraps JSON in a JS callback; extract the object.
  const json = JSON.parse(txt.substring(txt.indexOf("{"), txt.lastIndexOf("}") + 1));
  const table = json.table;

  const headers = table.cols.map(c => (c.label || "").trim());
  const rows = table.rows.map(r =>
    r.c.map(cell => (cell == null ? "" : (cell.f != null ? cell.f : cell.v)))
  );

  // Fallback: if gviz still gave no labels, promote the first data row.
  if (headers.every(h => h === "")) {
    return { headers: rows[0] || [], rows: rows.slice(1) };
  }
  return { headers, rows };
}