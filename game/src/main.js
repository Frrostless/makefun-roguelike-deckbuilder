// TIDEBOUND — a roguelike deckbuilder where the deck is the tide.
// Flow: title -> map -> combat -> reward -> map ... -> boss -> victory.
// ?shot=combat|map|reward|boss&seed=N stages a real mid-run scene for screenshots.
import { CARDS, ENEMIES, ENEMY_BY_ID, RELICS, ACTS, cardDef, starterDeck, rewardPool } from './data.js';
import { makeRng, shuffle, newCombat, startPlayerTurn, playCard, endPlayerTurn, effectiveCost } from './engine.js';
import { cardHTML, enemyHTML, floodGaugeHTML, mapHTML, topBarHTML, esc, creatureSVG } from './render.js';

const params = new URLSearchParams(location.search);
const seedParam = parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const shot = params.get('shot');

const app = document.getElementById('app');
let run = null, combat = null, screen = 'title', selectedHand = -1, pendingReward = null, shopStock = null, message = '';

function beep(freq, dur = 0.08, type = 'sine') {
  try {
    const ctx = beep.ctx || (beep.ctx = new (window.AudioContext || window.webkitAudioContext)());
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq; g.gain.value = 0.05;
    o.connect(g); g.connect(ctx.destination); o.start(); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur); o.stop(ctx.currentTime + dur);
  } catch { /* sound is optional */ }
}

function newRun() {
  const rng = makeRng(seed);
  run = { rng, hp: 84, maxHp: 84, gold: 99, deck: starterDeck(), relics: [], act: 1, floor: 0, carryFlood: 0, map: null, kills: 0, cardsPlayed: 0 };
  run.map = genMap(1);
  screen = 'map'; combat = null; message = 'The tide is rising. Choose your first room.';
}

function genMap(act) {
  const rng = run.rng;
  const nodes = []; let id = 0;
  const rows = 7;
  const start = { id: id++, row: 0, col: 1, type: 'start', visited: true, reachable: false, next: [] };
  nodes.push(start);
  let prev = [start];
  for (let r = 1; r < rows; r++) {
    const count = r === rows - 1 ? 1 : 2 + Math.floor(rng() * 2);
    const rowNodes = [];
    for (let c = 0; c < count; c++) {
      let type;
      if (r === rows - 1) type = 'boss';
      else if (r === 3) type = rng() < 0.5 ? 'rest' : 'shop';
      else if (r === 5) type = rng() < 0.45 ? 'elite' : 'combat';
      else { const x = rng(); type = x < 0.55 ? 'combat' : x < 0.7 ? 'event' : x < 0.85 ? 'elite' : 'shop'; }
      const n = { id: id++, row: r, col: c, type, visited: false, reachable: false, next: [] };
      nodes.push(n); rowNodes.push(n);
    }
    for (const p of prev) {
      const targets = rowNodes.filter(n => Math.abs(n.col - p.col) <= 1);
      const chosen = targets.length ? targets : rowNodes;
      for (const t of chosen) if (rng() < 0.75 || chosen.length === 1) p.next.push(t.id);
      if (!p.next.length) p.next.push(chosen[0].id);
    }
    prev = rowNodes;
  }
  for (const nid of start.next) nodes.find(n => n.id === nid).reachable = true;
  return { nodes, currentId: start.id };
}

function pickEnemies(node) {
  const rng = run.rng, act = run.act;
  const pool = ENEMIES.filter(e => e.act === act && !e.elite && !e.boss);
  const elites = ENEMIES.filter(e => e.act === act && e.elite);
  const mk = (def) => ({ ...def, hpMax: def.hp[0] + Math.floor(rng() * (def.hp[1] - def.hp[0] + 1)) });
  if (node.type === 'boss') return [mk(ENEMIES.find(e => e.boss))];
  if (node.type === 'elite') return [mk(elites[Math.floor(rng() * elites.length)])];
  const n = run.floor < 2 ? 1 : (rng() < 0.45 ? 2 : 1);
  const out = [];
  for (let i = 0; i < n; i++) out.push(mk(pool[Math.floor(rng() * pool.length)]));
  return out;
}

