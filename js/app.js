/* Wires everything together: tab switching + data loading. */

const TABS = [
  { id: "leaderboard", sheet: CONFIG.SHEETS.leaderboard, render: renderLeaderboard },
  { id: "breakdown",   sheet: CONFIG.SHEETS.breakdown,   render: renderGeneric },
  { id: "targets",     sheet: CONFIG.SHEETS.targets,     render: renderTargets },
];

function switchTab(id) {
  document.querySelectorAll(".tab").forEach(t =>
    t.classList.toggle("active", t.dataset.tab === id));
  document.querySelectorAll(".panel").forEach(p =>
    p.classList.toggle("active", p.id === id));
}

async function loadAll() {
  const btn = document.getElementById("refreshBtn");
  btn.classList.add("loading");

  await Promise.all(TABS.map(async ({ id, sheet, render }) => {
    const el = document.getElementById(id);
    try {
      el.innerHTML = render(await fetchSheet(sheet));
    } catch (e) {
      el.innerHTML = `<div class="state error">⚠️ Could not load "${sheet}".<br>
        Check the Sheet ID, tab name, and sharing settings.</div>`;
      console.error(e);
    }
  }));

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
  loadAll();
}

document.addEventListener("DOMContentLoaded", init);