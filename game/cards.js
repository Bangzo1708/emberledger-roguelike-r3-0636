// cards.js — the Emberledger card library: every spell-page the Ash
// Cartographer can tear from the burning archive and add to the deck.
// A card is data only; combat.js interprets the effect fields.

export const RARITY_COLORS = {
  starter: "#9aa7b8", common: "#e8e2d4", uncommon: "#57c7e3",
  rare: "#f2b33d", curse: "#b06ee8",
};

export const CARD_LIBRARY = {
  ember_strike: { name: "Ember Strike", cost: 1, type: "attack", rarity: "starter",
    icon: "🔥", art: "flame", damage: 7,
    text: "Deal 7 damage. If the target is Burning, draw 1 page." },
  ash_guard: { name: "Ash Guard", cost: 1, type: "skill", rarity: "starter",
    icon: "🛡", art: "shield", block: 8,
    text: "Gain 8 Block. Ash remembers every blow it stopped." },
  margin_note: { name: "Margin Note", cost: 0, type: "skill", rarity: "common",
    icon: "✎", art: "quill", draw: 2, exhaust: true,
    text: "Draw 2 pages. Exhaust. A whisper in the margin." },
  cinder_arc: { name: "Cinder Arc", cost: 1, type: "attack", rarity: "common",
    icon: "☄", art: "arc", damage: 5, hits: 2, burn: 2,
    text: "Deal 5 damage twice. Apply 2 Burn." },
  ink_lance: { name: "Ink Lance", cost: 2, type: "attack", rarity: "uncommon",
    icon: "🖋", art: "lance", damage: 16, vulnerable: 1,
    text: "Deal 16 damage. Apply 1 Vulnerable." },
  soot_veil: { name: "Soot Veil", cost: 1, type: "skill", rarity: "common",
    icon: "🌫", art: "veil", block: 6, weakAll: 1,
    text: "Gain 6 Block. ALL enemies gain 1 Weak." },
  kindling_heart: { name: "Kindling Heart", cost: 1, type: "power", rarity: "rare",
    icon: "♥", art: "heart", power: "kindling",
    text: "POWER: At the start of your turn, gain 1 Energy and 4 Block." },
  pyre_sentence: { name: "Pyre Sentence", cost: 3, type: "attack", rarity: "rare",
    icon: "⚖", art: "pyre", damage: 24, burn: 4, exhaust: true,
    text: "Deal 24 damage. Apply 4 Burn. Exhaust." },
  footnote_dagger: { name: "Footnote Dagger", cost: 0, type: "attack", rarity: "uncommon",
    icon: "†", art: "dagger", damage: 4, draw: 1,
    text: "Deal 4 damage. Draw 1 page. Small print, sharp edge." },
  vellum_wall: { name: "Vellum Wall", cost: 2, type: "skill", rarity: "uncommon",
    icon: "▦", art: "wall", block: 16, retainBlock: true,
    text: "Gain 16 Block. Your Block does not fade next turn." },
  smoke_step: { name: "Smoke Step", cost: 1, type: "skill", rarity: "common",
    icon: "💨", art: "smoke", block: 5, draw: 1, energy: 1,
    text: "Gain 5 Block, draw 1 page, gain 1 Energy." },
  ledger_of_teeth: { name: "Ledger of Teeth", cost: 2, type: "attack", rarity: "rare",
    icon: "🦷", art: "teeth", damagePerCard: 3,
    text: "Deal 3 damage for each page in your discard pile." },
  blotted_name: { name: "Blotted Name", cost: 1, type: "attack", rarity: "uncommon",
    icon: "✂", art: "blot", damage: 9, weak: 2,
    text: "Deal 9 damage. Apply 2 Weak. Erase who they were." },
  final_draft: { name: "The Final Draft", cost: 2, type: "skill", rarity: "rare",
    icon: "📜", art: "draft", draw: 3, energy: 1, exhaust: true,
    text: "Draw 3 pages. Gain 1 Energy. Exhaust." },
  damp_page: { name: "Damp Page", cost: 1, type: "curse", rarity: "curse",
    icon: "💧", art: "damp", unplayable: true,
    text: "Unplayable. It will not burn. It only steams." },
  spark_index: { name: "Spark Index", cost: 1, type: "attack", rarity: "common",
    icon: "✦", art: "spark", damageAll: 6, burnAll: 1,
    text: "Deal 6 damage to ALL enemies. Apply 1 Burn to each." },
  wax_seal: { name: "Wax Seal", cost: 1, type: "skill", rarity: "uncommon",
    icon: "🔴", art: "seal", block: 9, heal: 3,
    text: "Gain 9 Block. Heal 3 HP. Sealed with red wax." },
  requiem_bell: { name: "Requiem Bell", cost: 2, type: "power", rarity: "uncommon",
    icon: "🔔", art: "bell", power: "requiem",
    text: "POWER: Whenever a page Exhausts, deal 5 damage to ALL enemies." },
};

export function starterDeckIds() {
  return [
    "ember_strike", "ember_strike", "ember_strike", "ember_strike",
    "ash_guard", "ash_guard", "ash_guard", "ash_guard",
    "margin_note", "cinder_arc", "soot_veil", "footnote_dagger",
  ];
}

export function rewardPoolIds() {
  return Object.keys(CARD_LIBRARY).filter(
    (id) => !["starter", "curse"].includes(CARD_LIBRARY[id].rarity));
}