function enterNode(node) {
  run.map.currentId = node.id; node.visited = true; run.floor += 1;
  for (const n of run.map.nodes) n.reachable = node.next.includes(n.id);
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
    combat = newCombat(run, pickEnemies(node), run.rng);
    combat.nodeType = node.type;
    startPlayerTurn(combat, run);
    screen = 'combat'; selectedHand = -1;
    message = node.type === 'boss' ? 'THE DROWNED GOD rises. Flood is its element — and yours.' : 'Flood standing in this room: ' + combat.flood + '. Every card you play raises it.';
    beep(220, 0.15, 'triangle');
  } else if (node.type === 'rest') { screen = 'rest'; }
  else if (node.type === 'shop') { genShop(); screen = 'shop'; }
  else if (node.type === 'event') { screen = 'event'; }
  else { screen = 'map'; }
  render();
}

function combatWon() {
  run.kills += combat.enemies.length;
  const wasBoss = combat.nodeType === 'boss';
  const wasElite = combat.nodeType === 'elite';
  run.carryFlood = run.relics.includes('anchor2') ? combat.flood : Math.floor(combat.flood / 2);
  let gold = 12 + Math.floor(run.rng() * 14) + (wasElite ? 25 : 0) + (wasBoss ? 60 : 0);
  if (run.relics.includes('net2')) gold = Math.floor(gold * 1.25);
  run.gold += gold;
  if (run.relics.includes('flask')) run.hp = Math.min(run.maxHp, run.hp + 3);
  if (wasBoss) {
    if (run.act >= 3) { screen = 'victory'; combat = null; render(); return; }
    run.act += 1; run.map = genMap(run.act); run.carryFlood = 0; run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.35));
    message = ACTS[run.act - 1].name + ' — you surface, gasping, into deeper water. (+20 HP)';
    combat = null; screen = 'map'; render(); return;
  }
  const pool = rewardPool(run.act);
  const picks = shuffle(pool, run.rng).slice(0, 3);
  pendingReward = { cards: picks, gold, relic: wasElite ? pickRelic() : null };
  screen = 'reward'; combat = null; beep(660, 0.12); setTimeout(() => beep(880, 0.12), 90);
  render();
}
function pickRelic() {
  const left = RELICS.filter(r => !run.relics.includes(r.id));
  return left.length ? left[Math.floor(run.rng() * left.length)] : null;
}
function genShop() {
  const pool = shuffle(rewardPool(run.act), run.rng);
  shopStock = {
    cards: pool.slice(0, 4).map(id => ({ id, price: 45 + Math.floor(run.rng() * 40) })),
    relic: pickRelic(), relicPrice: 140, removePrice: 75, healPrice: 50,
  };
}

// ---------- rendering ----------
function render() {
  if (screen === 'title') return renderTitle();
  if (screen === 'victory' || screen === 'defeat') return renderEnd();
  let html = topBarHTML(run, combat);
  html += `<div class="message" role="status">${esc(message)}</div>`;
  if (screen === 'map') html += mapHTML(run);
  else if (screen === 'combat') html += combatHTML();
  else if (screen === 'reward') html += rewardHTML();
  else if (screen === 'rest') html += restHTML();
  else if (screen === 'shop') html += shopHTML();
  else if (screen === 'event') html += eventHTML();
  app.innerHTML = html;
  bind();
  if (shot) window.__shotReady = true;
}

