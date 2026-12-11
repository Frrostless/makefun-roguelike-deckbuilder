// Combat engine: pure state transitions. The Flood is the clock, the weapon
// and the threat at once. Every card played raises Flood by 1 (+ card flood).
import { cardDef, floodZone } from './data.js';

export function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function newCombat(run, enemyDefs, rng) {
  const c = {
    flood: run.carryFlood || 0,
    energy: 3, maxEnergy: 3, turn: 0,
    drawPile: shuffle(run.deck.map((d, i) => ({ uid: i, id: d.id, up: d.up })), rng),
    hand: [], discard: [], exhaustPile: [],
    block: 0, strength: 0, weak: 0, vulnerable: 0,
    plating: 0, moon: 0, stormheart: 0,
    log: [], over: false, won: false,
    enemies: enemyDefs.map((e, i) => ({
      idx: i, defId: e.id, name: e.name, hp: e.hpMax, maxHp: e.hpMax, block: 0,
      strength: 0, weak: 0, vulnerable: 0, poison: 0, moveIdx: 0, dead: false,
      drowns: !!e.drowns, floodBorn: !!e.floodBorn, elite: !!e.elite, boss: !!e.boss,
      hue: e.hue, shape: e.shape, moves: e.moves,
    })),
  };
  if (run.relics.includes('lantern')) { c.maxEnergy = 4; }
  if (run.relics.includes('boots')) c.block = 4;
  if (run.relics.includes('conch')) for (const e of c.enemies) if (e.elite || e.boss) e.vulnerable = 2;
  return c;
}

export function intentOf(e) { return e.moves[e.moveIdx % e.moves.length]; }
export function intentText(e) {
  const m = intentOf(e);
  if (m.t === 'attack') return '⚔ ' + (m.n + e.strength) + (m.hits > 1 ? '×' + m.hits : '');
  if (m.t === 'block') return '🛡 ' + m.n;
  if (m.t === 'buff') return '▲ STR+' + m.str;
  if (m.t === 'debuff') return '▼ Debuff';
  if (m.t === 'curse') return '☠ Curse';
  return '?';
}

function drawCards(c, run, n) {
  for (let i = 0; i < n; i++) {
    if (c.drawPile.length === 0) {
      if (c.discard.length === 0) break;
      c.drawPile = shuffle(c.discard, run.rng); c.discard = [];
    }
    const card = c.drawPile.pop();
    c.hand.push(card);
    if (card.id === 'waterlogged') { c.flood += 1; c.log.push('Waterlogged: Flood +1'); }
  }
}

