// main.js — Emberledger's conductor: run state, screens (title, tower
// chart, combat, reward, shop, hearth, strange pages, victory), the
// rising-ember canvas, keyboard play, and ?scene= demo states used
// for the maker's screenshots.

import { CARD_LIBRARY, rewardPoolIds, starterDeckIds } from "./cards.js";
import { RELIC_LIBRARY } from "./enemies.js";
import {
  FLOOR_NAMES, findNode, generateTowerMap, makeRng, renderMiniMapStrip,
  renderTowerMap, shuffleWith, unlockNextRooms,
} from "./map.js";
import {
  endPlayerTurn, makeCardInstance, playCard, renderCard, renderCombat, startCombat,
} from "./combat.js";

const screenEl = document.getElementById("screen");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || 4217;

function newRun() {
  const rng = makeRng(seed);
  return {
    rng, hp: 80, maxHp: 80, gold: 99, weak: 0,
    deck: starterDeckIds(), relics: ["brass_compass"],
    mapRows: generateTowerMap(rng), currentNodeId: "r0c0",
    floor: 1, lastGold: 0, combat: null, pendingRoom: null,
  };
}

let run = newRun();
let view = "title";

function relicById(id) { return RELIC_LIBRARY.find((r) => r.id === id); }

function refreshChrome() {
  document.getElementById("stat-hp").textContent = `♥ ${run.hp}/${run.maxHp}`;
  document.getElementById("stat-gold").textContent = `◉ ${run.gold} GOLD`;
  const floorName = FLOOR_NAMES[Math.min(run.floor - 1, FLOOR_NAMES.length - 1)];
  document.getElementById("stat-floor").textContent =
    `FLOOR ${run.floor} · ${floorName.toUpperCase()}`;
  document.getElementById("stat-seed").textContent = `SEED ASH-${seed}`;
  document.getElementById("relic-bar").innerHTML = run.relics.map((id) => {
    const relic = relicById(id);
    return `<span class="relic-chip" title="${relic.name} — ${relic.text}">${relic.icon}</span>`;
  }).join("");
  document.getElementById("mini-map-strip").innerHTML =
    renderMiniMapStrip(run.mapRows, run.currentNodeId);
}

function show(html, nextView) {
  view = nextView;
  screenEl.innerHTML = html;
  refreshChrome();
}

/* ---------------- screens ---------------- */

function showTitle() {
  show(`
  <div class="title-panel">
    <div class="title-flame">🔥</div>
    <div class="title-name">EMBERLEDGER</div>
    <div class="title-sub">DESCENT OF THE ASH CARTOGRAPHER</div>
    <p class="title-story">The great archive-tower is burning from the top down, and you are
      the last cartographer who can chart a way out. Tear spell-pages from the flames,
      build a deck of ember and ink, read every warden's intent before it strikes —
      and climb nine floors to the Indexer, who has already filed your name under ASH.</p>
    <div class="title-features">
      <span>🂠 18 spell-pages</span><span>⚔ intent-reading combat</span>
      <span>🗺 branching tower chart</span><span>✦ relics &amp; elites</span><span>👑 one boss door</span>
    </div>
    <button class="big-button" id="begin-run">BEGIN THE DESCENT ▶</button>
  </div>`, "title");
  document.getElementById("begin-run").onclick = () => showMap();
}

function showMap() {
  show(renderTowerMap(run.mapRows, run.currentNodeId), "map");
  screenEl.querySelectorAll("[data-node]").forEach((el) => {
    el.onclick = () => enterRoom(el.dataset.node);
  });
}

function enterRoom(nodeId) {
  const node = findNode(run.mapRows, nodeId);
  if (!node || !node.available) return;
  node.visited = true;
  run.currentNodeId = nodeId;
  run.floor = node.row + 1;
  run.pendingRoom = node.type;
  if (node.type === "combat") beginFight(pickFight(false));
  else if (node.type === "elite") beginFight(["binder_brute", "ash_hound"]);
  else if (node.type === "boss") beginFight(["the_indexer", "margin_wraith"]);
  else if (node.type === "shop") showShop();
  else if (node.type === "rest") showRest();
  else if (node.type === "treasure") showTreasure();
  else showEvent();
}

function pickFight() {
  const pool = [["ink_warden", "ash_hound"], ["margin_wraith", "ash_hound"],
    ["ink_warden", "margin_wraith"], ["ash_hound", "ash_hound", "margin_wraith"]];
  return pool[Math.floor(run.rng() * pool.length)];
}

function beginFight(enemyIds) {
  run.combat = startCombat(run, enemyIds);
  showCombat();
}