function renderTitle() {
  app.innerHTML = `<div class="title-screen">
    <div class="title-waves">${creatureSVG('god', 265, 130)}</div>
    <h1>TIDEBOUND</h1>
    <p class="tagline">A roguelike deckbuilder where <b>the deck is the tide</b>.</p>
    <div class="rule-box">
      <b>The one rule:</b> every card you play raises the <span class="flood-word">Flood</span> by 1.
      At <b>Rising (3+)</b> Tide cards cost less. At <b>Flooded (6+)</b> enemies cannot brace and drowning foes take 3 a turn.
      At <b>Drowned (9+)</b> everything drowns — and your own Block halves.
      Half the Flood you leave in a room is already standing in the next. Play fast, and you flood your own future.
    </div>
    <div class="inventory-line">48 cards · 15 creatures · 3 acts · 8 relics · elites, shops, rest sites &amp; the Drowned God</div>
    <button id="btn-start" class="big">⚓ Set Sail (Enter)</button>
    <p class="hint">Mouse or keyboard: click a card, then click a target. Keys 1–9 play cards, E ends turn, D views deck.</p>
  </div>`;
  document.getElementById('btn-start').onclick = () => { newRun(); render(); };
  if (shot) window.__shotReady = true;
}

function combatHTML() {
  const c = combat;
  const enemies = c.enemies.map((e, i) => enemyHTML(e, selectedHand >= 0 && needsTarget(selectedHand))).join('');
  const hand = c.hand.map((card, i) => cardHTML(card, c, { handIdx: i, selected: i === selectedHand })).join('');
  const pStatus = [
    c.block > 0 ? `<span class="st block">🛡 ${c.block}</span>` : '',
    c.strength > 0 ? `<span class="st str">STR ${c.strength}</span>` : '',
    c.weak > 0 ? `<span class="st weak">Weak ${c.weak}</span>` : '',
    c.vulnerable > 0 ? `<span class="st vuln">Vuln ${c.vulnerable}</span>` : '',
    c.plating > 0 ? `<span class="st block">Plating ${c.plating}</span>` : '',
  ].join('');
  const log = c.log.slice(-4).map(l => `<div>${esc(l)}</div>`).join('');
  const waterH = Math.min(46, c.flood * 4);
  return `<div class="combat">
    <div class="waterline" style="height:${waterH}px"></div>
    <div class="enemies">${enemies}</div>
    <div class="midrow">
      <div class="player-box">
        <div class="player-art">${creatureSVG('captain', 200, 84)}</div>
        <div class="player-name">You, the Tidebound</div>
        <div class="hpbar"><div class="hpfill" style="width:${Math.round(run.hp / run.maxHp * 100)}%"></div><span>❤ ${run.hp}/${run.maxHp}</span></div>
        <div class="statuses">${pStatus}</div>
      </div>
      ${floodGaugeHTML(c)}
      <div class="energy-box"><div class="energy-orb">${c.energy}<small>/${c.maxEnergy}</small></div><div>Energy</div>
      <button id="btn-end" class="endturn">End Turn (E)</button></div>
      <div class="combat-log">${log}</div>
    </div>
    <div class="hand">${hand || '<div class="empty-hand">No cards in hand — end your turn.</div>'}</div>
    <div class="piles"><span>🂠 Draw pile: ${c.drawPile.length}</span><span>🗑 Discard: ${c.discard.length}</span><span>Turn ${c.turn}</span><span>${selectedHand >= 0 ? 'Now click a target enemy (or press Esc to cancel)' : 'Click a card to play it'}</span></div>
  </div>`;
}
function needsTarget(handIdx) {
  const card = combat.hand[handIdx]; if (!card) return false;
  const def = cardDef(card.id, card.up);
  return (def.dmg !== undefined || def.weak || def.vulnerable || def.poison) && !def.aoe;
}

