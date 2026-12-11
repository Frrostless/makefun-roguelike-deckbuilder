// Rendering: DOM cards + inline SVG creatures drawn from code (no assets).
import { cardDef, floodZone, ACTS } from './data.js';
import { effectiveCost, intentText } from './engine.js';

export function esc(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;'); }

// One original SVG creature per shape family, tinted by hue.
export function creatureSVG(shape, hue, size) {
  const c1 = `hsl(${hue} 70% 55%)`, c2 = `hsl(${hue} 65% 35%)`, c3 = `hsl(${(hue+40)%360} 80% 65%)`;
  const eye = `<circle cx="38" cy="42" r="4" fill="#fff"/><circle cx="38" cy="42" r="2" fill="#122"/><circle cx="62" cy="42" r="4" fill="#fff"/><circle cx="62" cy="42" r="2" fill="#122"/>`;
  const bodies = {
    crab: `<ellipse cx="50" cy="58" rx="30" ry="20" fill="${c1}"/><circle cx="16" cy="44" r="11" fill="${c2}"/><circle cx="84" cy="44" r="11" fill="${c2}"/><path d="M22 72 l-10 10 M78 72 l10 10 M30 76 l-6 12 M70 76 l6 12" stroke="${c2}" stroke-width="5" stroke-linecap="round"/>${eye}`,
    jelly: `<path d="M22 48 a28 24 0 0 1 56 0 Z" fill="${c1}" opacity=".9"/><path d="M28 48 q4 18 -2 30 M42 50 q3 16 -2 28 M58 50 q-3 16 2 28 M72 48 q-4 18 2 30" stroke="${c3}" stroke-width="4" fill="none" stroke-linecap="round"/>${eye}`,
    gull: `<ellipse cx="50" cy="56" rx="22" ry="16" fill="${c1}"/><path d="M30 50 L4 34 L28 62 Z" fill="${c2}"/><path d="M70 50 L96 34 L72 62 Z" fill="${c2}"/><path d="M50 42 L64 48 L50 52 Z" fill="#f4b942"/><circle cx="44" cy="44" r="3" fill="#122"/>`,
    urchin: `<circle cx="50" cy="56" r="20" fill="${c2}"/><g stroke="${c1}" stroke-width="4" stroke-linecap="round"><path d="M50 30 V14 M34 38 L22 24 M66 38 L78 24 M28 56 H10 M72 56 H90 M36 72 L26 86 M64 72 L74 86"/></g>${eye}`,
    eel: `<path d="M14 66 Q34 30 52 52 T88 40" stroke="${c1}" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M14 66 Q34 30 52 52 T88 40" stroke="${c3}" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="86" cy="40" r="3" fill="#122"/>`,
    brute: `<rect x="26" y="34" width="48" height="42" rx="14" fill="${c1}"/><circle cx="30" cy="36" r="9" fill="${c2}"/><circle cx="70" cy="36" r="9" fill="${c2}"/><circle cx="50" cy="28" r="8" fill="${c3}"/>${eye}<path d="M38 62 h24" stroke="#122" stroke-width="4" stroke-linecap="round"/>`,
    wraith: `<path d="M28 78 V44 a22 22 0 0 1 44 0 V78 l-8-8-7 8-7-8-7 8-7-8 Z" fill="${c1}" opacity=".85"/><circle cx="41" cy="46" r="4" fill="#dff6ff"/><circle cx="59" cy="46" r="4" fill="#dff6ff"/><ellipse cx="50" cy="60" rx="5" ry="8" fill="#122"/>`,
    angler: `<ellipse cx="48" cy="58" rx="28" ry="19" fill="${c2}"/><path d="M50 40 Q58 22 72 26" stroke="${c1}" stroke-width="4" fill="none"/><circle cx="74" cy="27" r="7" fill="#ffe27a"/><path d="M30 64 l6-6 6 6 6-6 6 6" stroke="#fff" stroke-width="3" fill="none"/>${eye}`,
    squid: `<path d="M30 52 a20 22 0 0 1 40 0 l4 10 H26 Z" fill="${c1}"/><path d="M30 62 q-4 14 2 22 M44 64 q-2 14 2 22 M58 64 q2 14-2 22 M70 62 q4 14-2 22" stroke="${c2}" stroke-width="5" fill="none" stroke-linecap="round"/>${eye}`,
    turtle: `<ellipse cx="50" cy="58" rx="32" ry="20" fill="${c2}"/><path d="M28 52 a24 16 0 0 1 44 0 Z" fill="${c1}"/><path d="M38 44 l8 8 8-8 M50 52 v10" stroke="${c2}" stroke-width="3"/><circle cx="82" cy="54" r="8" fill="${c1}"/><circle cx="84" cy="52" r="2" fill="#122"/>`,
    captain: `<circle cx="50" cy="38" r="16" fill="${c3}"/><path d="M28 30 h44 l-6-12 H34 Z" fill="${c2}"/><path d="M32 76 V56 a18 14 0 0 1 36 0 V76 Z" fill="${c1}"/><path d="M50 58 v18" stroke="#ffe27a" stroke-width="3"/>${eye}`,
    shark: `<path d="M10 56 Q40 34 76 44 L92 34 L86 54 L94 66 L74 62 Q40 74 10 56 Z" fill="${c1}"/><path d="M44 42 L56 26 L62 44 Z" fill="${c2}"/><path d="M70 52 l4 5 4-5 4 5" stroke="#fff" stroke-width="3" fill="none"/><circle cx="70" cy="48" r="3" fill="#122"/>`,
    siren: `<circle cx="50" cy="30" r="12" fill="${c3}"/><path d="M38 26 q12-16 24 0 q-4-4-12-4 t-12 4" fill="${c1}"/><path d="M50 42 q-6 18 4 26 q-14 6-6 16 q14-4 20-16 q-10-8-8-26 Z" fill="${c2}"/>${eye}`,
    maw: `<ellipse cx="50" cy="56" rx="34" ry="24" fill="${c2}"/><ellipse cx="50" cy="58" rx="24" ry="14" fill="#1a0b24"/><path d="M30 50 l5 8 5-8 5 8 5-8 5 8 5-8 5 8" stroke="#fff" stroke-width="3" fill="none"/><circle cx="34" cy="34" r="4" fill="${c3}"/><circle cx="66" cy="34" r="4" fill="${c3}"/>`,
    god: `<path d="M50 8 L62 34 L88 26 L70 46 L88 62 L64 62 L70 88 L50 70 L30 88 L36 62 L12 62 L30 46 L12 26 L38 34 Z" fill="${c2}"/><circle cx="50" cy="50" r="18" fill="${c1}"/><circle cx="50" cy="50" r="7" fill="#eaf6ff"/><circle cx="50" cy="50" r="3" fill="#122"/>`,
  };
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">${bodies[shape] || bodies.crab}</svg>`;
}

export function cardHTML(card, combat, opts = {}) {
  const def = cardDef(card.id, card.up);
  const cost = combat ? effectiveCost(combat, def) : def.cost;
  const afford = !combat || cost <= combat.energy;
  const rar = def.rarity;
  const typeIcon = def.type === 'attack' ? '⚔' : def.type === 'power' ? '✦' : '🛡';
  const tideTag = def.tide ? '<span class="tide-tag">TIDE</span>' : '';
  const costCls = combat && cost < def.cost ? 'cost discounted' : 'cost';
  return `<div class="card rar-${rar} ${opts.selected ? 'selected' : ''} ${afford ? '' : 'unafford'} ${def.curse ? 'curse' : ''}" data-hand="${opts.handIdx ?? ''}" data-cardid="${def.id}" role="button" tabindex="0" aria-label="${esc(def.name)}, cost ${cost}. ${esc(def.text)}">
    <div class="${costCls}">${def.curse ? '—' : cost}</div>
    <div class="card-name">${esc(def.name)}</div>
    <div class="card-art">${cardArt(def)}</div>
    <div class="card-type">${typeIcon} ${def.type} · ${rar}${tideTag}</div>
    <div class="card-text">${esc(def.text)}</div>
  </div>`;
}

function cardArt(def) {
  const hue = def.tide ? 200 : def.type === 'attack' ? 12 : def.type === 'power' ? 275 : 130;
  const glyph = def.curse ? '☠' : def.type === 'attack' ? '⚔' : def.type === 'power' ? '✦' : '◈';
  return `<svg viewBox="0 0 100 60" width="100%" height="52"><defs><linearGradient id="g${def.id}${def.upgraded?'u':''}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${hue} 65% 45%)"/><stop offset="1" stop-color="hsl(${(hue+30)%360} 70% 22%)"/></linearGradient></defs><rect width="100" height="60" fill="url(#g${def.id}${def.upgraded?'u':''})"/><path d="M0 44 Q16 34 32 44 T64 44 T100 42 V60 H0 Z" fill="rgba(255,255,255,.18)"/><path d="M0 50 Q20 42 40 50 T80 50 T100 48 V60 H0 Z" fill="rgba(0,0,0,.25)"/><text x="50" y="36" font-size="26" text-anchor="middle" fill="#fff" opacity=".92">${glyph}</text></svg>`;
}

export function floodGaugeHTML(combat) {
  const f = Math.min(combat.flood, 12);
  const zone = floodZone(combat.flood);
  let cells = '';
  for (let i = 0; i < 12; i++) {
    const on = i < f;
    const zc = i >= 9 ? '#7b4fd4' : i >= 6 ? '#2b7fd4' : i >= 3 ? '#3fa7c4' : '#5a6b7a';
    cells += `<span class="flood-cell ${on ? 'on' : ''}" style="${on ? 'background:' + zc : ''}"></span>`;
  }
  return `<div class="flood-gauge" title="Every card played raises Flood by 1">
    <div class="flood-label">🌊 FLOOD <b>${combat.flood}</b> · <span style="color:${zone.color}">${zone.name}</span></div>
    <div class="flood-cells">${cells}</div>
    <div class="flood-note">${zone.name === 'Dry' ? 'Rising at 3: Tide cards cost −1' : zone.name === 'Rising' ? 'Tide cards cost −1 · Flooded at 6' : zone.name === 'Flooded' ? 'Enemies gain no Block · drowning foes take 3/turn' : 'ALL enemies drown 3/turn · your Block halved'}</div>
  </div>`;
}

export function enemyHTML(e, selected) {
  if (e.dead) return `<div class="enemy dead"><div class="enemy-art sunk">${creatureSVG(e.shape, e.hue, 110)}</div><div class="enemy-name">${esc(e.name)} — sunk</div></div>`;
  const pct = Math.max(0, Math.round(e.hp / e.maxHp * 100));
  const statuses = [
    e.block > 0 ? `<span class="st block">🛡${e.block}</span>` : '',
    e.strength > 0 ? `<span class="st str">STR ${e.strength}</span>` : '',
    e.weak > 0 ? `<span class="st weak">Weak ${e.weak}</span>` : '',
    e.vulnerable > 0 ? `<span class="st vuln">Vuln ${e.vulnerable}</span>` : '',
    e.poison > 0 ? `<span class="st poison">☠${e.poison}</span>` : '',
    e.drowns ? `<span class="st drowns">drowns</span>` : '',
    e.floodBorn ? `<span class="st floodborn">flood-born</span>` : '',
  ].join('');
  return `<div class="enemy ${selected ? 'targeted' : ''} ${e.boss ? 'boss' : ''} ${e.elite ? 'elite' : ''}" data-enemy="${e.idx}" role="button" tabindex="0" aria-label="${esc(e.name)}, ${e.hp} of ${e.maxHp} HP, intent ${intentText(e)}">
    <div class="intent">${intentText(e)}</div>
    <div class="enemy-art">${creatureSVG(e.shape, e.hue, e.boss ? 150 : 110)}</div>
    <div class="enemy-name">${e.elite ? '★ ' : ''}${esc(e.name)}</div>
    <div class="hpbar"><div class="hpfill" style="width:${pct}%"></div><span>${e.hp}/${e.maxHp}</span></div>
    <div class="statuses">${statuses}</div>
  </div>`;
}

export function mapHTML(run) {
  const act = ACTS[run.act - 1];
  let rows = '';
  const byRow = {};
  for (const n of run.map.nodes) (byRow[n.row] = byRow[n.row] || []).push(n);
  const rowNums = Object.keys(byRow).map(Number).sort((a, b) => b - a);
  for (const r of rowNums) {
    const nodes = byRow[r].sort((a, b) => a.col - b.col);
    rows += `<div class="map-row">` + nodes.map(n => {
      const icon = { combat: '⚔', elite: '★', rest: '🔥', shop: '🪙', event: '?', boss: '👑', start: '⚓' }[n.type];
      const cls = n.id === run.map.currentId ? 'current' : n.visited ? 'visited' : n.reachable ? 'reachable' : 'locked';
      return `<button class="map-node ${cls} type-${n.type}" data-node="${n.id}" ${n.reachable ? '' : 'disabled'} title="${n.type}">${icon}<small>${n.type}</small></button>`;
    }).join('') + `</div>`;
  }
  return `<div class="map-wrap"><h2>${act.name}</h2><p class="act-desc">${act.desc} · Flood standing in the next room: <b>${run.carryFlood}</b> (half of what you left behind)</p><div class="map">${rows}</div><p class="hint">Choose a glowing room. ⚔ fight · ★ elite (relic) · 🔥 rest · 🪙 shop · ? event · 👑 boss</p></div>`;
}

export function topBarHTML(run, combat) {
  const relics = run.relics.length ? run.relics.map(id => `<span class="relic" title="${id}">◆</span>`).join('') : '<span class="relic-none">no relics yet</span>';
  return `<div class="topbar">
    <div class="brand">🌊 TIDEBOUND</div>
    <div class="stat hp">❤ ${run.hp}/${run.maxHp}</div>
    <div class="stat gold">🪙 ${run.gold}</div>
    <div class="stat">Act ${run.act} · Floor ${run.floor}</div>
    <div class="stat relics">${relics}</div>
    <div class="stat deckcount">🂠 Deck ${run.deck.length}</div>
    ${combat ? `<div class="stat">Draw ${combat.drawPile.length} · Discard ${combat.discard.length}</div>` : ''}
    <button id="btn-deck" class="mini">View Deck</button>
    <button id="btn-help" class="mini">How to Play</button>
  </div>`;
}