function showCombat() {
  show(renderCombat(run, run.combat), "combat");
  const combat = run.combat;
  screenEl.querySelectorAll("[data-card]").forEach((el) => {
    el.onclick = () => {
      const result = playCard(run, combat, Number(el.dataset.card));
      afterCombatAction(result);
    };
  });
  screenEl.querySelectorAll("[data-enemy]").forEach((el) => {
    el.onclick = () => {
      if (!combat.selectedUid) return;
      const result = playCard(run, combat, combat.selectedUid, Number(el.dataset.enemy));
      afterCombatAction(result);
    };
  });
  document.getElementById("end-turn").onclick = () => {
    endPlayerTurn(run, combat);
    afterCombatAction("ended");
  };
}

function afterCombatAction() {
  const combat = run.combat;
  if (combat.over && !combat.won) return showGameOver();
  if (combat.over && combat.won) {
    if (run.pendingRoom === "boss") return showVictory();
    return showReward();
  }
  showCombat();
}

function rollRewardCards(count) {
  return shuffleWith(run.rng, rewardPoolIds()).slice(0, count)
    .map((id) => ({ id, ...CARD_LIBRARY[id] }));
}

function showReward() {
  const cards = rollRewardCards(3);
  const eliteBonus = run.pendingRoom === "elite"
    ? `<div class="choice-sub">☠ Elite felled — a relic joins your belt, and the pages offer themselves:</div>` : "";
  if (run.pendingRoom === "elite") grantRandomRelic();
  show(`
  <div class="choice-panel">
    <div class="choice-title">✦ VICTORY — +${run.lastGold} GOLD ✦</div>
    ${eliteBonus}
    <div class="choice-sub">Tear one spell-page from the fire and add it to your deck (${run.deck.length} pages), or leave them all to burn.</div>
    <div class="choice-row">
      ${cards.map((card) => renderCard(card, { big: true, attrs: `data-reward="${card.id}"` })).join("")}
    </div>
    <button class="skip-button" id="skip-reward">Leave the pages to burn</button>
  </div>`, "reward");
  screenEl.querySelectorAll("[data-reward]").forEach((el) => {
    el.onclick = () => { run.deck.push(el.dataset.reward); finishRoom(); };
  });
  document.getElementById("skip-reward").onclick = finishRoom;
}

function grantRandomRelic() {
  const unowned = RELIC_LIBRARY.filter((r) => !run.relics.includes(r.id));
  if (unowned.length) run.relics.push(unowned[Math.floor(run.rng() * unowned.length)].id);
}

function showShop() {
  const cards = rollRewardCards(3);
  const prices = cards.map((c) => ({ common: 45, uncommon: 75, rare: 130 }[c.rarity] || 60));
  show(`
  <div class="choice-panel">
    <div class="choice-title">◉ THE EMBER MARKET ◉</div>
    <div class="choice-sub">A moth in a waistcoat sells pages that have not burned yet. You carry ${run.gold} gold.</div>
    <div class="choice-row">
      ${cards.map((card, i) => `
        <div class="shop-item">${renderCard(card, { big: true, attrs: `data-buy="${i}"` })}
        <span class="price-tag">◉ ${prices[i]} GOLD</span></div>`).join("")}
    </div>
    <button class="skip-button" id="leave-shop">Climb on</button>
  </div>`, "shop");
  screenEl.querySelectorAll("[data-buy]").forEach((el) => {
    el.onclick = () => {
      const i = Number(el.dataset.buy);
      if (run.gold < prices[i]) return;
      run.gold -= prices[i];
      run.deck.push(cards[i].id);
      finishRoom();
    };
  });
  document.getElementById("leave-shop").onclick = finishRoom;
}

function showRest() {
  show(`
  <div class="choice-panel">
    <div class="choice-title">🔥 HEARTH REST 🔥</div>
    <div class="choice-sub">A fireplace that burns books nobody will miss. Warm your hands, cartographer.</div>
    <div class="event-card"><h2>The Quiet Hearth</h2>
      <p>Rest and heal 24 HP, or spend the quiet hour upgrading your craft:
      permanently add a <b>Pyre Sentence</b> to your deck.</p>
      <div class="event-choices">
        <button id="rest-heal">♥ Rest — heal 24 HP</button>
        <button id="rest-forge">⚖ Forge — gain Pyre Sentence</button>
      </div></div>
  </div>`, "rest");
  document.getElementById("rest-heal").onclick = () => {
    run.hp = Math.min(run.maxHp, run.hp + 24); finishRoom();
  };
  document.getElementById("rest-forge").onclick = () => {
    run.deck.push("pyre_sentence"); finishRoom();
  };
}

