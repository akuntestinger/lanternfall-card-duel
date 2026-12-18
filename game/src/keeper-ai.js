// Keeper AI: scores every legal play by lane flips, lethal blocks, Lantern Pairs,
// keyword value and mana efficiency, then kindles or fires its Gate Power when behind.
import { spiritById } from './cards.js';
import { fireGatePower, kindle, lanePreview, laneTotal, lanternPairBonus, playSpirit } from './engine.js';

// How good the board looks for the Keeper right now (Gate damage is king).
export function evaluateBoardForKeeper(state) {
  let score = 0;
  for (const lane of state.lanes) {
    const p = lanePreview(state, lane);
    if (p.winner === 'foe') score += 10 + p.damage * 6;
    else if (p.winner === 'you') score -= 10 + p.damage * 6;
    score += (p.foe - p.you) * 0.4;
  }
  return score;
}

function cloneForSimulation(state) {
  return {
    ...state,
    you: { ...state.you, hand: [...state.you.hand], deck: [], discard: [] },
    foe: { ...state.foe, hand: [...state.foe.hand], deck: [], discard: [] },
    lanes: state.lanes.map((l) => ({ element: l.element, you: [...l.you], foe: [...l.foe] })),
    log: [], stats: { ...state.stats },
  };
}

// Every (card, lane) the Keeper could play, best first. Skill adds human-like noise.
export function rankKeeperPlays(state) {
  const plays = [];
  const base = evaluateBoardForKeeper(state);
  state.foe.hand.forEach((id, handIndex) => {
    const card = spiritById(id);
    if (card.cost > state.foe.mana) return;
    state.lanes.forEach((lane, laneIndex) => {
      const sim = cloneForSimulation(state);
      playSpirit(sim, 'foe', handIndex, laneIndex);
      let value = evaluateBoardForKeeper(sim) - base;
      if (lanternPairBonus(sim, 'foe', sim.lanes[laneIndex]) > lanternPairBonus(state, 'foe', lane)) value += 3;
      if (card.keyword === 'shield' && lanePreview(state, lane).winner === 'you') value += 2.5;
      if (card.element === state.strong) value += 1;
      value -= card.cost * 0.35; // keep mana for a second spirit
      plays.push({ handIndex, laneIndex, value });
    });
  });
  const noise = (1 - state.keeper.skill) * 24;
  for (const p of plays) p.value += (state.rng() - 0.5) * noise;
  return plays.sort((a, b) => b.value - a.value);
}

// One Keeper decision; returns a description for animation, or null when done.
export function keeperStep(state) {
  const plays = rankKeeperPlays(state);
  if (plays.length && plays[0].value > -2) {
    const { handIndex, laneIndex } = plays[0];
    const entry = playSpirit(state, 'foe', handIndex, laneIndex);
    return { kind: 'play', entry, laneIndex };
  }
  // Kindle a dead card to afford a real play.
  const cheapest = Math.min(...state.foe.hand.map((id) => spiritById(id).cost), 99);
  if (!state.kindledFoe && state.foe.hand.length > 2 && state.foe.mana + 1 >= cheapest && state.foe.mana < cheapest) {
    const worst = state.foe.hand
      .map((id, i) => ({ i, v: spiritById(id).power - spiritById(id).cost }))
      .sort((a, b) => a.v - b.v)[0];
    if (worst && kindle(state, 'foe', worst.i)) return { kind: 'kindle' };
  }
  // Fire the Gate Power when losing two currents or facing lethal.
  const losing = state.lanes.filter((l) => lanePreview(state, l).winner === 'you').length;
  const incoming = state.lanes.reduce((s, l) => s + (lanePreview(state, l).winner === 'you' ? lanePreview(state, l).damage : 0), 0);
  if (!state.novaFoe && state.lanes.some((l) => l.foe.length) && (losing >= 2 || incoming >= state.foe.life)) {
    if (fireGatePower(state, 'foe')) return { kind: 'nova' };
  }
  return null;
}

export { laneTotal };