function dealDamage(c, run, e, raw, isTide) {
  if (e.dead) return;
  let dmg = raw + c.strength;
  if (isTide && run.relics.includes('pearl')) dmg += 1;
  if (c.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (e.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked; dmg -= blocked;
  e.hp -= dmg;
  if (e.hp <= 0) { e.hp = 0; e.dead = true; c.log.push(e.name + ' sinks!'); }
}

function raiseFlood(c, run, n) {
  if (n <= 0) return;
  c.flood += n;
  if (c.stormheart > 0) for (const e of c.enemies) if (!e.dead) dealDamage(c, run, e, c.stormheart, false);
}

export function effectiveCost(c, def) {
  let cost = def.cost;
  if (def.tide && c.flood >= 3) cost = Math.max(0, cost - 1);
  return cost;
}

export function startPlayerTurn(c, run) {
  c.turn += 1;
  c.block = 0;
  if (c.plating > 0) c.block += c.plating;
  c.energy = c.maxEnergy;
  // Drowning damage at turn start
  const zone = floodZone(c.flood).name;
  if (zone === 'Flooded' || zone === 'Drowned') {
    for (const e of c.enemies) {
      if (e.dead) continue;
      if (zone === 'Drowned' || e.drowns) { e.hp -= 3; c.log.push(e.name + ' drowns for 3'); if (e.hp <= 0) { e.hp = 0; e.dead = true; } }
    }
  }
  if (c.moon > 0) raiseFlood(c, run, 1);
  let drawN = 5 + (c.moon > 0 ? c.moon : 0);
  if (c.turn === 1 && run.relics.includes('compass')) drawN += 1;
  drawCards(c, run, drawN);
  checkEnd(c, run);
}

export function playCard(c, run, handIdx, targetIdx) {
  const card = c.hand[handIdx];
  if (!card || c.over) return false;
  const def = cardDef(card.id, card.up);
  if (def.curse) return false;
  const cost = effectiveCost(c, def);
  if (cost > c.energy) return false;
  const needsTarget = (def.dmg !== undefined || def.weak || def.vulnerable || def.poison) && !def.aoe;
  let target = null;
  if (needsTarget) {
    target = c.enemies[targetIdx];
    if (!target || target.dead) target = c.enemies.find(e => !e.dead);
    if (!target) return false;
  }
  c.energy -= cost;
  c.hand.splice(handIdx, 1);
  // THE TIDE: every card played raises the Flood.
  raiseFlood(c, run, 1 + (def.flood || 0));
  if (def.floodTo !== undefined) c.flood = Math.max(c.flood, def.floodTo);
  if (def.drain) c.flood = Math.max(0, c.flood - def.drain);
  if (def.drainAllBlock) { const drained = c.flood; c.flood = 0; c.block += drained * def.drainAllBlock; }
  const targets = def.aoe ? c.enemies.filter(e => !e.dead) : (target ? [target] : []);
  if (def.dmg !== undefined) {
    let hits = def.hits || 1;
    if (def.floodHits) hits = Math.max(1, Math.floor(c.flood / 3));
    const per = def.dmg + (def.floodDmg ? def.floodDmg * c.flood : 0);
    for (const t of targets) for (let h = 0; h < hits; h++) dealDamage(c, run, t, per, def.tide);
  }
  for (const t of targets) {
    if (def.weak) t.weak += def.weak;
    if (def.vulnerable) t.vulnerable += def.vulnerable;
    if (def.poison) t.poison += def.poison;
  }
  if (def.block) c.block += def.block + (def.floodBlock ? def.floodBlock * c.flood : 0);
  if (def.strength) c.strength += def.strength;
  if (def.plating) c.plating += def.plating;
  if (def.moon) c.moon += def.moon;
  if (def.stormheart) c.stormheart += def.stormheart;
  if (def.energy) c.energy += def.energy;
  if (def.heal) run.hp = Math.min(run.maxHp, run.hp + def.heal);
  if (def.draw) drawCards(c, run, def.draw);
  if (def.drawIfFlooded && c.flood >= 6) drawCards(c, run, def.drawIfFlooded);
  if (def.type === 'power' || def.exhaust) c.exhaustPile.push(card); else c.discard.push(card);
  c.log.push('Played ' + def.name + ' · Flood ' + c.flood + ' (' + floodZone(c.flood).name + ')');
  checkEnd(c, run);
  return true;
}

export function endPlayerTurn(c, run) {
  if (c.over) return;
  // end-of-turn curse damage
  for (const card of c.hand) if (card.id === 'barnaclecurse') { run.hp -= 2; c.log.push('Barnacles bite for 2'); }
  c.discard.push(...c.hand); c.hand = [];
  if (run.hp <= 0) { run.hp = 0; c.over = true; c.won = false; return; }
  // enemy turns
  for (const e of c.enemies) {
    if (e.dead) continue;
    if (e.poison > 0) { e.hp -= e.poison; e.poison -= 1; if (e.hp <= 0) { e.hp = 0; e.dead = true; c.log.push(e.name + ' succumbs to venom'); continue; } }
    e.block = 0;
    const m = intentOf(e);
    e.moveIdx += 1;
    if (m.t === 'attack') {
      const hits = m.hits || 1;
      for (let h = 0; h < hits; h++) {
        let dmg = m.n + e.strength;
        if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
        if (c.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
        let blk = c.block;
        if (c.flood >= 9 && !run.relics.includes('boots')) blk = Math.floor(blk / 2);
        const blocked = Math.min(blk, dmg);
        c.block -= blocked; dmg -= blocked;
        run.hp -= dmg;
        c.log.push(e.name + ' hits for ' + dmg + (blocked ? ' (' + blocked + ' blocked)' : ''));
      }
    } else if (m.t === 'block') {
      if (c.flood >= 6) c.log.push(e.name + ' tries to brace, but the Flood washes it away');
      else { e.block += m.n; c.log.push(e.name + ' braces for ' + m.n); }
    } else if (m.t === 'buff') { e.strength += m.str; c.log.push(e.name + ' grows stronger'); }
    else if (m.t === 'debuff') { if (m.weak) c.weak += m.weak; if (m.vuln) c.vulnerable += m.vuln; c.log.push(e.name + ' curses your aim'); }
    else if (m.t === 'curse') { c.discard.push({ uid: 1000 + Math.floor(run.rng() * 1e6), id: run.rng() < 0.5 ? 'waterlogged' : 'barnaclecurse', up: false }); c.log.push(e.name + ' loads your deck with filth'); }
    if (e.floodBorn && c.flood >= 6) { e.strength += 1; c.log.push(e.name + ' feeds on the Flood (+1 STR)'); }
    if (e.weak > 0) e.weak -= 1;
    if (e.vulnerable > 0) e.vulnerable -= 1;
    if (run.hp <= 0) { run.hp = 0; c.over = true; c.won = false; return; }
  }
  if (c.weak > 0) c.weak -= 1;
  if (c.vulnerable > 0) c.vulnerable -= 1;
  startPlayerTurn(c, run);
}

export function checkEnd(c, run) {
  if (c.enemies.every(e => e.dead)) { c.over = true; c.won = true; }
  if (run.hp <= 0) { c.over = true; c.won = false; }
}
