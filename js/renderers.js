/* Pure functions: take parsed sheet data -> return table HTML string. */

const esc = s =>
  String(s ?? "").replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

// Parse a numeric cell, ignoring thousands separators. Returns null if blank/NaN.
function toNumber(v) {
  if (v == null || String(v).trim() === "") return null;
  const n = parseFloat(String(v).replace(/,/g, ""));
  return isNaN(n) ? null : n;
}

/* ---------- Leaderboard (with gold/silver/bronze) ---------- */
function renderLeaderboard({ rows }) {
  const medals = ["gold", "silver", "bronze"];

  const body = rows.map(r => {
    const [pos, name, total] = r;
    const p = parseInt(pos, 10);
    const cls = p >= 1 && p <= 3 ? medals[p - 1] : "";
    return `<tr class="${cls}">
      <td class="rank ${cls}">${esc(pos)}</td>
      <td class="name">${esc(name)}</td>
      <td class="total">${esc(total)}</td>
    </tr>`;
  }).join("");

  return `<div class="table-scroll"><table>
    <thead><tr>
      <th>Pos</th><th>Name</th><th style="text-align:right">Total</th>
    </tr></thead>
    <tbody>${body}</tbody>
  </table></div>`;
}

/* ---------- Breakdown (app-generated Pos + sortable) ----------
   `sort` = { col: number|null, dir: 1 | -1 }.  Click handling lives in app.js.
   Pos is generated here (1..n of the displayed order), not from the sheet.   */
function renderBreakdown(data, sort = { col: null, dir: 1 }) {
  const { headers } = data;
  const rows = [...data.rows];

  if (sort.col !== null) {
    const c = sort.col;
    const numeric = rows.every(r => {
      const v = String(r[c]).trim();
      return v === "" || toNumber(v) !== null;
    });
    rows.sort((a, b) => {
      if (numeric) return ((toNumber(a[c]) ?? 0) - (toNumber(b[c]) ?? 0)) * sort.dir;
      return String(a[c]).localeCompare(String(b[c])) * sort.dir;
    });
  }

  const head = `<th>Pos</th>` + headers.map((h, i) => {
    const arrow = sort.col === i ? (sort.dir === 1 ? "▲" : "▼") : "";
    return `<th class="sortable" data-col="${i}" style="${i > 0 ? "text-align:right" : ""}">
      ${esc(h)}<span class="arrow">${arrow}</span>
    </th>`;
  }).join("");

  const body = rows.map((r, idx) =>
    `<tr>
       <td class="rank">${idx + 1}</td>
       ${r.map((v, i) => `<td class="${i === 0 ? "name" : "num"}">${esc(v)}</td>`).join("")}
     </tr>`
  ).join("");

  return `<div class="table-scroll"><table>
    <thead><tr>${head}</tr></thead>
    <tbody>${body}</tbody>
  </table></div>`;
}

/* ---------- Targets (merged Name + row/points states) ---------- */
function renderTargets({ headers, rows }) {
  const finalIdx  = headers.findIndex(h => /final\s*stage/i.test(h));
  const pointsIdx = headers.findIndex(h => /points/i.test(h));

  const head = headers.map((h, i) =>
    `<th style="${i > 1 ? "text-align:right" : ""}">${esc(h)}</th>`).join("");

  // Group consecutive rows under the most recent non-empty Name (merged cell).
  const groups = [];
  rows.forEach(r => {
    if (String(r[0]).trim() !== "") groups.push([r]);
    else if (groups.length) groups[groups.length - 1].push(r);
    else groups.push([r]);
  });

  const pointsClass = v => {
    const n = toNumber(v);
    if (n === null) return "";            // blank/null -> leave as is
    return n === 0 ? "points-zero" : "points-pos";
  };

  const body = groups.map(group =>
    group.map((r, idx) => {
      const complete = finalIdx >= 0 && String(r[finalIdx]).trim() !== "";

      let cells = "";
      if (idx === 0) {
        cells += `<td class="merged name" rowspan="${group.length}">${esc(r[0])}</td>`;
      }
      for (let i = 1; i < r.length; i++) {
        let cls = i === 1 ? "name" : "num";
        if (i === pointsIdx) {
          const pc = pointsClass(r[i]);
          if (pc) cls += " " + pc;
        }
        cells += `<td class="${cls}">${esc(r[i])}</td>`;
      }
      return `<tr class="${complete ? "complete" : ""}">${cells}</tr>`;
    }).join("")
  ).join("");

  return `<div class="table-scroll"><table>
    <thead><tr>${head}</tr></thead>
    <tbody>${body}</tbody>
  </table></div>`;
}