// TIDEBOUND content tables. Governing rule: THE DECK IS THE TIDE.
// Every card you play raises the Flood by 1. The Flood never falls on its own in
// combat: it only falls when a card drains it. Flood zones rewrite the fight:
//   Dry 0-2      normal rules
//   Rising 3-5   Tide cards cost 1 less (min 0)
//   Flooded 6-8  enemies gain no Block; drowning enemies take 3 at turn start
//   Drowned 9+   ALL enemies take 3 at turn start; your Block is halved
// Flood carries between rooms: half of the Flood you end a fight with (rounded
// down) is already standing in the next room. Playing fast floods the future.

export const FLOOD_ZONES = [
  { min: 0, name: 'Dry', color: '#8a7a5a' },
  { min: 3, name: 'Rising', color: '#3fa7c4' },
  { min: 6, name: 'Flooded', color: '#2b7fd4' },
  { min: 9, name: 'Drowned', color: '#7b4fd4' },
];
export function floodZone(f) {
  let z = FLOOD_ZONES[0];
  for (const zz of FLOOD_ZONES) if (f >= zz.min) z = zz;
  return z;
}

// Card fields: id, name, cost, type (attack|skill|power), rarity, tide (bool),
// text, upText, and effect fields read by engine.js:
//   dmg, hits, block, draw, energy, flood (extra flood delta), drain,
//   vulnerable, weak, strength, poison, heal, exhaust, aoe, floodDmg (dmg per flood), drawIfFlooded
export const CARDS = [
  // ---- Starter / common attacks
  { id:'strike', name:'Harpoon Strike', cost:1, type:'attack', rarity:'starter', tide:false, dmg:6, text:'Deal 6 damage.', upText:'Deal 9 damage.', up:{dmg:9} },
  { id:'defend', name:'Hull Plating', cost:1, type:'skill', rarity:'starter', tide:false, block:5, text:'Gain 5 Block.', upText:'Gain 8 Block.', up:{block:8} },
  { id:'splash', name:'Splash', cost:0, type:'attack', rarity:'common', tide:true, dmg:3, flood:1, text:'Deal 3 damage. Flood +1 extra.', upText:'Deal 5 damage. Flood +1 extra.', up:{dmg:5} },
  { id:'wave', name:'Breaker Wave', cost:1, type:'attack', rarity:'common', tide:true, dmg:4, floodDmg:1, text:'Deal 4 damage, +1 per Flood.', upText:'Deal 6 damage, +1 per Flood.', up:{dmg:6} },
  { id:'twin', name:'Twin Harpoons', cost:1, type:'attack', rarity:'common', tide:false, dmg:4, hits:2, text:'Deal 4 damage twice.', upText:'Deal 5 damage twice.', up:{dmg:5} },
  { id:'anchor', name:'Drop Anchor', cost:2, type:'attack', rarity:'common', tide:false, dmg:12, weak:1, text:'Deal 12 damage. Apply 1 Weak.', upText:'Deal 16 damage. Apply 1 Weak.', up:{dmg:16} },
  { id:'gust', name:'Salt Gust', cost:1, type:'attack', rarity:'common', tide:false, dmg:5, vulnerable:1, text:'Deal 5 damage. Apply 1 Vulnerable.', upText:'Deal 7 damage. Apply 2 Vulnerable.', up:{dmg:7, vulnerable:2} },
  { id:'undertow', name:'Undertow', cost:1, type:'attack', rarity:'common', tide:true, dmg:2, floodDmg:1, drawIfFlooded:1, text:'Deal 2 damage, +1 per Flood. If Flooded (6+), draw 1.', upText:'Deal 4 damage, +1 per Flood. If Flooded, draw 1.', up:{dmg:4} },
  { id:'jet', name:'Pressure Jet', cost:2, type:'attack', rarity:'common', tide:true, dmg:9, flood:1, text:'Deal 9 damage. Flood +1 extra.', upText:'Deal 13 damage. Flood +1 extra.', up:{dmg:13} },
  { id:'eel', name:'Eel Lash', cost:1, type:'attack', rarity:'common', tide:false, dmg:3, hits:3, text:'Deal 3 damage 3 times.', upText:'Deal 4 damage 3 times.', up:{dmg:4} },
  // ---- Common skills
  { id:'brace', name:'Brace the Bulkhead', cost:1, type:'skill', rarity:'common', tide:false, block:8, text:'Gain 8 Block.', upText:'Gain 11 Block.', up:{block:11} },
  { id:'pump', name:'Bilge Pump', cost:1, type:'skill', rarity:'common', tide:false, drain:3, block:4, text:'Drain 3 Flood. Gain 4 Block.', upText:'Drain 4 Flood. Gain 7 Block.', up:{drain:4, block:7} },
  { id:'scavenge', name:'Scavenge the Wreck', cost:1, type:'skill', rarity:'common', tide:false, draw:2, text:'Draw 2 cards.', upText:'Draw 3 cards.', up:{draw:3} },
  { id:'caulk', name:'Caulk & Tar', cost:0, type:'skill', rarity:'common', tide:false, block:3, drain:1, text:'Gain 3 Block. Drain 1 Flood.', upText:'Gain 5 Block. Drain 2 Flood.', up:{block:5, drain:2} },
  { id:'chart', name:'Read the Currents', cost:1, type:'skill', rarity:'common', tide:true, draw:1, energy:1, text:'Draw 1 card. Gain 1 Energy.', upText:'Draw 2 cards. Gain 1 Energy.', up:{draw:2} },
  { id:'net', name:'Tangle Net', cost:1, type:'skill', rarity:'common', tide:false, weak:2, text:'Apply 2 Weak.', upText:'Apply 3 Weak.', up:{weak:3} },
  { id:'flare', name:'Signal Flare', cost:0, type:'skill', rarity:'common', tide:false, vulnerable:2, exhaust:true, text:'Apply 2 Vulnerable. Exhaust.', upText:'Apply 3 Vulnerable. Exhaust.', up:{vulnerable:3} },
  { id:'rations', name:'Salt Rations', cost:1, type:'skill', rarity:'common', tide:false, heal:4, exhaust:true, text:'Heal 4 HP. Exhaust.', upText:'Heal 7 HP. Exhaust.', up:{heal:7} },
  // ---- Uncommon
  { id:'tsunami', name:'Tsunami', cost:3, type:'attack', rarity:'uncommon', tide:true, dmg:8, aoe:true, flood:2, text:'Deal 8 damage to ALL enemies. Flood +2 extra.', upText:'Deal 11 damage to ALL enemies. Flood +2 extra.', up:{dmg:11} },
  { id:'riptide', name:'Riptide', cost:1, type:'attack', rarity:'uncommon', tide:true, dmg:5, drain:2, text:'Deal 5 damage. Drain 2 Flood.', upText:'Deal 8 damage. Drain 3 Flood.', up:{dmg:8, drain:3} },
  { id:'whirlpool', name:'Whirlpool', cost:2, type:'attack', rarity:'uncommon', tide:true, dmg:3, hits:2, aoe:true, text:'Deal 3 damage twice to ALL enemies.', upText:'Deal 4 damage twice to ALL enemies.', up:{dmg:4} },
  { id:'kraken', name:'Kraken Grasp', cost:2, type:'attack', rarity:'uncommon', tide:false, dmg:10, vulnerable:2, text:'Deal 10 damage. Apply 2 Vulnerable.', upText:'Deal 14 damage. Apply 2 Vulnerable.', up:{dmg:14} },
  { id:'surge', name:'Storm Surge', cost:2, type:'skill', rarity:'uncommon', tide:true, flood:3, draw:2, text:'Flood +3 extra. Draw 2 cards.', upText:'Flood +4 extra. Draw 2 cards.', up:{flood:4} },
  { id:'bulwark', name:'Living Bulwark', cost:2, type:'skill', rarity:'uncommon', tide:false, block:14, text:'Gain 14 Block.', upText:'Gain 18 Block.', up:{block:18} },
  { id:'tidewall', name:'Tidewall', cost:1, type:'skill', rarity:'uncommon', tide:true, block:4, floodBlock:1, text:'Gain 4 Block, +1 per Flood.', upText:'Gain 6 Block, +1 per Flood.', up:{block:6} },
  { id:'venom', name:'Jellyfish Venom', cost:1, type:'attack', rarity:'uncommon', tide:false, dmg:4, poison:3, text:'Deal 4 damage. Apply 3 Poison.', upText:'Deal 6 damage. Apply 4 Poison.', up:{dmg:6, poison:4} },
  { id:'secondwind', name:'Second Wind', cost:1, type:'skill', rarity:'uncommon', tide:false, energy:2, exhaust:true, text:'Gain 2 Energy. Exhaust.', upText:'Gain 3 Energy. Exhaust.', up:{energy:3} },
  { id:'keelhaul', name:'Keelhaul', cost:2, type:'attack', rarity:'uncommon', tide:false, dmg:7, hits:2, weak:1, text:'Deal 7 damage twice. Apply 1 Weak.', upText:'Deal 9 damage twice. Apply 1 Weak.', up:{dmg:9} },
  { id:'lifeline', name:'Lifeline', cost:1, type:'skill', rarity:'uncommon', tide:false, heal:3, draw:1, text:'Heal 3 HP. Draw 1 card.', upText:'Heal 5 HP. Draw 1 card.', up:{heal:5} },
  { id:'highground', name:'High Ground', cost:1, type:'skill', rarity:'uncommon', tide:false, drain:2, block:6, draw:1, text:'Drain 2 Flood. Gain 6 Block. Draw 1.', upText:'Drain 3 Flood. Gain 9 Block. Draw 1.', up:{drain:3, block:9} },
  // ---- Powers
  { id:'sailwind', name:'Trade Winds', cost:1, type:'power', rarity:'uncommon', tide:false, strength:1, text:'Gain 1 Strength.', upText:'Gain 2 Strength.', up:{strength:2} },
  { id:'moon', name:'Full Moon', cost:2, type:'power', rarity:'rare', tide:true, moon:1, text:'At the start of your turn, Flood +1 and draw 1 extra card.', upText:'At the start of your turn, Flood +1 and draw 2 extra cards.', up:{moon:2} },
  { id:'barnacles', name:'Barnacle Armor', cost:1, type:'power', rarity:'uncommon', tide:false, plating:2, text:'At the start of your turn, gain 2 Block.', upText:'At the start of your turn, gain 3 Block.', up:{plating:3} },
  { id:'stormheart', name:'Heart of the Storm', cost:2, type:'power', rarity:'rare', tide:true, stormheart:1, text:'Whenever Flood rises, deal 1 damage to ALL enemies.', upText:'Whenever Flood rises, deal 2 damage to ALL enemies.', up:{stormheart:2} },
  { id:'oldgod', name:'Bargain with the Deep', cost:3, type:'power', rarity:'rare', tide:true, strength:2, flood:3, text:'Gain 2 Strength. Flood +3 extra.', upText:'Gain 3 Strength. Flood +3 extra.', up:{strength:3} },
  // ---- Rare
  { id:'deluge', name:'The Deluge', cost:3, type:'attack', rarity:'rare', tide:true, dmg:6, floodDmg:2, aoe:true, text:'Deal 6 damage to ALL enemies, +2 per Flood.', upText:'Deal 9 damage to ALL enemies, +2 per Flood.', up:{dmg:9} },
  { id:'leviathan', name:'Leviathan Strike', cost:3, type:'attack', rarity:'rare', tide:false, dmg:24, text:'Deal 24 damage.', upText:'Deal 32 damage.', up:{dmg:32} },
  { id:'drownworld', name:'Drown the World', cost:2, type:'skill', rarity:'rare', tide:true, floodTo:9, exhaust:true, text:'Raise Flood to 9 (Drowned). Exhaust.', upText:'Raise Flood to 9 (Drowned). Draw 2. Exhaust.', up:{draw:2} },
  { id:'ebbtide', name:'Ebb Tide', cost:1, type:'skill', rarity:'rare', tide:true, drainAllBlock:2, text:'Drain ALL Flood. Gain 2 Block per Flood drained.', upText:'Drain ALL Flood. Gain 3 Block per Flood drained.', up:{drainAllBlock:3} },
  { id:'ghostship', name:'Ghost Ship', cost:2, type:'skill', rarity:'rare', tide:false, block:10, draw:2, energy:1, text:'Gain 10 Block. Draw 2. Gain 1 Energy.', upText:'Gain 14 Block. Draw 2. Gain 1 Energy.', up:{block:14} },
  { id:'siren', name:'Siren Song', cost:1, type:'skill', rarity:'rare', tide:true, weak:2, vulnerable:2, aoe:true, text:'Apply 2 Weak and 2 Vulnerable to ALL enemies.', upText:'Apply 3 Weak and 3 Vulnerable to ALL enemies.', up:{weak:3, vulnerable:3} },
  { id:'harpoonmaster', name:'Harpoon Master', cost:2, type:'attack', rarity:'rare', tide:false, dmg:5, hits:4, text:'Deal 5 damage 4 times.', upText:'Deal 6 damage 4 times.', up:{dmg:6} },
  { id:'maelstrom', name:'Maelstrom', cost:2, type:'attack', rarity:'rare', tide:true, dmg:4, floodHits:1, text:'Deal 4 damage once per 3 Flood (min 1 hit).', upText:'Deal 5 damage once per 3 Flood (min 1 hit).', up:{dmg:5} },
  { id:'ark', name:'The Ark', cost:2, type:'skill', rarity:'rare', tide:false, heal:8, drain:4, exhaust:true, text:'Heal 8 HP. Drain 4 Flood. Exhaust.', upText:'Heal 12 HP. Drain 4 Flood. Exhaust.', up:{heal:12} },
  { id:'trident', name:'Trident of Tides', cost:2, type:'attack', rarity:'rare', tide:true, dmg:8, hits:3, flood:1, text:'Deal 8 damage 3 times. Flood +1 extra.', upText:'Deal 10 damage 3 times. Flood +1 extra.', up:{dmg:10} },
  // ---- Curses / status (given by enemies & events)
  { id:'waterlogged', name:'Waterlogged', cost:1, type:'skill', rarity:'curse', tide:false, text:'Unplayable weight. Flood +1 when drawn.', curse:true },
  { id:'barnaclecurse', name:'Clinging Barnacles', cost:1, type:'skill', rarity:'curse', tide:false, text:'Unplayable. Take 2 damage at end of turn.', curse:true },
];
export const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));
export function cardDef(id, upgraded) {
  const base = CARD_BY_ID[id];
  if (!base) return null;
  if (upgraded && base.up) return { ...base, ...base.up, name: base.name + '+', text: base.upText || base.text, upgraded: true };
  return { ...base, upgraded: false };
}
export function starterDeck() {
  return ['strike','strike','strike','strike','strike','defend','defend','defend','defend','splash'].map(id => ({ id, up: false }));
}
export function rewardPool(act) {
  return CARDS.filter(c => c.rarity !== 'starter' && c.rarity !== 'curse').map(c => c.id);
}

