// combat.js — turn-based page-burning combat: energy, a hand of five,
// draw / discard / exhaust piles, enemy intents you can read before
// the hit, block, and the status trio Burn, Weak and Vulnerable.

import { CARD_LIBRARY, RARITY_COLORS, cardArtSvg } from "./cards.js";
import { ENEMY_LIBRARY, enemyArtSvg, heroArtSvg, intentBadge } from "./enemies.js";
import { shuffleWith } from "./map.js";

let uidCounter = 1;
export function makeCardInstance(cardId) {
  return { uid: uidCounter++, id: cardId, ...CARD_LIBRARY[cardId] };
}

export function spawnEnemy(enemyId, rng) {
  const base = ENEMY_LIBRARY[enemyId];
  const enemy = {
    id: enemyId, name: base.name, kind: base.kind, flavour: base.flavour,
    hp: base.hp, maxHp: base.hp, block: 0, strength: 0,
    burn: 0, weak: 0, vulnerable: 0, moveIndex: 0, intent: null,
  };
  rollIntent(enemy, rng);
  return enemy;
}

export function rollIntent(enemy, rng) {
  const moves = ENEMY_LIBRARY[enemy.id].moves;
  enemy.intent = moves[Math.floor(rng() * moves.length)];
  return enemy.intent;
}

export function startCombat(run, enemyIds) {
  const combat = {
    enemies: enemyIds.map((id) => spawnEnemy(id, run.rng)),
    drawPile: shuffleWith(run.rng, run.deck.map((id) => makeCardInstance(id))),
    hand: [], discardPile: [], exhaustPile: [],
    energy: 3, maxEnergy: run.relics.includes("ashen_crown") ? 4 : 3,
    block: run.relics.includes("iron_bookmark") ? 8 : 0,
    retainBlock: false, powers: [], turn: 1, selectedUid: null,
    log: ["The pages stir. Choose your first spell."],
    floaters: [], over: false, won: false,
  };
  drawPages(run, combat, run.relics.includes("brass_compass") ? 6 : 5);
  return combat;
}

export function drawPages(run, combat, count) {
  for (let i = 0; i < count; i++) {
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = shuffleWith(run.rng, combat.discardPile);
      combat.discardPile = [];
      combat.log.push("Discard reshuffled into the deck.");
    }
    if (combat.hand.length < 10) combat.hand.push(combat.drawPile.pop());
  }
}

function addFloater(combat, target, text, cls) {
  combat.floaters.push({ target, text, cls, id: Math.random() });
}

