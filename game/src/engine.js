// Rules engine: three currents, rotating strong element, Lantern Pair combos,
// Kindle tempo, one Gate Power per duelist, and lane crashes capped at 4 damage.
import { ELEMENT_ORDER, buildDeck, seededRng, shuffle, spiritById } from './cards.js';

export const KEEPER_LADDER = [
  { id: 'apprentice', name: 'Apprentice Wren', title: 'Gate of First Light', life: 12, skill: 0.15, blurb: 'Learning the currents. Forgiving plays.' },
  { id: 'keeper',     name: 'The Keeper',      title: 'Gate of Masks',       life: 14, skill: 0.55, blurb: 'Reads your lanes and kindles for tempo.' },
  { id: 'grand',      name: 'Grand Keeper',    title: 'Gate of the Deep River', life: 16, skill: 0.9, blurb: 'Counts pairs, blocks lethal, never wastes mana.' },
];

export const GATE_POWERS = {
  you:    { name: 'Lantern Nova', text: '+2 power to every current you hold this round. Once per duel.' },
  keeper: { name: 'Mask of the Deep', text: '+2 power to every current the Keeper holds this round. Once per duel.' },
};

export function newDuel({ keeperId = 'keeper', seed = 7 } = {}) {
  const keeper = KEEPER_LADDER.find((k) => k.id === keeperId) || KEEPER_LADDER[1];
  const rng = seededRng(seed);
  const state = {
    keeper, rng, seed,
    screen: 'duel', round: 1, phase: 'play', // play | keeper | crash | over
    strong: ELEMENT_ORDER[0],
    you:    freshSide(14, rng),
    foe:    freshSide(keeper.life, rng),
    lanes: ELEMENT_ORDER.map((element) => ({ element, you: [], foe: [] })),
    selected: null, kindled: false, kindledFoe: false, keeperMoved: false, // the lead alternates each round mulliganUsed: false,
    novaYou: false, novaFoe: false, novaRoundYou: -1, novaRoundFoe: -1,
    log: [`Round 1: the Ember current runs strong (+1).`],
    stats: { currentsWon: 0, damageDealt: 0, pairsLit: 0, kindles: 0 },
    winner: null, lastCrash: [],
  };
  drawUpTo(state.you, 5, rng);
  drawUpTo(state.foe, 5, rng);
  return state;
}

function freshSide(life, rng) {
  return { life, maxLife: life, deck: buildDeck(rng), hand: [], discard: [], mana: 3, manaMax: 3 };
}

export function drawUpTo(side, n, rng) {
  while (side.hand.length < n) {
    if (side.deck.length === 0) { side.deck = shuffle(side.discard, rng); side.discard = []; }
    if (side.deck.length === 0) break;
    side.hand.push(side.deck.pop());
  }
}

export const strongNext = (state) => ELEMENT_ORDER[(ELEMENT_ORDER.indexOf(state.strong) + 1) % 3];
export const manaForRound = (round) => Math.min(2 + round, 6); // round 1: 3 mana, growing to 6

// Effective power of one played spirit: base + strong element + Surge + Anchor mates + Nova.
export function spiritPower(state, side, lane, entry) {
  const card = spiritById(entry.id);
  let power = card.power;
  if (card.element === state.strong) power += 1;
  if (card.keyword === 'surge' && entry.surged) power += 2;
  const mates = lane[side].filter((e) => e !== entry);
  power += mates.filter((e) => spiritById(e.id).keyword === 'anchor').length;
  if (side === 'you' && state.novaRoundYou === state.round) power += 2;
  if (side === 'foe' && state.novaRoundFoe === state.round) power += 2;
  return power;
}

// Lantern Pair: two spirits of the same element in one current light +2 for that side.
export function lanternPairBonus(state, side, lane) {
  const counts = {};
  for (const e of lane[side]) counts[spiritById(e.id).element] = (counts[spiritById(e.id).element] || 0) + 1;
  return Object.values(counts).some((c) => c >= 2) ? 2 : 0;
}

export function laneTotal(state, side, lane) {
  return lane[side].reduce((sum, e) => sum + spiritPower(state, side, lane, e), 0)
    + lanternPairBonus(state, side, lane);
}

export function laneShield(state, side, lane) {
  return lane[side].some((e) => spiritById(e.id).keyword === 'shield') ? 2 : 0;
}

// What the crash would do right now: winner, raw margin, Gate damage after cap and Shield.
export function lanePreview(state, lane) {
  const you = laneTotal(state, 'you', lane);
  const foe = laneTotal(state, 'foe', lane);
  const margin = Math.abs(you - foe);
  const winner = you === foe ? null : you > foe ? 'you' : 'foe';
  const damage = winner ? Math.max(0, Math.min(3, margin) - laneShield(state, winner === 'you' ? 'foe' : 'you', lane)) : 0;
  return { you, foe, winner, margin, damage };
}