// Enemies: hp [min,max], moves cycle. intent types: attack n, attack x2, block n, buff, debuff, summon, curse
// drowns: takes Flooded drowning damage. amphibious: ignores drowning. floodBorn: gains Strength in Flooded zones.
export const ENEMIES = [
  { id:'crab', name:'Rust Crab', hp:[18,24], act:1, drowns:true, hue:18, shape:'crab', moves:[{t:'attack',n:5},{t:'block',n:6},{t:'attack',n:7}] },
  { id:'jelly', name:'Drift Jelly', hp:[14,20], act:1, drowns:true, hue:300, shape:'jelly', moves:[{t:'attack',n:4},{t:'debuff',weak:1},{t:'attack',n:6}] },
  { id:'gull', name:'Knife Gull', hp:[16,22], act:1, drowns:false, hue:210, shape:'gull', moves:[{t:'attack',n:4,hits:2},{t:'attack',n:8},{t:'buff',str:1}] },
  { id:'urchin', name:'Spike Urchin', hp:[22,28], act:1, drowns:true, hue:270, shape:'urchin', moves:[{t:'block',n:8},{t:'attack',n:6},{t:'attack',n:9}] },
  { id:'eel2', name:'Cable Eel', hp:[20,26], act:1, drowns:false, floodBorn:true, hue:140, shape:'eel', moves:[{t:'attack',n:6},{t:'attack',n:4,hits:2},{t:'buff',str:1}] },
  { id:'barnacle', name:'Barnacle Brute', hp:[30,38], act:1, elite:true, drowns:true, hue:40, shape:'brute', moves:[{t:'attack',n:9},{t:'block',n:10},{t:'attack',n:12},{t:'curse'}] },
  { id:'wraith', name:'Drowned Wraith', hp:[24,30], act:2, drowns:false, floodBorn:true, hue:190, shape:'wraith', moves:[{t:'attack',n:8},{t:'debuff',weak:1,vuln:1},{t:'attack',n:11}] },
  { id:'angler', name:'Lantern Angler', hp:[28,36], act:2, drowns:true, hue:50, shape:'angler', moves:[{t:'attack',n:7},{t:'attack',n:5,hits:2},{t:'buff',str:2}] },
  { id:'squid', name:'Ink Squid', hp:[26,32], act:2, drowns:true, hue:330, shape:'squid', moves:[{t:'debuff',weak:2},{t:'attack',n:9},{t:'attack',n:6,hits:2}] },
  { id:'turtle', name:'Reefback Turtle', hp:[42,52], act:2, drowns:false, hue:110, shape:'turtle', moves:[{t:'block',n:14},{t:'attack',n:10},{t:'block',n:10},{t:'attack',n:14}] },
  { id:'captain', name:'The Sunken Captain', hp:[58,66], act:2, elite:true, drowns:false, floodBorn:true, hue:220, shape:'captain', moves:[{t:'attack',n:11},{t:'curse'},{t:'attack',n:7,hits:2},{t:'buff',str:2}] },
  { id:'shark', name:'Glass Shark', hp:[34,42], act:3, drowns:true, hue:200, shape:'shark', moves:[{t:'attack',n:12},{t:'attack',n:6,hits:3},{t:'buff',str:1}] },
  { id:'chorus', name:'Siren Chorus', hp:[30,38], act:3, drowns:false, floodBorn:true, hue:290, shape:'siren', moves:[{t:'debuff',weak:1,vuln:2},{t:'attack',n:10},{t:'attack',n:8,hits:2}] },
  { id:'abyss', name:'Abyssal Maw', hp:[48,58], act:3, elite:true, drowns:true, hue:260, shape:'maw', moves:[{t:'attack',n:14},{t:'block',n:12},{t:'attack',n:9,hits:2},{t:'curse'}] },
  { id:'tidegod', name:'THE DROWNED GOD', hp:[115,115], act:3, boss:true, drowns:false, floodBorn:true, hue:265, shape:'god', moves:[{t:'attack',n:12},{t:'debuff',weak:1,vuln:1},{t:'attack',n:7,hits:2},{t:'buff',str:2},{t:'attack',n:16},{t:'curse'}] },
];
export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map(e => [e.id, e]));