export function damageEnemy(run, combat, enemy, raw) {
  let amount = raw;
  if (enemy.vulnerable > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  amount -= blocked;
  enemy.hp = Math.max(0, enemy.hp - amount);
  addFloater(combat, enemy.name, blocked && !amount ? "BLOCKED" : `-${amount}`, "float-damage");
  if (enemy.hp === 0) combat.log.push(`${enemy.name} crumbles to ash!`);
  checkCombatEnd(run, combat);
}

export function damageHero(run, combat, raw) {
  const blocked = Math.min(combat.block, raw);
  combat.block -= blocked;
  const amount = raw - blocked;
  run.hp = Math.max(0, run.hp - amount);
  addFloater(combat, "hero", blocked && !amount ? "BLOCKED" : `-${amount}`, "float-hurt");
  if (run.hp === 0) { combat.over = true; combat.won = false; }
}

function checkCombatEnd(run, combat) {
  if (combat.enemies.every((e) => e.hp <= 0)) {
    combat.over = true; combat.won = true;
    const gold = Math.round((18 + Math.floor(run.rng() * 16)) *
      (run.relics.includes("gilded_quill") ? 1.25 : 1));
    run.gold += gold;
    run.lastGold = gold;
    if (run.relics.includes("moth_lantern")) run.hp = Math.min(run.maxHp, run.hp + 4);
  }
}

// Play a card. Attacks with a single target return "needs-target"
// until the player clicks an enemy; everything else resolves at once.
export function playCard(run, combat, uid, targetIndex) {
  const index = combat.hand.findIndex((c) => c.uid === uid);
  if (index < 0) return "missing";
  const card = combat.hand[index];
  if (card.unplayable) { combat.log.push(`${card.name} will not burn.`); return "unplayable"; }
  if (card.cost > combat.energy) { combat.log.push("Not enough Energy."); return "energy"; }
  const needsTarget = (card.damage || card.damagePerCard || card.weak || card.vulnerable)
    && !card.damageAll;
  const living = combat.enemies.filter((e) => e.hp > 0);
  if (needsTarget && targetIndex === undefined && living.length > 1) {
    combat.selectedUid = uid;
    return "needs-target";
  }
  const target = needsTarget
    ? (targetIndex !== undefined ? combat.enemies[targetIndex] : living[0]) : null;
  if (needsTarget && (!target || target.hp <= 0)) return "needs-target";

  combat.energy -= card.cost;
  combat.hand.splice(index, 1);
  combat.selectedUid = null;
  const burnBonus = run.relics.includes("ember_locket") ? 1 : 0;

  if (card.damage) {
    const hits = card.hits || 1;
    for (let h = 0; h < hits; h++) damageEnemy(run, combat, target, card.damage);
    if (target.burn > 0 && card.id === "ember_strike") drawPages(run, combat, 1);
  }
  if (card.damagePerCard) {
    damageEnemy(run, combat, target, card.damagePerCard * combat.discardPile.length);
  }
  if (card.damageAll) {
    for (const e of combat.enemies) if (e.hp > 0) damageEnemy(run, combat, e, card.damageAll);
  }
  if (card.burn && target) target.burn += card.burn + burnBonus;
  if (card.burnAll) for (const e of combat.enemies) if (e.hp > 0) e.burn += card.burnAll + burnBonus;
  if (card.weak && target) target.weak += card.weak;
  if (card.vulnerable && target) target.vulnerable += card.vulnerable;
  if (card.weakAll) for (const e of combat.enemies) if (e.hp > 0) e.weak += card.weakAll;
  if (card.block) { combat.block += card.block; addFloater(combat, "hero", `+${card.block} 🛡`, "float-block"); }
  if (card.retainBlock) combat.retainBlock = true;
  if (card.heal) run.hp = Math.min(run.maxHp, run.hp + card.heal);
  if (card.energy) combat.energy += card.energy;
  if (card.draw) drawPages(run, combat, card.draw);
  if (card.power) { combat.powers.push(card.power); combat.log.push(`${card.name} takes hold.`); }

  if (card.exhaust) {
    combat.exhaustPile.push(card);
    if (combat.powers.includes("requiem")) {
      for (const e of combat.enemies) if (e.hp > 0) damageEnemy(run, combat, e, 5);
    }
  } else {
    combat.discardPile.push(card);
  }
  combat.log.push(`Played ${card.name}.`);
  checkCombatEnd(run, combat);
  return "played";
}

export function endPlayerTurn(run, combat) {
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  combat.selectedUid = null;
  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0) continue;
    if (enemy.burn > 0) {
      enemy.hp = Math.max(0, enemy.hp - enemy.burn);
      addFloater(combat, enemy.name, `🔥-${enemy.burn}`, "float-burn");
      enemy.burn = Math.max(0, enemy.burn - 1);
      if (enemy.hp === 0) { combat.log.push(`${enemy.name} burns away!`); continue; }
    }
    const move = enemy.intent;
    if (move.intent === "attack") {
      let value = move.value + enemy.strength;
      if (enemy.weak > 0) value = Math.floor(value * 0.75);
      for (let h = 0; h < (move.hits || 1); h++) damageHero(run, combat, value);
      combat.log.push(`${enemy.name}: ${move.label} for ${value}.`);
    } else if (move.intent === "buff") {
      if (move.label.includes("Strength")) enemy.strength += move.value;
      else enemy.block += move.value;
      combat.log.push(`${enemy.name}: ${move.label}.`);
    } else {
      run.weak = (run.weak || 0) + 1;
      combat.log.push(`${enemy.name}: ${move.label}.`);
    }
    if (enemy.weak > 0) enemy.weak--;
    if (enemy.vulnerable > 0) enemy.vulnerable--;
    rollIntent(enemy, run.rng);
    if (combat.over) return;
  }
  checkCombatEnd(run, combat);
  if (combat.over) return;
  combat.turn++;
  combat.energy = combat.maxEnergy;
  if (!combat.retainBlock) combat.block = 0;
  combat.retainBlock = false;
  if (combat.powers.includes("kindling")) { combat.energy += 1; combat.block += 4; }
  drawPages(run, combat, 5);
  combat.log.push(`— Turn ${combat.turn} —`);
}

// Total damage telegraphed for next enemy phase, after Weak — the
// number the player plans their Block around.
export function previewIncomingDamage(combat) {
  let total = 0;
  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0 || !enemy.intent || enemy.intent.intent !== "attack") continue;
    let value = enemy.intent.value + enemy.strength;
    if (enemy.weak > 0) value = Math.floor(value * 0.75);
    total += value * (enemy.intent.hits || 1);
  }
  return total;
}