// One-line tooltip summary, used by the deck viewer and shop tags.
export function describeCard(card) {
  const bits = [`${card.cost}⚡`, card.type, card.rarity];
  if (card.damage) bits.push(`${card.damage}${card.hits ? `×${card.hits}` : ""} dmg`);
  if (card.block) bits.push(`${card.block} block`);
  if (card.burn) bits.push(`${card.burn} burn`);
  if (card.draw) bits.push(`draw ${card.draw}`);
  if (card.exhaust) bits.push("exhaust");
  return bits.join(" · ");
}

export function cardArtSvg(card) {
  const hue = { attack: "#ff7a3c", skill: "#57c7e3", power: "#f2b33d", curse: "#b06ee8" }[card.type];
  const shapes = {
    flame: `<path d="M50 8 Q78 42 62 66 Q52 82 38 68 Q20 50 36 30 Q40 44 48 46 Q44 24 50 8Z" fill="${hue}"/><path d="M50 44 Q64 58 54 72 Q44 80 38 66 Q36 54 50 44Z" fill="#ffe9a8"/>`,
    shield: `<path d="M50 6 L84 18 V48 Q84 78 50 94 Q16 78 16 48 V18Z" fill="${hue}"/><path d="M50 16 L74 24 V48 Q74 70 50 83 Q26 70 26 48 V24Z" fill="#17304a"/>`,
    quill: `<path d="M78 6 Q30 14 22 70 L14 92 L34 78 Q82 66 78 6Z" fill="${hue}"/><path d="M24 84 Q48 44 74 16" stroke="#17304a" stroke-width="5" fill="none"/>`,
    arc: `<path d="M12 84 Q50 4 90 30" stroke="${hue}" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="90" cy="30" r="12" fill="#ffe9a8"/><circle cx="34" cy="52" r="6" fill="${hue}"/><circle cx="58" cy="30" r="5" fill="${hue}"/>`,
    lance: `<path d="M14 88 L74 20 L90 8 L82 30 L26 92Z" fill="${hue}"/><circle cx="24" cy="78" r="9" fill="#0d1622"/>`,
    veil: `<ellipse cx="50" cy="52" rx="40" ry="26" fill="${hue}" opacity=".8"/><ellipse cx="36" cy="40" rx="26" ry="18" fill="#dceef7" opacity=".8"/><ellipse cx="66" cy="42" rx="24" ry="16" fill="#a8d4e8" opacity=".8"/>`,
    heart: `<path d="M50 90 Q6 56 18 26 Q30 4 50 24 Q70 4 82 26 Q94 56 50 90Z" fill="${hue}"/><path d="M50 30 Q62 48 52 62 Q42 70 38 56 Q38 42 50 30Z" fill="#fff3c4"/>`,
    pyre: `<path d="M20 92 L50 34 L80 92Z" fill="#5a3a22"/><path d="M50 4 Q76 34 62 58 Q52 72 40 56 Q26 38 42 20 Q44 34 52 36 Q46 16 50 4Z" fill="${hue}"/>`,
    dagger: `<path d="M50 4 L60 52 L50 66 L40 52Z" fill="${hue}"/><rect x="34" y="66" width="32" height="8" rx="3" fill="#8a5a2b"/><rect x="45" y="74" width="10" height="18" rx="4" fill="#3a2a1a"/>`,
    wall: `<rect x="12" y="24" width="76" height="56" rx="4" fill="${hue}"/><path d="M12 42 H88 M12 62 H88 M38 24 V42 M64 42 V62 M38 62 V80" stroke="#17304a" stroke-width="5"/>`,
    smoke: `<path d="M22 78 Q8 52 34 42 Q30 18 56 16 Q84 16 82 40 Q98 54 82 70 Q60 88 22 78Z" fill="${hue}" opacity=".85"/>`,
    teeth: `<path d="M16 22 Q50 6 84 22 L76 66 L62 40 L50 72 L38 40 L24 66Z" fill="#f4ead2"/><path d="M16 22 Q50 6 84 22" stroke="${hue}" stroke-width="7" fill="none"/>`,
    blot: `<circle cx="50" cy="50" r="34" fill="#141021"/><circle cx="26" cy="34" r="12" fill="#141021"/><circle cx="74" cy="66" r="14" fill="#141021"/><path d="M30 30 L72 72 M72 30 L30 72" stroke="${hue}" stroke-width="7" stroke-linecap="round"/>`,
    draft: `<rect x="24" y="10" width="52" height="80" rx="6" fill="#f4ead2"/><path d="M34 30 H66 M34 44 H66 M34 58 H56" stroke="${hue}" stroke-width="6" stroke-linecap="round"/><circle cx="64" cy="76" r="10" fill="#c93b3b"/>`,
    damp: `<path d="M50 6 Q82 48 70 72 Q58 92 40 80 Q20 66 34 38 Q42 22 50 6Z" fill="${hue}"/>`,
    spark: `<path d="M50 2 L60 38 L96 50 L60 62 L50 98 L40 62 L4 50 L40 38Z" fill="${hue}"/><circle cx="50" cy="50" r="9" fill="#fff3c4"/>`,
    seal: `<circle cx="50" cy="50" r="38" fill="#c93b3b"/><circle cx="50" cy="50" r="27" fill="none" stroke="#f2b33d" stroke-width="5"/><path d="M38 62 L50 34 L62 62 M43 52 H57" stroke="#f2b33d" stroke-width="6" fill="none"/>`,
    bell: `<path d="M50 10 Q78 22 78 58 L86 74 H14 L22 58 Q22 22 50 10Z" fill="${hue}"/><circle cx="50" cy="84" r="9" fill="#8a5a2b"/>`,
  };
  return `<svg viewBox="0 0 100 100" class="card-art-svg" aria-hidden="true">${shapes[card.art] || shapes.spark}</svg>`;
}