function rewardHTML() {
  const r = pendingReward;
  const cards = r.cards.map((id, i) => cardHTML({ id, up: false }, null, {}) .replace('data-hand=""', `data-reward="${i}"`)).join('');
  const relic = r.relic ? `<div class="relic-pick">Elite spoils: <b>${r.relic.icon} ${esc(r.relic.name)}</b> — ${esc(r.relic.text)} <button id="btn-relic" class="mini">Take Relic</button></div>` : '';
  return `<div class="panel"><h2>Victory — the room drains</h2><p>🪙 +${r.gold} gold · Flood carried to the next room: <b>${run.carryFlood}</b></p>${relic}
  <p>Choose a card to add to your deck:</p><div class="reward-cards">${cards}</div>
  <button id="btn-skip" class="mini">Skip card</button></div>`;
}
function restHTML() {
  const upgradable = run.deck.map((d, i) => ({ ...d, i })).filter(d => !d.up && cardDef(d.id, false).up);
  const list = upgradable.slice(0, 6).map(d => `<button class="mini upgrade-btn" data-up="${d.i}">Upgrade ${esc(cardDef(d.id, false).name)} → ${esc(cardDef(d.id, true).name)}</button>`).join(' ');
  return `<div class="panel"><h2>🔥 Rest Site — a dry rooftop</h2><p>Rest (heal 30% = ${Math.floor(run.maxHp * 0.3)} HP) or upgrade a card. One choice, then sail on.</p>
  <button id="btn-rest" class="big">Rest &amp; Heal</button><div class="upgrade-list">${list || 'No upgradable cards.'}</div></div>`;
}
function shopHTML() {
  const s = shopStock;
  const cards = s.cards.map((c, i) => `<div class="shop-item">${cardHTML({ id: c.id, up: false }, null, {})}<button class="mini buy-card" data-i="${i}" ${run.gold < c.price ? 'disabled' : ''}>Buy · 🪙${c.price}</button></div>`).join('');
  const relic = s.relic ? `<div class="shop-item relic-item"><div class="relic-big">${s.relic.icon}</div><b>${esc(s.relic.name)}</b><p>${esc(s.relic.text)}</p><button class="mini" id="btn-buy-relic" ${run.gold < s.relicPrice ? 'disabled' : ''}>Buy · 🪙${s.relicPrice}</button></div>` : '';
  return `<div class="panel"><h2>🪙 The Floating Market</h2><p>Your gold: 🪙 ${run.gold}</p><div class="shop-row">${cards}${relic}</div>
  <div class="shop-actions"><button class="mini" id="btn-remove" ${run.gold < s.removePrice ? 'disabled' : ''}>Remove a card · 🪙${s.removePrice}</button>
  <button class="mini" id="btn-heal" ${run.gold < s.healPrice ? 'disabled' : ''}>Heal 20 HP · 🪙${s.healPrice}</button>
  <button class="big" id="btn-leave-shop">Leave</button></div><div id="shop-msg"></div></div>`;
}
function eventHTML() {
  return `<div class="panel"><h2>? A drowned shrine</h2><p>Bells toll under black water. An offering bowl floats, impossibly dry.</p>
  <button class="big" id="ev-gold">Take the gold (🪙+60, gain Waterlogged)</button>
  <button class="big" id="ev-heal">Pray (heal 15, drain all carried Flood)</button>
  <button class="big" id="ev-card">Read the drowned hymn (gain a random rare card)</button></div>`;
}
function renderEnd() {
  const win = screen === 'victory';
  app.innerHTML = `<div class="title-screen"><h1>${win ? '🌅 THE TIDE RECEDES' : '🌊 CLAIMED BY THE DEEP'}</h1>
  <p class="tagline">${win ? 'The Drowned God sinks. Streets dry. Bells ring above water for the first time in a century.' : 'Your deck settles into the silt. The tide keeps it.'}</p>
  <div class="rule-box">Run summary — Act ${run.act} · Floor ${run.floor} · Creatures sunk ${run.kills} · Cards played ${run.cardsPlayed} · Deck ${run.deck.length} cards · Relics ${run.relics.length}</div>
  <button id="btn-again" class="big">⚓ Sail Again (Enter)</button></div>`;
  document.getElementById('btn-again').onclick = () => { newRun(); render(); };
  if (shot) window.__shotReady = true;
}

