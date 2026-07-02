/* Wires everything together: tab switching, data loading, breakdown sorting. */

// Cached breakdown data + current sort, so sorting doesn't need a re-fetch.
const state = {
  breakdown: { data: null, sort: { col: null, dir: 1 } },
};

function switchTab(id) {
  document.querySelectorAll(".tab").forEach(t =>
    t.classList.toggle("active", t.dataset.tab === id));
  document.querySelectorAll(".panel").forEach(p =>
    p.classList.toggle("active", p.id === id));
}

// Generic single-tab loader for Leaderboard & Targets.
async function loadSimple(id, sheet, render) {
  const el = document.getElementById(id);
  try {
    el.innerHTML = render(await fetchSheet(sheet));
  } catch (e) {
    el.innerHTML = errorHtml(sheet);
    console.error(e);
  }
}

async function loadBreakdown() {
  const el = document.getElementById("breakdown");
  try {
    state.breakdown.data = await fetchSheet(CONFIG.SHEETS.breakdown);
    state.breakdown.sort = { col: null, dir: 1 };
    renderBreakdownPanel();
  } catch (e) {
    el.innerHTML = errorHtml(CONFIG.SHEETS.breakdown);
    console.error(e);
  }
}

function renderBreakdownPanel() {
  const { data, sort } = state.breakdown;
  document.getElementById("breakdown").innerHTML = renderBreakdown(data, sort);
}

const errorHtml = sheet =>
  `<div class="state error">⚠️ Could not load "${sheet}".<br>
   Check the Sheet ID, tab name, and sharing settings.</div>`;

async function loadAll() {
  const btn = document.getElementById("refreshBtn");
  btn.classList.add("loading");

  await Promise.all([
    loadSimple("leaderboard", CONFIG.SHEETS.leaderboard, renderLeaderboard),
    loadBreakdown(),
    loadSimple("targets", CONFIG.SHEETS.targets, renderTargets),
  ]);

  document.getElementById("updated").innerHTML =
    `<span class="pill">Updated ${new Date().toLocaleTimeString()}</span>`;
  btn.classList.remove("loading");
}

function init() {
  document.getElementById("tabs").addEventListener("click", e => {
    const tab = e.target.closest(".tab");
    if (tab) switchTab(tab.dataset.tab);
  });

  document.getElementById("refreshBtn").addEventListener("click", loadAll);

  // Breakdown column sorting (delegated, survives re-renders).
  document.getElementById("breakdown").addEventListener("click", e => {
    const th = e.target.closest("th[data-col]");
    if (!th || !state.breakdown.data) return;
    const col = Number(th.dataset.col);
    const s = state.breakdown.sort;
    s.dir = s.col === col ? -s.dir : 1;   // toggle direction, or asc on new column
    s.col = col;
    renderBreakdownPanel();
  });

  loadAll();
}

document.addEventListener("DOMContentLoaded", init);