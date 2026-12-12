// map.js — the tower chart: a branching map of rooms that ends a run.
// Fifteen floors of combat, elites, shops, rests and strange events,
// drawn as a cartographer's chart, with the Indexer's door at the top.

export const ROOM_TYPES = {
  combat: { icon: "⚔", label: "Combat", color: "#ff7a3c" },
  elite: { icon: "☠", label: "Elite", color: "#ff5a5a" },
  shop: { icon: "◉", label: "Shop", color: "#f2b33d" },
  rest: { icon: "🔥", label: "Hearth Rest", color: "#7ee08a" },
  event: { icon: "?", label: "Strange Page", color: "#b06ee8" },
  treasure: { icon: "✦", label: "Relic Vault", color: "#57c7e3" },
  boss: { icon: "👑", label: "THE INDEXER", color: "#ff5a5a" },
  start: { icon: "⌂", label: "Ashen Door", color: "#e8e2d4" },
};

export const FLOOR_NAMES = [
  "The Ashen Door", "Cinder Stacks", "The Smoke Gallery", "Inkwell Landing",
  "The Marginalia", "Vellum Vaults", "The Scorched Index", "Pyre Chapel",
  "The Final Catalogue",
];

// Deterministic seeded RNG so a seed always charts the same tower.
export function makeRng(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleWith(rng, list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Build 9 rows of rooms; each room links upward to 1–2 rooms so the
// player always chooses a road, never just walks a corridor.
export function generateTowerMap(rng) {
  const rowPlans = [
    ["start"],
    ["combat", "combat", "event"],
    ["combat", "shop", "combat"],
    ["elite", "combat", "rest"],
    ["combat", "event", "treasure", "combat"],
    ["rest", "elite", "shop"],
    ["combat", "combat", "event"],
    ["elite", "rest"],
    ["boss"],
  ];
  const rows = rowPlans.map((plan, rowIndex) =>
    plan.map((type, colIndex) => ({
      id: `r${rowIndex}c${colIndex}`,
      type, row: rowIndex, col: colIndex,
      x: plan.length === 1 ? 50 : 14 + (72 * colIndex) / (plan.length - 1),
      y: 90 - rowIndex * 10.25,
      links: [], visited: rowIndex === 0, available: rowIndex === 1,
    })));
  for (let r = 0; r < rows.length - 1; r++) {
    for (const node of rows[r]) {
      const above = rows[r + 1];
      const sorted = [...above].sort(
        (a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.links.push(sorted[0].id);
      if (sorted[1] && rng() < 0.55) node.links.push(sorted[1].id);
    }
    // Guarantee every room above is reachable from somewhere below.
    for (const node of rows[r + 1]) {
      const linked = rows[r].some((below) => below.links.includes(node.id));
      if (!linked) {
        const nearest = [...rows[r]].sort(
          (a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x))[0];
        nearest.links.push(node.id);
      }
    }
  }
  return rows;
}

export function floorNameForRow(row) {
  return FLOOR_NAMES[Math.min(row, FLOOR_NAMES.length - 1)];
}

export function countRoomsByType(rows) {
  const counts = {};
  for (const row of rows) for (const node of row) {
    counts[node.type] = (counts[node.type] || 0) + 1;
  }
  return counts;
}

export function findNode(rows, id) {
  for (const row of rows) for (const node of row) if (node.id === id) return node;
  return null;
}

export function unlockNextRooms(rows, fromId) {
  const from = findNode(rows, fromId);
  for (const row of rows) for (const node of row) node.available = false;
  if (!from) return;
  for (const id of from.links) {
    const node = findNode(rows, id);
    if (node) node.available = true;
  }
}

// The full chart screen: dashed roads, room seals, the boss door.
export function renderTowerMap(rows, currentId) {
  const lines = [];
  for (const row of rows) for (const node of row) {
    for (const id of node.links) {
      const target = findNode(rows, id);
      const lit = node.visited && (target.visited || target.available);
      lines.push(`<line x1="${node.x * 10}" y1="${node.y * 5.2}" x2="${target.x * 10}" y2="${target.y * 5.2}"
        class="map-road ${lit ? "map-road-lit" : ""}"/>`);
    }
  }
  const seals = [];
  for (const row of rows) for (const node of row) {
    const room = ROOM_TYPES[node.type];
    const state = node.id === currentId ? "map-node-current"
      : node.available ? "map-node-open"
      : node.visited ? "map-node-done" : "map-node-locked";
    seals.push(`
      <button class="map-node ${state} ${node.type === "boss" ? "map-node-boss" : ""}"
        style="left:${node.x}%;top:${node.y}%;--room:${room.color}"
        data-node="${node.id}" ${node.available ? "" : "disabled"}
        title="${room.label}">
        <span class="map-node-icon">${room.icon}</span>
        <span class="map-node-label">${node.type === "boss" ? "THE INDEXER" : room.label}</span>
      </button>`);
  }
  return `
    <div class="map-panel">
      <div class="map-title">🗺 THE TOWER CHART <span>— every road ends at the Indexer's door</span></div>
      <div class="map-chart">
        <svg class="map-roads" viewBox="0 0 1000 520" preserveAspectRatio="none">${lines.join("")}</svg>
        ${seals.join("")}
        <div class="map-legend">
          ${Object.values(ROOM_TYPES).slice(0, 6).map(
            (r) => `<span><i style="color:${r.color}">${r.icon}</i> ${r.label}</span>`).join("")}
        </div>
      </div>
      <div class="map-hint">Choose a glowing room to climb. Elites guard relics; hearths mend you; the crown ends the run — one way or the other.</div>
    </div>`;
}

// The slim progress strip that stays visible during combat, so the
// road ahead is readable even mid-fight (and in the cover shot).
export function renderMiniMapStrip(rows, currentId) {
  const cells = rows.map((row, index) => {
    const here = row.some((node) => node.id === currentId);
    const done = row.every((node) => node.visited) || index === 0;
    const icons = row.map((node) => ROOM_TYPES[node.type].icon).join(" ");
    const cls = here ? "mini-here" : done ? "mini-done" : "";
    return `<span class="mini-cell ${cls}" title="Floor ${index + 1}">${icons}</span>`;
  });
  return `<span class="mini-title">TOWER</span>${cells.join('<span class="mini-arrow">›</span>')}<span class="mini-boss">👑 BOSS</span>`;
}