function showDeck() {
  const counts = {};
  for (const d of run.deck) { const k = d.id + (d.up ? '+' : ''); counts[k] = (counts[k] || 0) + 1; }
  const items = Object.entries(counts).sort().map(([k, n]) => {
    const up = k.endsWith('+'); const id = up ? k.slice(0, -1) : k;
    const def = cardDef(id, up);
    return `<div class="deck-row"><b>${esc(def.name)}</b> ×${n} <span class="deck-cost">cost ${def.cost}</span> — ${esc(def.text)}</div>`;
  }).join('');
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = `<div class="overlay-box"><h2>Your Deck (${run.deck.length} cards)</h2>${items}<button class="big" id="ov-close">Close (Esc)</button></div>`;
  document.body.appendChild(overlay);
  overlay.querySelector('#ov-close').onclick = () => overlay.remove();
  overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
}
function showHelp() {
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = `<div class="overlay-box"><h2>How to Play TIDEBOUND</h2>
  <p><b>Goal:</b> climb 3 acts of flooded rooms and sink THE DROWNED GOD.</p>
  <p><b>The Tide rule:</b> every card played raises Flood by 1. Zones: Dry 0–2 · Rising 3–5 (Tide cards cost −1) · Flooded 6–8 (enemies gain no Block; drowning foes take 3/turn) · Drowned 9+ (all foes drown 3/turn, your Block halves). Half your ending Flood stands in the next room.</p>
  <p><b>Combat:</b> 3 Energy per turn, draw 5. Click a card, then a target. Enemy intents (⚔ damage, 🛡 block, ▲ buff, ▼ debuff, ☠ curse) show above each foe. Weak = −25% damage dealt. Vulnerable = +50% damage taken. Poison ticks down each turn. Block absorbs damage and resets each turn.</p>
  <p><b>Between fights:</b> pick 1 of 3 reward cards, rest to heal or upgrade, buy at shops, take relics from elites. Keys: 1–9 play, E end turn, D deck, Esc cancel/close.</p>
  <button class="big" id="ov-close">Close (Esc)</button></div>`;
  document.body.appendChild(overlay);
  overlay.querySelector('#ov-close').onclick = () => overlay.remove();
  overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
}

// ---------- interaction ----------
function tryPlay(handIdx, targetIdx) {
  const card = combat.hand[handIdx]; if (!card) return;
  const def = cardDef(card.id, card.up);
  if (def.curse) { message = def.name + ' cannot be played — it just weighs you down.'; render(); return; }
  if (effectiveCost(combat, def) > combat.energy) { message = 'Not enough Energy for ' + def.name + '.'; beep(140, 0.1, 'square'); render(); return; }
  if (needsTarget(handIdx) && targetIdx === undefined) { selectedHand = handIdx; message = 'Choose a target for ' + def.name + '.'; render(); return; }
  if (playCard(combat, run, handIdx, targetIdx ?? 0)) {
    run.cardsPlayed += 1; selectedHand = -1; beep(def.type === 'attack' ? 180 : 320, 0.07, 'triangle');
    message = 'Flood ' + combat.flood + '. ' + (combat.flood >= 9 ? 'DROWNED — everything is drowning, including your defenses.' : combat.flood >= 6 ? 'FLOODED — enemies cannot brace.' : combat.flood >= 3 ? 'RISING — Tide cards are cheaper.' : '');
    if (combat.over) return finishCombat();
  }
  render();
}
function finishCombat() {
  if (combat.won) combatWon();
  else { screen = 'defeat'; combat = null; beep(90, 0.4, 'sawtooth'); render(); }
}

