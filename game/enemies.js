// enemies.js — the wardens of the burning archive: ink-golems, ash
// hounds and the Indexer who catalogues the dead. Each enemy is a
// pattern of intents; combat.js rolls the next intent every turn so
// the player can always read the hit before it lands.

export const ENEMY_LIBRARY = {
  ink_warden: {
    name: "Ink Warden", hp: 46, kind: "warden", tier: "normal",
    flavour: "It stamps RETURN TO ASH on everything it touches.",
    moves: [
      { intent: "attack", value: 11, label: "Stamp Slam" },
      { intent: "buff", value: 8, label: "Fresh Ink: +8 Block" },
      { intent: "attack", value: 7, hits: 2, label: "Double Stamp" },
    ],
  },
  ash_hound: {
    name: "Ash Hound", hp: 34, kind: "hound", tier: "normal",
    flavour: "It fetches bones from books that burned a century ago.",
    moves: [
      { intent: "attack", value: 8, label: "Cinder Bite" },
      { intent: "debuff", value: 1, label: "Howl: you gain Weak" },
      { intent: "attack", value: 13, label: "Lunge" },
    ],
  },
  margin_wraith: {
    name: "Margin Wraith", hp: 40, kind: "wraith", tier: "normal",
    flavour: "A footnote that refused to stay at the bottom of the page.",
    moves: [
      { intent: "attack", value: 6, hits: 3, label: "Annotation Flurry" },
      { intent: "debuff", value: 2, label: "Smudge: you gain Vulnerable" },
      { intent: "buff", value: 10, label: "Fade: +10 Block" },
    ],
  },
  binder_brute: {
    name: "Binder Brute", hp: 78, kind: "brute", tier: "elite",
    flavour: "It sews heroes into the spine of the tower, one stitch at a time.",
    moves: [
      { intent: "attack", value: 18, label: "Spine Breaker" },
      { intent: "buff", value: 6, label: "Tighten Binding: +6 Strength" },
      { intent: "attack", value: 9, hits: 2, label: "Stitch, Stitch" },
    ],
  },
  the_indexer: {
    name: "THE INDEXER", hp: 168, kind: "boss", tier: "boss",
    flavour: "Keeper of the last catalogue. Your name is already filed under ASH.",
    moves: [
      { intent: "attack", value: 14, hits: 2, label: "Cross-Reference" },
      { intent: "debuff", value: 2, label: "File Under: Weak + Vulnerable" },
      { intent: "attack", value: 26, label: "Final Entry" },
      { intent: "buff", value: 18, label: "Rebind: +18 Block" },
    ],
  },
};

export const RELIC_LIBRARY = [
  { id: "brass_compass", icon: "🧭", name: "Brass Compass", text: "Draw 1 extra page on turn 1." },
  { id: "ember_locket", icon: "🔥", name: "Ember Locket", text: "Burn you apply deals +1 damage." },
  { id: "iron_bookmark", icon: "🔖", name: "Iron Bookmark", text: "Start each combat with 8 Block." },
  { id: "gilded_quill", icon: "🪶", name: "Gilded Quill", text: "Gain 25% more gold." },
  { id: "ashen_crown", icon: "👑", name: "Ashen Crown", text: "+1 Energy every turn. The tower notices you." },
  { id: "moth_lantern", icon: "🏮", name: "Moth Lantern", text: "Heal 4 HP after each combat." },
];

// Encounter tables by room kind, so the climb escalates by design.
export const ENCOUNTER_TABLES = {
  combat: [["ink_warden", "ash_hound"], ["margin_wraith", "ash_hound"],
    ["ink_warden", "margin_wraith"], ["ash_hound", "ash_hound", "margin_wraith"]],
  elite: [["binder_brute", "ash_hound"], ["binder_brute", "margin_wraith"]],
  boss: [["the_indexer", "margin_wraith"]],
};

export function intentBadge(move) {
  if (!move) return "";
  if (move.intent === "attack") {
    const hits = move.hits ? ` ×${move.hits}` : "";
    return `<span class="intent intent-attack">⚔ DMG ${move.value}${hits}</span>`;
  }
  if (move.intent === "buff") return `<span class="intent intent-buff">⬆ BUFF ${move.value}</span>`;
  return `<span class="intent intent-debuff">☠ HEX ${move.value}</span>`;
}