export function canPlay(state, handIndex) {
  const id = state.you.hand[handIndex];
  return id && spiritById(id).cost <= state.you.mana && state.phase === 'play';
}

export function playSpirit(state, side, handIndex, laneIndex) {
  const actor = side === 'you' ? state.you : state.foe;
  const id = actor.hand[handIndex];
  if (!id) return null;
  const card = spiritById(id);
  if (card.cost > actor.mana) return null;
  const lane = state.lanes[laneIndex];
  const foeSide = side === 'you' ? 'foe' : 'you';
  const surged = card.keyword === 'surge' && laneTotal(state, foeSide, lane) > laneTotal(state, side, lane);
  actor.hand.splice(handIndex, 1);
  actor.mana -= card.cost;
  const entry = { id, surged, fresh: true };
  lane[side].push(entry);
  const pair = lanternPairBonus(state, side, lane) > 0;
  if (pair && side === 'you') state.stats.pairsLit += 1;
  pushLog(state, `${side === 'you' ? 'You' : state.keeper.name} played ${card.name} (${card.power}) into the ${lane.element} current${surged ? ' — SURGE +2' : ''}${pair ? ' — Lantern Pair lit +2' : ''}.`);
  return entry;
}

// Kindle: burn a hand card for +1 mana, once per round. The tempo decision.
export function kindle(state, side, handIndex) {
  const actor = side === 'you' ? state.you : state.foe;
  const id = actor.hand[handIndex];
  if (!id) return false;
  actor.hand.splice(handIndex, 1);
  actor.discard.push(id);
  actor.mana += 1;
  if (side === 'you') { state.kindled = true; state.stats.kindles += 1; } else state.kindledFoe = true;
  pushLog(state, `${side === 'you' ? 'You' : state.keeper.name} kindled ${spiritById(id).name} for +1 mana.`);
  return true;
}

export function fireGatePower(state, side) {
  if (side === 'you' && !state.novaYou) { state.novaYou = true; state.novaRoundYou = state.round; }
  else if (side === 'foe' && !state.novaFoe) { state.novaFoe = true; state.novaRoundFoe = state.round; }
  else return false;
  pushLog(state, `${side === 'you' ? 'Lantern Nova' : 'Mask of the Deep'} flares: +2 to every held current.`);
  return true;
}

// Resolve all three currents, apply capped Gate damage, then set up the next round.
export function crashCurrents(state) {
  state.lastCrash = state.lanes.map((lane) => {
    const p = lanePreview(state, lane);
    if (p.winner === 'you') { state.foe.life -= p.damage; state.stats.currentsWon += 1; state.stats.damageDealt += p.damage; }
    if (p.winner === 'foe') { state.you.life -= p.damage; }
    return { element: lane.element, ...p };
  });
  for (const lane of state.lanes) {
    for (const side of ['you', 'foe']) {
      const actor = side === 'you' ? state.you : state.foe;
      actor.discard.push(...lane[side].map((e) => e.id));
      lane[side] = [];
    }
  }
  if (state.foe.life <= 0 || state.you.life <= 0) {
    state.winner = state.foe.life <= 0 && state.you.life > 0 ? 'you'
      : state.you.life <= 0 && state.foe.life > 0 ? 'foe'
      : state.foe.life < state.you.life ? 'you' : 'foe';
    state.phase = 'over';
    state.screen = state.winner === 'you' ? 'win' : 'loss';
    return state.lastCrash;
  }
  state.round += 1;
  state.strong = ELEMENT_ORDER[(state.round - 1) % 3];
  state.kindled = false;
  state.kindledFoe = false;
  state.keeperMoved = false;
  state.selected = null;
  for (const side of [state.you, state.foe]) {
    side.manaMax = manaForRound(state.round);
    side.mana = side.manaMax;
    drawUpTo(side, 5, state.rng);
  }
  state.phase = 'play';
  pushLog(state, `Round ${state.round}: the ${state.strong} current runs strong (+1). Next: ${strongNext(state)}.`);
  return state.lastCrash;
}

export function mulligan(state) {
  if (state.mulliganUsed || state.round !== 1 || state.phase !== 'play') return false;
  state.you.deck.push(...state.you.hand);
  state.you.hand = [];
  state.you.deck = shuffle(state.you.deck, state.rng);
  drawUpTo(state.you, 5, state.rng);
  state.mulliganUsed = true;
  pushLog(state, 'You mulliganed for a fresh hand of five.');
  return true;
}

function pushLog(state, line) {
  state.log.push(line);
  if (state.log.length > 30) state.log.shift();
}