function bind() {
  const bd = document.getElementById('btn-deck'); if (bd) bd.onclick = showDeck;
  const bh = document.getElementById('btn-help'); if (bh) bh.onclick = showHelp;
  document.querySelectorAll('.map-node.reachable').forEach(b => b.onclick = () => enterNode(run.map.nodes.find(n => n.id === Number(b.dataset.node))));
  document.querySelectorAll('.card[data-hand]').forEach(el => {
    if (el.dataset.hand === '') return;
    el.onclick = () => tryPlay(Number(el.dataset.hand));
    el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tryPlay(Number(el.dataset.hand)); } };
  });
  document.querySelectorAll('.enemy[data-enemy]').forEach(el => {
    el.onclick = () => { if (selectedHand >= 0) tryPlay(selectedHand, Number(el.dataset.enemy)); };
  });
  const be = document.getElementById('btn-end');
  if (be) be.onclick = () => { endPlayerTurn(combat, run); selectedHand = -1; beep(120, 0.1); if (combat.over) return finishCombat(); message = 'Enemy turn done. Flood ' + combat.flood + '.'; render(); };
  document.querySelectorAll('[data-reward]').forEach(el => el.onclick = () => {
    const id = pendingReward.cards[Number(el.dataset.reward)];
    run.deck.push({ id, up: false }); message = cardDef(id, false).name + ' added to your deck.'; pendingReward = null; screen = 'map'; render();
  });
  const bs = document.getElementById('btn-skip'); if (bs) bs.onclick = () => { pendingReward = null; screen = 'map'; message = 'You sail on, deck unchanged.'; render(); };
  const br = document.getElementById('btn-relic'); if (br) br.onclick = () => { run.relics.push(pendingReward.relic.id); pendingReward.relic = null; render(); };
  const brest = document.getElementById('btn-rest'); if (brest) brest.onclick = () => { run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.3)); screen = 'map'; message = 'Rested. HP ' + run.hp + '/' + run.maxHp + '.'; render(); };
  document.querySelectorAll('.upgrade-btn').forEach(b => b.onclick = () => { const i = Number(b.dataset.up); run.deck[i].up = true; screen = 'map'; message = cardDef(run.deck[i].id, true).name + ' — upgraded at the fire.'; render(); });
  document.querySelectorAll('.buy-card').forEach(b => b.onclick = () => { const c = shopStock.cards[Number(b.dataset.i)]; if (run.gold < c.price) return; run.gold -= c.price; run.deck.push({ id: c.id, up: false }); shopStock.cards.splice(Number(b.dataset.i), 1); render(); });
  const bbr = document.getElementById('btn-buy-relic'); if (bbr) bbr.onclick = () => { if (run.gold < shopStock.relicPrice) return; run.gold -= shopStock.relicPrice; run.relics.push(shopStock.relic.id); shopStock.relic = null; render(); };
  const brem = document.getElementById('btn-remove'); if (brem) brem.onclick = () => { if (run.gold < shopStock.removePrice || run.deck.length <= 5) return; run.gold -= shopStock.removePrice; const i = run.deck.findIndex(d => d.id === 'strike' || d.id === 'defend'); run.deck.splice(i >= 0 ? i : 0, 1); shopStock.removePrice += 25; render(); };
  const bheal = document.getElementById('btn-heal'); if (bheal) bheal.onclick = () => { if (run.gold < shopStock.healPrice) return; run.gold -= shopStock.healPrice; run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.35)); render(); };
  const bls = document.getElementById('btn-leave-shop'); if (bls) bls.onclick = () => { screen = 'map'; message = 'The market bobs away behind you.'; render(); };
  const eg = document.getElementById('ev-gold'); if (eg) eg.onclick = () => { run.gold += 60; run.deck.push({ id: 'waterlogged', up: false }); screen = 'map'; message = '+60 gold. Your pack feels heavier. (Waterlogged added)'; render(); };
  const eh = document.getElementById('ev-heal'); if (eh) eh.onclick = () => { run.hp = Math.min(run.maxHp, run.hp + 15); run.carryFlood = 0; screen = 'map'; message = 'The bells quiet. Healed 15; the next room is dry.'; render(); };
  const ec = document.getElementById('ev-card'); if (ec) ec.onclick = () => { const rares = CARDS.filter(c => c.rarity === 'rare'); const pick = rares[Math.floor(run.rng() * rares.length)]; run.deck.push({ id: pick.id, up: false }); screen = 'map'; message = 'The hymn teaches you ' + pick.name + '.'; render(); };
}

