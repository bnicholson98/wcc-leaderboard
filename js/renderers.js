/* Pure functions: take parsed sheet data -> return table HTML string. */

const esc = s =>
  String(s ?? "").replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

function renderLeaderboard({ rows }) {
  const body = rows.map(r => {
    const [pos, name, total] = r;
    const top = Number(pos) <= 3 ? "top" : "";
    return `<tr>
      <td class="rank ${top}">${esc(pos)}</td>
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

function renderGeneric({ headers, rows }) {
  const head = headers.map((h, i) =>
    `<th style="${i > 0 ? "text-align:right" : ""}">${esc(h)}</th>`).join("");

  const body = rows.map(r =>
    `<tr>` + r.map((v, i) =>
      `<td class="${i === 0 ? "name" : "num"}">${esc(v)}</td>`).join("") + `</tr>`
  ).join("");

  return `<div class="table-scroll"><table>
    <thead><tr>${head}</tr></thead>
    <tbody>${body}</tbody>
  </table></div>`;
}

/**
 * Targets: the Name column is merged across its sub-rows. gviz returns the
 * value only in the first row of a merge, so we group consecutive rows under
 * the most recent non-empty Name and apply a rowspan.
 */
function renderTargets({ headers, rows }) {
  const head = headers.map((h, i) =>
    `<th style="${i > 1 ? "text-align:right" : ""}">${esc(h)}</th>`).join("");

  const groups = [];
  rows.forEach(r => {
    if (String(r[0]).trim() !== "") groups.push([r]);          // new person
    else if (groups.length) groups[groups.length - 1].push(r); // sub-row
    else groups.push([r]);                                      // stray leading row
  });

  const body = groups.map(group =>
    group.map((r, idx) => {
      let cells = "";
      if (idx === 0) {
        cells += `<td class="merged name" rowspan="${group.length}">${esc(r[0])}</td>`;
      }
      cells += r.slice(1).map((v, i) =>
        `<td class="${i === 0 ? "name" : "num"}">${esc(v)}</td>`).join("");
      return `<tr>${cells}</tr>`;
    }).join("")
  ).join("");

  return `<div class="table-scroll"><table>
    <thead><tr>${head}</tr></thead>
    <tbody>${body}</tbody>
  </table></div>`;
}