function showTreasure() {
  grantRandomRelic();
  const relic = relicById(run.relics[run.relics.length - 1]);
  show(`
  <div class="choice-panel">
    <div class="choice-title">✦ RELIC VAULT ✦</div>
    <div class="choice-sub">Behind a door of fused glass, something still glitters.</div>
    <div class="event-card"><h2>${relic.icon} ${relic.name}</h2><p>${relic.text}</p>
      <div class="event-choices"><button id="take-relic">Take it and climb</button></div></div>
  </div>`, "treasure");
  document.getElementById("take-relic").onclick = finishRoom;
}

function showEvent() {
  show(`
  <div class="choice-panel">
    <div class="choice-title">? A STRANGE PAGE ?</div>
    <div class="choice-sub">One page in this room is not burning. It is waiting.</div>
    <div class="event-card"><h2>The Page That Reads You</h2>
      <p>“Cartographer,” it writes itself, “I know a shortcut through the smoke.
      Give me a memory — <b>lose 8 HP</b> — and I will become any page you wish.
      Or read me aloud and take <b>60 gold</b> from the margin.”</p>
      <div class="event-choices">
        <button id="event-blood">🩸 Give a memory — lose 8 HP, gain a rare page</button>
        <button id="event-gold">◉ Read aloud — gain 60 gold</button>
      </div></div>
  </div>`, "event");
  document.getElementById("event-blood").onclick = () => {
    run.hp = Math.max(1, run.hp - 8);
    run.deck.push("final_draft");
    finishRoom();
  };
  document.getElementById("event-gold").onclick = () => { run.gold += 60; finishRoom(); };
}

function finishRoom() {
  unlockNextRooms(run.mapRows, run.currentNodeId);
  run.combat = null;
  showMap();
}

function showDeck() {
  const counts = {};
  for (const id of run.deck) counts[id] = (counts[id] || 0) + 1;
  const cards = Object.entries(counts).map(([id, n]) =>
    renderCard({ id, ...CARD_LIBRARY[id] }, { attrs: `title="×${n} in deck"` })).join("");
  show(`
  <div class="choice-panel">
    <div class="choice-title">🂠 YOUR DECK — ${run.deck.length} PAGES</div>
    <div class="choice-sub">Every page you have torn from the fire so far.</div>
    <div class="deck-grid">${cards}</div>
    <button class="skip-button" id="close-deck">Back</button>
  </div>`, "deck");
  document.getElementById("close-deck").onclick = () =>
    (run.combat ? showCombat() : showMap());
}

function showGameOver() {
  show(`
  <div class="title-panel">
    <div class="title-flame">🌑</div>
    <div class="title-name" style="font-size:58px">FILED UNDER ASH</div>
    <p class="title-story">The tower keeps your chart, cartographer — floor ${run.floor},
      ${run.deck.length} pages, ${run.gold} gold, all catalogued. But ash is patient,
      and every run redraws the map.</p>
    <button class="big-button" id="retry-run">CHART A NEW DESCENT ▶</button>
  </div>`, "over");
  document.getElementById("retry-run").onclick = () => { run = newRun(); showTitle(); };
}

function showVictory() {
  show(`
  <div class="title-panel">
    <div class="title-flame">👑</div>
    <div class="title-name" style="font-size:58px">THE INDEX BURNS</div>
    <p class="title-story">The Indexer's final entry writes itself in your hand:
      <i>“The cartographer walked out of the fire, chart complete.”</i>
      You escape with ${run.hp} HP, ${run.deck.length} pages and ${run.gold} gold.</p>
    <button class="big-button" id="again-run">DESCEND AGAIN ▶</button>
  </div>`, "victory");
  document.getElementById("again-run").onclick = () => { run = newRun(); showTitle(); };
}

/* ---------------- keyboard ---------------- */
document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (view === "combat" && run.combat) {
    if (key >= "1" && key <= "9") {
      const card = run.combat.hand[Number(key) - 1];
      if (card) afterCombatAction(playCard(run, run.combat, card.uid));
    } else if (key === "e") {
      endPlayerTurn(run, run.combat);
      afterCombatAction("ended");
    }
  }
  if (key === "m" && view !== "title") showMap();
  if (key === "d" && view !== "title") showDeck();
});

