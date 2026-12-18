// Lanternfall rules engine: pure state and transitions, no drawing.
// You and the Keeper each guard a river Gate with 12 life. Every round you
// spend mana to play spirits into three currents (lanes); the Keeper answers,
// then each current is resolved left to right and the losing side's Gate
// takes the power difference, capped at 4. First Gate to reach 0 falls.

import { ELEMENTS, createRandom, shuffleInPlace, shuffledDeck } from './cards.js';

export const GATE_LIFE = 12;
export const LANE_COUNT = 3;
export const LANE_CAPACITY = 3;
export const HAND_SIZE = 5;
export const MAX_LANE_DAMAGE = 4;
export const ACTIVE_BONUS = 1;

export const PHASE = {
  TITLE: 'title',
  PLAYER: 'player',
  KEEPER: 'keeper',
  RESOLVE: 'resolve',
  OVER: 'over',
};

function makeSide(random, name) {
  return {
    name,
    life: GATE_LIFE,
    mana: 0,
    deck: shuffledDeck(random),
    discard: [],
    hand: [],
    lanes: [[], [], []],
    damageDealt: 0,
    kindled: false,
    random,
  };
}

export function createDuel(seed) {
  const random = createRandom(seed);
  const duel = {
    seed,
    random,
    phase: PHASE.TITLE,
    round: 1,
    activeElement: 0,
    player: makeSide(random, 'You'),
    keeper: makeSide(random, 'The Keeper'),
    selected: -1,
    resolveLane: -1,
    lastEvents: [],
    winner: null,
    log: ['The river is lit. Your move.'],
    stats: { cardsPlayed: 0, lanesWon: 0, biggestHit: 0 },
  };
  drawUpTo(duel.player, HAND_SIZE);
  drawUpTo(duel.keeper, HAND_SIZE);
  duel.player.mana = manaForRound(1);
  duel.keeper.mana = manaForRound(1);
  return duel;
}

export function manaForRound(round) {
  return Math.min(6, 2 + round);
}

export function drawUpTo(side, size) {
  while (side.hand.length < size) {
    if (side.deck.length === 0) {
      if (side.discard.length === 0) break;
      // The discard is shuffled back in, never dealt in a known order.
      side.deck = shuffleInPlace(side.discard.splice(0), side.random);
    }
    side.hand.push(side.deck.pop());
  }
}

export function otherSide(duel, side) {
  return side === duel.player ? duel.keeper : duel.player;
}

export function laneName(laneIndex) {
  return `${ELEMENTS[laneIndex].name} current`;
}

/** Power one card contributes right now, with every bonus spelled out. */
export function cardPower(duel, side, laneIndex, card) {
  let power = card.power;
  if (card.element === duel.activeElement) power += ACTIVE_BONUS;
  if (card.keyword === 'surge' && card.surged) power += 2;
  const anchors = side.lanes[laneIndex].filter(
    (mate) => mate !== card && mate.keyword === 'anchor',
  ).length;
  power += anchors;
  return power;
}

export function lanePower(duel, side, laneIndex) {
  return side.lanes[laneIndex].reduce(
    (sum, card) => sum + cardPower(duel, side, laneIndex, card),
    0,
  );
}

export function shieldInLane(side, laneIndex) {
  return side.lanes[laneIndex].some((card) => card.keyword === 'shield') ? 2 : 0;
}

/** Why a play is illegal, or null when it is legal. */
export function playProblem(duel, side, handIndex, laneIndex) {
  const card = side.hand[handIndex];
  if (!card) return 'No card there.';
  if (card.cost > side.mana) return `Needs ${card.cost} mana.`;
  if (side.lanes[laneIndex].length >= LANE_CAPACITY) return 'That current is full.';
  return null;
}

/** Move a card from hand into a lane, paying its cost. Returns the card. */
export function playCard(duel, side, handIndex, laneIndex) {
  const problem = playProblem(duel, side, handIndex, laneIndex);
  if (problem) return null;
  const [card] = side.hand.splice(handIndex, 1);
  side.mana -= card.cost;
  const foe = otherSide(duel, side);
  card.surged = card.keyword === 'surge'
    && lanePower(duel, foe, laneIndex) > lanePower(duel, side, laneIndex);
  card.justPlayed = 1;
  side.lanes[laneIndex].push(card);
  if (side === duel.player) duel.stats.cardsPlayed += 1;
  duel.log.unshift(`${side.name} played ${card.name} (${card.power}) into the ${laneName(laneIndex)}.`);
  duel.log = duel.log.slice(0, 4);
  return card;
}

/** Kindle: burn one hand card for +1 mana, once per side per round. */
export function kindleCard(duel, side, handIndex) {
  if (side.kindled || !side.hand[handIndex]) return null;
  const [card] = side.hand.splice(handIndex, 1);
  side.discard.push(card);
  side.mana += 1;
  side.kindled = true;
  duel.log.unshift(`${side.name} kindled ${card.name} for +1 mana.`);
  duel.log = duel.log.slice(0, 4);
  return card;
}