export function enemyArtSvg(kind) {
  const art = {
    warden: `
      <path d="M70 190 L84 84 Q86 40 130 34 Q174 40 176 84 L190 190Z" fill="#1d2b45"/>
      <path d="M84 84 L176 84 L182 150 L78 150Z" fill="#2c4166"/>
      <rect x="96" y="52" width="68" height="46" rx="10" fill="#101a2c"/>
      <circle cx="114" cy="74" r="8" fill="#57c7e3"/><circle cx="146" cy="74" r="8" fill="#57c7e3"/>
      <path d="M104 92 H156" stroke="#57c7e3" stroke-width="5" stroke-linecap="round"/>
      <path d="M62 96 Q30 130 44 172 L76 160 Q70 122 84 104Z" fill="#24365a"/>
      <path d="M198 96 Q230 130 216 172 L184 160 Q190 122 176 104Z" fill="#24365a"/>
      <rect x="196" y="150" width="52" height="30" rx="5" fill="#8a5a2b" transform="rotate(14 222 165)"/>
      <path d="M104 118 h52 M104 134 h38" stroke="#f2b33d" stroke-width="6" stroke-linecap="round"/>
      <circle cx="130" cy="34" r="12" fill="#f2b33d"/>`,
    hound: `
      <ellipse cx="128" cy="138" rx="74" ry="44" fill="#3a2c22"/>
      <path d="M176 104 Q226 84 234 122 Q238 152 202 158 L168 150Z" fill="#4a382a"/>
      <path d="M186 96 L172 56 L204 82Z" fill="#2c2018"/>
      <path d="M214 92 L216 50 L238 84Z" fill="#2c2018"/>
      <circle cx="206" cy="118" r="8" fill="#ff7a3c"/>
      <path d="M214 140 l8 14 l8-12 l8 12" stroke="#f4ead2" stroke-width="6" fill="none" stroke-linejoin="round"/>
      <path d="M58 118 Q18 96 26 58 Q52 84 72 104Z" fill="#ff7a3c"/>
      <rect x="82" y="166" width="18" height="42" rx="8" fill="#2c2018"/>
      <rect x="150" y="166" width="18" height="42" rx="8" fill="#2c2018"/>
      <path d="M84 118 q14 10 6 24 M116 108 q16 12 8 28 M148 112 q14 10 6 24" stroke="#ff9a4d" stroke-width="7" fill="none" stroke-linecap="round"/>`,
    wraith: `
      <path d="M130 22 Q186 34 184 104 L196 196 L164 168 L146 202 L128 166 L108 200 L94 164 L66 194 L76 104 Q74 34 130 22Z" fill="#cfe6f2" opacity=".92"/>
      <ellipse cx="108" cy="86" rx="13" ry="19" fill="#17304a"/>
      <ellipse cx="154" cy="86" rx="13" ry="19" fill="#17304a"/>
      <ellipse cx="131" cy="126" rx="10" ry="16" fill="#17304a"/>
      <path d="M78 116 Q38 128 30 164 M182 116 Q222 128 230 164" stroke="#cfe6f2" stroke-width="16" fill="none" stroke-linecap="round"/>
      <path d="M96 52 q34-14 68 0" stroke="#57c7e3" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    brute: `
      <path d="M58 198 L70 78 Q74 30 130 26 Q186 30 190 78 L202 198Z" fill="#4a2430"/>
      <rect x="92" y="44" width="76" height="54" rx="12" fill="#2a1420"/>
      <circle cx="114" cy="70" r="8" fill="#ff5a5a"/><circle cx="148" cy="70" r="8" fill="#ff5a5a"/>
      <path d="M104 90 l10-10 l10 10 l10-10 l10 10" stroke="#f4ead2" stroke-width="6" fill="none"/>
      <path d="M130 104 V196" stroke="#f2b33d" stroke-width="5" stroke-dasharray="10 8"/>
      <path d="M64 92 Q20 118 34 176 L72 164 Q66 124 82 106Z" fill="#5c2e3c"/>
      <path d="M196 92 Q240 118 226 176 L188 164 Q194 124 178 106Z" fill="#5c2e3c"/>`,
    boss: `
      <path d="M52 206 L66 66 Q72 14 130 10 Q188 14 194 66 L208 206Z" fill="#241a3d"/>
      <path d="M66 66 L194 66 L200 140 L60 140Z" fill="#37265c"/>
      <circle cx="130" cy="58" r="34" fill="#f4ead2"/>
      <circle cx="116" cy="54" r="7" fill="#241a3d"/><circle cx="144" cy="54" r="7" fill="#241a3d"/>
      <path d="M112 78 Q130 66 148 78" stroke="#c93b3b" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M92 26 L108 2 L124 24 L138 0 L152 24 L168 4 L172 30 Q130 16 92 26Z" fill="#f2b33d"/>
      <path d="M58 96 Q6 120 16 182 L60 166 Q56 126 74 108Z" fill="#2e2050"/>
      <path d="M202 96 Q254 120 244 182 L200 166 Q204 126 186 108Z" fill="#2e2050"/>
      <rect x="92" y="112" width="76" height="58" rx="6" fill="#f4ead2"/>
      <path d="M102 128 h56 M102 144 h44 M102 158 h50" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/>
      <circle cx="130" cy="96" r="10" fill="#ff5a5a"/>`,
  };
  return `<svg viewBox="0 0 260 220" class="enemy-svg" aria-hidden="true">${art[kind] || art.warden}</svg>`;
}

export function heroArtSvg() {
  return `<svg viewBox="0 0 260 220" class="enemy-svg hero-svg" aria-hidden="true">
    <path d="M66 206 L82 92 Q88 44 130 40 Q172 44 178 92 L194 206Z" fill="#7a2e1d"/>
    <path d="M82 92 L178 92 L186 156 L74 156Z" fill="#9c4023"/>
    <circle cx="130" cy="62" r="30" fill="#e8b98a"/>
    <path d="M98 58 Q104 22 130 20 Q158 22 162 58 L148 44 Q130 34 112 44Z" fill="#2c2018"/>
    <circle cx="118" cy="62" r="5" fill="#2c2018"/><circle cx="142" cy="62" r="5" fill="#2c2018"/>
    <path d="M118 80 Q130 88 142 80" stroke="#7a2e1d" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M74 104 Q30 128 40 178 L78 164 Q74 128 88 112Z" fill="#8a3620"/>
    <path d="M186 104 Q226 84 238 44 L216 34 Q202 70 178 88Z" fill="#8a3620"/>
    <circle cx="240" cy="36" r="17" fill="#ffb03a"/>
    <path d="M240 8 Q254 28 244 44 Q234 54 228 40 Q226 24 240 8Z" fill="#ff7a3c"/>
    <rect x="98" y="112" width="64" height="50" rx="6" fill="#f4ead2" transform="rotate(-6 130 137)"/>
    <path d="M108 128 h44 M108 142 h34" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/>
    <path d="M96 168 h68" stroke="#f2b33d" stroke-width="8" stroke-linecap="round"/>
  </svg>`;
}