document.addEventListener('keydown', (e) => {
  const overlay = document.querySelector('.overlay');
  if (e.key === 'Escape') { if (overlay) overlay.remove(); else if (selectedHand >= 0) { selectedHand = -1; render(); } return; }
  if (overlay) return;
  if (e.key === 'Enter' && (screen === 'title' || screen === 'victory' || screen === 'defeat')) { newRun(); render(); return; }
  if (!run) return;
  if (e.key === 'd' || e.key === 'D') { showDeck(); return; }
  if (screen === 'combat' && combat) {
    if (e.key === 'e' || e.key === 'E') { document.getElementById('btn-end')?.click(); return; }
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= 9 && combat.hand[n - 1]) tryPlay(n - 1);
  }
});

// ---------- screenshot staging: real rules, scripted hands ----------
function stageShot(name) {
  newRun();
  // Build a believable mid-run state through the real rules.
  run.deck.push({ id: 'tsunami', up: false }, { id: 'tidewall', up: true }, { id: 'wave', up: false }, { id: 'surge', up: false }, { id: 'venom', up: false }, { id: 'secondwind', up: false });
  run.relics = ['pearl', 'lantern']; run.gold = 187; run.hp = 58; run.floor = 4;
  if (name === 'map') { run.carryFlood = 3; message = 'Act I — choose your next room. Flood carried from the last fight: 3.'; screen = 'map'; render(); return; }
  if (name === 'reward') {
    run.carryFlood = 4;
    pendingReward = { cards: ['deluge', 'ghostship', 'maelstrom'], gold: 34, relic: RELICS[0] };
    screen = 'reward'; message = 'The Barnacle Brute sinks. Choose your spoils.'; render(); return;
  }
  // combat / boss: real combat, scripted plays so Flood is visibly high
  const defs = name === 'boss'
    ? [{ ...ENEMY_BY_ID.tidegod, hpMax: 115 }]
    : [{ ...ENEMY_BY_ID.barnacle, hpMax: 34 }, { ...ENEMY_BY_ID.eel2, hpMax: 23 }];
  if (name === 'boss') { run.act = 3; run.floor = 19; run.hp = 64; run.deck.push({ id: 'deluge', up: true }, { id: 'moon', up: false }); }
  run.carryFlood = name === 'boss' ? 5 : 4;
  combat = newCombat(run, defs, run.rng);
  combat.nodeType = name === 'boss' ? 'boss' : 'elite';
  startPlayerTurn(combat, run);
  // Play up to 3 real cards to raise the Flood on camera.
  let played = 0;
  for (let guard = 0; guard < 12 && played < 3; guard++) {
    const idx = combat.hand.findIndex(cd => { const d = cardDef(cd.id, cd.up); return !d.curse && effectiveCost(combat, d) <= combat.energy && d.type !== 'power'; });
    if (idx < 0) break;
    if (playCard(combat, run, idx, 0)) played++;
  }
  // Refill the hand from the real draw pile so the frame shows a full hand.
  while (combat.hand.length < 5 && combat.drawPile.length > 0) combat.hand.push(combat.drawPile.pop());
  combat.enemies[0].hp = Math.max(6, combat.enemies[0].hp - 9);
  if (combat.enemies[1]) combat.enemies[1].vulnerable = 2;
  selectedHand = combat.hand.findIndex(cd => { const d = cardDef(cd.id, cd.up); return !d.curse && d.dmg !== undefined && !d.aoe; });
  screen = 'combat';
  message = name === 'boss' ? 'THE DROWNED GOD — Flood ' + combat.flood + '. Drown it before it drowns you.' : 'Flood ' + combat.flood + ' and rising — every card you play raises the water.';
  render();
}

if (shot) stageShot(shot); else render();