/**
 * The Keeper's brain: greedily pick the legal play with the best score.
 * Score weighs lane swing, flipping a lost lane, blocking lethal, the
 * active-element bonus and saving nothing for later — mana does not carry.
 */
export function chooseKeeperPlay(duel) {
  const side = duel.keeper;
  const foe = duel.player;
  let best = null;
  for (let handIndex = 0; handIndex < side.hand.length; handIndex += 1) {
    const card = side.hand[handIndex];
    for (let lane = 0; lane < LANE_COUNT; lane += 1) {
      if (playProblem(duel, side, handIndex, lane)) continue;
      const mineBefore = lanePower(duel, side, lane);
      const foePower = lanePower(duel, foe, lane);
      let gain = card.power + (card.element === duel.activeElement ? ACTIVE_BONUS : 0);
      if (card.keyword === 'surge' && foePower > mineBefore) gain += 2;
      if (card.keyword === 'anchor') gain += side.lanes[lane].length;
      let score = gain * 2 - card.cost * 0.6;
      const marginAfter = mineBefore + gain - foePower;
      if (mineBefore <= foePower && marginAfter > 0) score += 5; // flip the lane
      if (marginAfter > 0) score += Math.min(marginAfter, MAX_LANE_DAMAGE); // damage
      if (foePower - mineBefore >= side.life && marginAfter >= 0) score += 9; // block lethal
      if (marginAfter >= foe.life) score += 9; // threaten lethal
      if (card.keyword === 'shield' && foePower > mineBefore) score += 2.5;
      score += duel.random() * 0.35; // break ties with a little river luck
      if (!best || score > best.score) best = { handIndex, lane, score };
    }
  }
  // Pass when nothing gains ground; keep the card for a better current.
  return best && best.score > 1.2 ? best : null;
}

/**
 * The Keeper also kindles: when one extra mana unlocks a strong card it
 * burns its weakest spirit, the same tempo play the player has.
 */
export function chooseKeeperKindle(duel) {
  const side = duel.keeper;
  if (side.kindled || side.hand.length < 2) return -1;
  const unlocks = side.hand.some((card) => card.cost === side.mana + 1 && card.power >= 4);
  if (!unlocks) return -1;
  let weakest = 0;
  for (let i = 1; i < side.hand.length; i += 1) {
    if (side.hand[i].power < side.hand[weakest].power) weakest = i;
  }
  return side.hand[weakest].power <= 3 ? weakest : -1;
}

/** Resolve one current: compare power, wound the losing Gate. */
export function resolveLane(duel, laneIndex) {
  const mine = lanePower(duel, duel.player, laneIndex);
  const theirs = lanePower(duel, duel.keeper, laneIndex);
  const event = { lane: laneIndex, mine, theirs, damage: 0, hurt: null, blocked: 0 };
  if (mine !== theirs) {
    const loser = mine > theirs ? duel.keeper : duel.player;
    const raw = Math.min(Math.abs(mine - theirs), MAX_LANE_DAMAGE);
    event.blocked = Math.min(shieldInLane(loser, laneIndex), raw);
    event.damage = raw - event.blocked;
    event.hurt = loser === duel.player ? 'player' : 'keeper';
    loser.life = Math.max(0, loser.life - event.damage);
    const winnerSide = mine > theirs ? duel.player : duel.keeper;
    winnerSide.damageDealt += event.damage;
    if (mine > theirs) {
      duel.stats.lanesWon += 1;
      duel.stats.biggestHit = Math.max(duel.stats.biggestHit, event.damage);
    }
  }
  duel.lastEvents.push(event);
  return event;
}

export function duelWinner(duel) {
  if (duel.keeper.life <= 0) return 'player';
  if (duel.player.life <= 0) return 'keeper';
  return null;
}

/** Clear the table into discards and open the next round. */
export function beginNextRound(duel) {
  for (const side of [duel.player, duel.keeper]) {
    for (let lane = 0; lane < LANE_COUNT; lane += 1) {
      side.discard.push(...side.lanes[lane]);
      side.lanes[lane] = [];
    }
    drawUpTo(side, HAND_SIZE);
    side.kindled = false;
  }
  duel.round += 1;
  duel.activeElement = (duel.round - 1) % 3;
  duel.player.mana = manaForRound(duel.round);
  duel.keeper.mana = manaForRound(duel.round);
  duel.selected = -1;
  duel.resolveLane = -1;
  duel.lastEvents = [];
  duel.phase = PHASE.PLAYER;
  duel.log.unshift(`Round ${duel.round}: the ${laneName(duel.activeElement)} runs strong (+1).`);
  duel.log = duel.log.slice(0, 4);
}

export function startDuel(duel) {
  duel.phase = PHASE.PLAYER;
  duel.log = ['Round 1: the Ember current runs strong (+1). Your move.'];
}