function statusPips(enemy) {
  const pips = [];
  if (enemy.burn) pips.push(`<span class="pip pip-burn">🔥 Burn ${enemy.burn}</span>`);
  if (enemy.weak) pips.push(`<span class="pip pip-weak">▼ Weak ${enemy.weak}</span>`);
  if (enemy.vulnerable) pips.push(`<span class="pip pip-vuln">✦ Vulnerable ${enemy.vulnerable}</span>`);
  if (enemy.block) pips.push(`<span class="pip pip-block">🛡 Block ${enemy.block}</span>`);
  if (enemy.strength) pips.push(`<span class="pip pip-str">💪 Str +${enemy.strength}</span>`);
  return pips.join("");
}

export function renderCard(card, opts = {}) {
  const color = RARITY_COLORS[card.rarity];
  const affordable = opts.energy === undefined || card.cost <= opts.energy;
  const cls = ["card", `card-${card.type}`, affordable ? "" : "card-dim",
    opts.selected ? "card-selected" : "", opts.big ? "card-big" : ""].join(" ");
  return `
  <button class="${cls}" style="--rarity:${color}" data-card="${card.uid ?? card.id}"
    ${opts.attrs || ""}>
    <span class="card-cost">${card.cost}</span>
    <span class="card-name">${card.name}</span>
    <span class="card-art">${cardArtSvg(card)}</span>
    <span class="card-type">${card.type.toUpperCase()} · ${card.rarity.toUpperCase()}${card.exhaust ? " · EXHAUST" : ""}</span>
    <span class="card-text">${card.text}</span>
  </button>`;
}

export function renderCombat(run, combat) {
  const enemies = combat.enemies.map((enemy, i) => `
    <div class="enemy ${enemy.hp <= 0 ? "enemy-dead" : ""} ${combat.selectedUid ? "enemy-targetable" : ""}"
         data-enemy="${i}">
      <div class="intent-row">${intentBadge(enemy.intent)}
        <span class="intent-label">${enemy.intent ? enemy.intent.label : ""}</span></div>
      <div class="enemy-art">${enemyArtSvg(enemy.kind)}
        ${combat.floaters.filter((f) => f.target === enemy.name)
          .map((f) => `<span class="floater ${f.cls}">${f.text}</span>`).join("")}
      </div>
      <div class="enemy-name">${enemy.name}</div>
      <div class="hp-bar"><div class="hp-fill" style="width:${(100 * enemy.hp) / enemy.maxHp}%"></div>
        <span>♥ ${enemy.hp}/${enemy.maxHp}</span></div>
      <div class="pip-row">${statusPips(enemy)}</div>
    </div>`).join("");

  const hand = combat.hand.map((card) =>
    renderCard(card, { energy: combat.energy, selected: combat.selectedUid === card.uid })).join("");

  const energyOrbs = Array.from({ length: combat.maxEnergy }, (_, i) =>
    `<span class="orb ${i < combat.energy ? "orb-lit" : ""}">✦</span>`).join("");

  return `
  <section class="combat-scene">
    <div class="battlefield">
      <div class="hero-side">
        <div class="hero-art">${heroArtSvg()}
          ${combat.floaters.filter((f) => f.target === "hero")
            .map((f) => `<span class="floater ${f.cls}">${f.text}</span>`).join("")}
        </div>
        <div class="enemy-name">THE ASH CARTOGRAPHER</div>
        <div class="hp-bar hero-hp"><div class="hp-fill" style="width:${(100 * run.hp) / run.maxHp}%"></div>
          <span>♥ ${run.hp}/${run.maxHp}</span></div>
        <div class="pip-row">
          ${combat.block ? `<span class="pip pip-block">🛡 Block ${combat.block}</span>` : ""}
          ${combat.powers.map((p) => `<span class="pip pip-power">✦ ${p}</span>`).join("")}
        </div>
      </div>
      <div class="versus">⚔<span>TURN ${combat.turn}</span></div>
      <div class="enemy-side">${enemies}</div>
    </div>
    <div class="combat-log">${combat.log.slice(-2).join(" · ")}</div>
    <div class="hand-row">
      <div class="pile pile-draw"><span class="pile-icon">🂠</span><b>${combat.drawPile.length}</b><small>DECK</small></div>
      <div class="energy-box">
        <div class="energy-orbs">${energyOrbs}</div>
        <div class="energy-label">ENERGY ${combat.energy}/${combat.maxEnergy}</div>
      </div>
      <div class="hand">${hand}</div>
      <div class="pile pile-discard"><span class="pile-icon">🗑</span><b>${combat.discardPile.length}</b><small>DISCARD</small></div>
      <div class="pile pile-exhaust"><span class="pile-icon">♨</span><b>${combat.exhaustPile.length}</b><small>EXHAUST</small></div>
      <button id="end-turn">END TURN ▶<small>press E</small></button>
    </div>
  </section>`;
}