export const RELICS = [
  { id:'compass', name:'Brass Compass', text:'Draw 1 extra card on turn 1 of each combat.', icon:'🧭' },
  { id:'boots', name:'Lead Boots', text:'Start each combat with 4 Block. Drowned zone does not halve your Block.', icon:'🥾' },
  { id:'lantern', name:'Storm Lantern', text:'Start each combat with 1 extra Energy.', icon:'🏮' },
  { id:'pearl', name:'Tide Pearl', text:'Tide cards deal +1 damage.', icon:'🫧' },
  { id:'anchor2', name:'Pocket Anchor', text:'Flood carries over 100% between rooms instead of 50%.', icon:'⚓' },
  { id:'flask', name:'Rum Flask', text:'Heal 3 HP after each combat.', icon:'🍶' },
  { id:'net2', name:'Golden Net', text:'Gain 25% more gold.', icon:'🕸️' },
  { id:'conch', name:'War Conch', text:'Elites and the boss start with 2 Vulnerable.', icon:'🐚' },
];

export const ACTS = [
  { n:1, name:'Act I — The Shallows', desc:'Rust and gulls over drowned streets.' },
  { n:2, name:'Act II — The Sunken City', desc:'Lanterns burn where no one breathes.' },
  { n:3, name:'Act III — The Abyss', desc:'The tide has a god, and it is patient.' },
];