/* ---------------- rising embers ---------------- */
function startEmberCanvas() {
  const canvas = document.getElementById("ember-canvas");
  const ctx = canvas.getContext("2d");
  const embers = Array.from({ length: 90 }, () => ({
    x: Math.random() * 1280, y: Math.random() * 720,
    r: 1 + Math.random() * 2.6, speed: 0.35 + Math.random() * 1.1,
    sway: Math.random() * Math.PI * 2,
  }));
  function frame(time) {
    ctx.clearRect(0, 0, 1280, 720);
    for (const e of embers) {
      e.y -= e.speed;
      e.x += Math.sin(time / 700 + e.sway) * 0.45;
      if (e.y < -6) { e.y = 726; e.x = Math.random() * 1280; }
      const glow = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r * 4);
      glow.addColorStop(0, "rgba(255,190,90,.95)");
      glow.addColorStop(1, "rgba(255,110,40,0)");
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 4, 0, Math.PI * 2); ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/* ---------------- demo scenes for screenshots ---------------- */
function demoRun() {
  run.hp = 62; run.gold = 147; run.floor = 6;
  run.relics = ["brass_compass", "ember_locket", "iron_bookmark"];
  run.deck = [...starterDeckIds(), "ink_lance", "kindling_heart", "pyre_sentence",
    "spark_index", "wax_seal", "ledger_of_teeth"];
  run.currentNodeId = "r5c1";
  for (const row of run.mapRows) for (const node of row) {
    node.visited = node.row <= 5;
    node.available = node.row === 6;
  }
}

function demoCombatScene() {
  demoRun();
  run.pendingRoom = "combat";
  run.combat = startCombat(run, ["ink_warden", "ash_hound"]);
  const combat = run.combat;
  combat.enemies[0].hp = 31; combat.enemies[0].burn = 3; combat.enemies[0].vulnerable = 1;
  combat.enemies[0].intent = { intent: "attack", value: 11, label: "Stamp Slam" };
  combat.enemies[1].hp = 34; combat.enemies[1].weak = 1;
  combat.enemies[1].intent = { intent: "attack", value: 13, label: "Lunge" };
  combat.hand = ["cinder_arc", "ink_lance", "kindling_heart", "soot_veil", "pyre_sentence"]
    .map(makeCardInstance);
  combat.drawPile = combat.drawPile.slice(0, 9);
  combat.discardPile = ["ember_strike", "ash_guard", "margin_note", "ember_strike",
    "footnote_dagger", "ash_guard"].map(makeCardInstance);
  combat.exhaustPile = [makeCardInstance("margin_note")];
  combat.energy = 3; combat.block = 8; combat.turn = 3;
  combat.powers = ["kindling"];
  combat.floaters = [{ target: "Ink Warden", text: "-16", cls: "float-damage", id: 1 }];
  combat.log = ["Ink Lance tears the Warden's binding — Vulnerable!", "The Hound gathers to lunge. Block, burn, or finish it?"];
  showCombat();
}

function demoBossScene() {
  demoRun();
  run.floor = 9; run.hp = 54; run.gold = 203;
  run.currentNodeId = "r8c0";
  run.pendingRoom = "boss";
  run.combat = startCombat(run, ["the_indexer", "margin_wraith"]);
  const combat = run.combat;
  combat.enemies[0].hp = 121; combat.enemies[0].burn = 5; combat.enemies[0].block = 18;
  combat.enemies[0].intent = { intent: "attack", value: 14, hits: 2, label: "Cross-Reference" };
  combat.enemies[1].hp = 27;
  combat.enemies[1].intent = { intent: "debuff", value: 2, label: "Smudge: Vulnerable" };
  combat.hand = ["ledger_of_teeth", "final_draft", "vellum_wall", "blotted_name", "spark_index"]
    .map(makeCardInstance);
  combat.drawPile = combat.drawPile.slice(0, 7);
  combat.discardPile = combat.discardPile.concat(
    ["ember_strike", "ash_guard", "cinder_arc", "soot_veil", "wax_seal"].map(makeCardInstance));
  combat.energy = 3; combat.block = 12; combat.turn = 5;
  combat.log = ["THE INDEXER opens your file. Cross-Reference: 14 ×2 incoming.", "Burn ticks for 5 at end of turn — stall or strike?"];
  showCombat();
}

function boot() {
  startEmberCanvas();
  const scene = params.get("scene");
  if (scene === "combat") demoCombatScene();
  else if (scene === "boss") demoBossScene();
  else if (scene === "map") { demoRun(); showMap(); }
  else if (scene === "reward") { demoRun(); run.lastGold = 27; run.pendingRoom = "elite"; showReward(); }
  else if (scene === "shop") { demoRun(); showShop(); }
  else if (scene === "event") { demoRun(); showEvent(); }
  else if (scene === "title") showTitle();
  else showTitle();
}

boot();
