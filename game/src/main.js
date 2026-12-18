// Lanternfall boot, input and turn choreography.
// Mouse: click a hand card, then a current. Keyboard: 1-5 select, Q/W/E play
// into a current, K kindles, Enter ends the turn, H help, M sound.
// ?shot=title|play|win|loss&seed=N stages a real duel state for each screen
// through the engine's own rules and sets window.__shotReady for screenshots.

import { CARD_POOL, makeCardInstance } from './cards.js';
import {
  PHASE, beginNextRound, chooseKeeperKindle, chooseKeeperPlay, createDuel,
  duelWinner, kindleCard, playCard, playProblem, resolveLane, startDuel,
} from './engine.js';
import { LAYOUT, drawScene } from './render.js';
import { VIEW } from './art.js';
import { sounds, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

let duel = createDuel(seed);
const heroCards = [makeCardInstance(5), makeCardInstance(10), makeCardInstance(16)];
const ui = { time: 0, hover: null, hoverHand: -1, flashLane: -1, floaters: [], help: false, message: '' };

function announce(message) {
  status.textContent = message;
}

function resize() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = Math.round(VIEW.width * scale * (window.devicePixelRatio || 1));
  canvas.height = Math.round(VIEW.height * scale * (window.devicePixelRatio || 1));
}
window.addEventListener('resize', resize);
resize();

function draw() {
  const scaleX = canvas.width / VIEW.width;
  const scaleY = canvas.height / VIEW.height;
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  drawScene(ctx, duel, ui, heroCards);
}

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / VIEW.width, rect.height / VIEW.height);
  const offsetX = (rect.width - VIEW.width * scale) / 2;
  const offsetY = (rect.height - VIEW.height * scale) / 2;
  return {
    x: (event.clientX - rect.left - offsetX) / scale,
    y: (event.clientY - rect.top - offsetY) / scale,
  };
}

function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w
    && point.y >= rect.y && point.y <= rect.y + rect.h;
}

function handIndexAt(point) {
  for (let i = duel.player.hand.length - 1; i >= 0; i -= 1) {
    const rect = {
      x: LAYOUT.handX(i, duel.player.hand.length),
      y: LAYOUT.handY - 18,
      w: LAYOUT.handCardW,
      h: LAYOUT.handCardH + 18,
    };
    if (inside(point, rect)) return i;
  }
  return -1;
}

function laneAt(point) {
  for (let lane = 0; lane < 3; lane += 1) {
    const rect = { x: LAYOUT.laneX(lane), y: LAYOUT.laneTop, w: LAYOUT.laneW, h: LAYOUT.laneBottom - LAYOUT.laneTop };
    if (inside(point, rect)) return lane;
  }
  return -1;
}

function selectCard(index) {
  duel.selected = duel.selected === index ? -1 : index;
  ui.message = '';
  if (duel.selected >= 0) {
    sounds.select();
    announce(`Selected ${duel.player.hand[index].name}. Choose a current.`);
  }
}

function tryPlay(lane) {
  if (duel.phase !== PHASE.PLAYER || duel.selected < 0) return;
  const problem = playProblem(duel, duel.player, duel.selected, lane);
  if (problem) {
    ui.message = problem;
    sounds.error();
    return;
  }
  const card = playCard(duel, duel.player, duel.selected, lane);
  duel.selected = -1;
  ui.message = '';
  sounds.play();
  announce(`Played ${card.name} into current ${lane + 1}.`);
}

function tryKindle() {
  if (duel.phase !== PHASE.PLAYER || duel.selected < 0) return;
  const card = kindleCard(duel, duel.player, duel.selected);
  if (card) {
    duel.selected = -1;
    sounds.kindle();
    announce(`Kindled ${card.name} for 1 mana.`);
  } else {
    ui.message = 'Already kindled this turn.';
    sounds.error();
  }
}

function endPlayerTurn() {
  if (duel.phase !== PHASE.PLAYER) return;
  duel.selected = -1;
  duel.phase = PHASE.KEEPER;
  announce('The Keeper answers.');
  window.setTimeout(keeperStep, 650);
}

function keeperStep() {
  const move = chooseKeeperPlay(duel);
  if (move) {
    playCard(duel, duel.keeper, move.handIndex, move.lane);
    sounds.keeper();
    window.setTimeout(keeperStep, 620);
    return;
  }
  const kindleIndex = chooseKeeperKindle(duel);
  if (kindleIndex >= 0) {
    kindleCard(duel, duel.keeper, kindleIndex);
    sounds.kindle();
    window.setTimeout(keeperStep, 620);
    return;
  }
  duel.phase = PHASE.RESOLVE;
  duel.resolveLane = 0;
  duel.lastEvents = [];
  window.setTimeout(resolveStep, 550);
}

function resolveStep() {
  if (duel.resolveLane >= 3) {
    finishRound();
    return;
  }
  const lane = duel.resolveLane;
  ui.flashLane = lane;
  const event = resolveLane(duel, lane);
  const laneCentre = LAYOUT.laneX(lane) + LAYOUT.laneW / 2;
  if (event.damage > 0) {
    sounds.hit();
    ui.floaters.push({
      x: laneCentre,
      y: event.hurt === 'keeper' ? 120 : 300,
      value: `-${event.damage} GATE`,
      color: event.hurt === 'keeper' ? '#ffd166' : '#ff8a7a',
      age: 0,
    });
  } else if (event.blocked > 0) {
    sounds.blocked();
    ui.floaters.push({ x: laneCentre, y: 216, value: 'SHIELDED', color: '#a8e6ff', age: 0 });
  }
  duel.resolveLane += 1;
  const winner = duelWinner(duel);
  if (winner) {
    window.setTimeout(() => finishDuel(winner), 800);
    return;
  }
  window.setTimeout(resolveStep, 780);
}

function finishRound() {
  ui.flashLane = -1;
  beginNextRound(duel);
  announce(`Round ${duel.round}. Your move.`);
}

function finishDuel(winner) {
  duel.winner = winner;
  duel.phase = PHASE.OVER;
  duel.selected = -1;
  ui.flashLane = -1;
  if (winner === 'player') sounds.win();
  else sounds.lose();
  announce(winner === 'player' ? 'Victory. The Keeper Gate has fallen.' : 'Defeat. Your Gate has fallen.');
}

function newDuel() {
  duel = createDuel(Math.floor(Math.random() * 4294967296));
  startDuel(duel);
  ui.help = false;
  ui.message = '';
  announce('A new duel. Round 1, your move.');
}

canvas.addEventListener('pointermove', (event) => {
  const point = toGameCoords(event);
  ui.hoverHand = handIndexAt(point);
  ui.hover = null;
  if (duel.phase === PHASE.TITLE) {
    if (inside(point, LAYOUT.play)) ui.hover = 'play';
    else if (inside(point, LAYOUT.howTo)) ui.hover = 'howto';
  } else if (duel.phase === PHASE.OVER) {
    if (inside(point, LAYOUT.again)) ui.hover = 'again';
  } else {
    if (inside(point, LAYOUT.endTurn)) ui.hover = 'end';
    else if (inside(point, LAYOUT.kindle)) ui.hover = 'kindle';
  }
});

canvas.addEventListener('pointerdown', (event) => {
  const point = toGameCoords(event);
  if (ui.help) {
    ui.help = false;
    return;
  }
  if (duel.phase === PHASE.TITLE) {
    if (inside(point, LAYOUT.play)) {
      startDuel(duel);
      sounds.play();
      announce('Round 1. Pick a card, then a current.');
    } else if (inside(point, LAYOUT.howTo)) {
      ui.help = true;
    }
    return;
  }
  if (duel.phase === PHASE.OVER) {
    if (inside(point, LAYOUT.again)) newDuel();
    return;
  }
  if (duel.phase !== PHASE.PLAYER) return;
  if (inside(point, LAYOUT.endTurn)) {
    endPlayerTurn();
    return;
  }
  if (inside(point, LAYOUT.kindle)) {
    tryKindle();
    return;
  }
  const handIndex = handIndexAt(point);
  if (handIndex >= 0) {
    selectCard(handIndex);
    return;
  }
  const lane = laneAt(point);
  if (lane >= 0) tryPlay(lane);
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'h') {
    ui.help = !ui.help;
    return;
  }
  if (key === 'm') {
    ui.message = toggleMute() ? 'Sound off' : 'Sound on';
    return;
  }
  if (duel.phase === PHASE.TITLE) {
    if (key === 'enter' || key === ' ') {
      startDuel(duel);
      sounds.play();
    }
    return;
  }
  if (duel.phase === PHASE.OVER) {
    if (key === 'enter' || key === ' ') newDuel();
    return;
  }
  if (duel.phase !== PHASE.PLAYER) return;
  if (key >= '1' && key <= '5') {
    const index = Number(key) - 1;
    if (index < duel.player.hand.length) selectCard(index);
  } else if (key === 'q') tryPlay(0);
  else if (key === 'w') tryPlay(1);
  else if (key === 'e') tryPlay(2);
  else if (key === 'k') tryKindle();
  else if (key === 'enter') endPlayerTurn();
  else if (key === 'escape') duel.selected = -1;
});

/**
 * Screenshot staging. Each screen is a different moment of a duel — its own
 * round, board, hands, log and tallies, all consistent with the rules — and
 * the win/loss boards are resolved through resolveLane for real, so the
 * Gate that falls is the one the numbers say falls.
 */
function stageShot(name) {
  if (name === 'title') {
    duel.phase = PHASE.TITLE;
    return;
  }
  startDuel(duel);
  const cards = (indexes) => indexes.map((index) => makeCardInstance(index));
  const surged = (index) => {
    const card = makeCardInstance(index);
    card.surged = card.keyword === 'surge';
    return card;
  };
  const setPiles = (side, deckCount, discardCount) => {
    side.deck = cards(Array.from({ length: deckCount }, (_, i) => i % CARD_POOL.length));
    side.discard = cards(Array.from({ length: discardCount }, (_, i) => (i * 5 + 2) % CARD_POOL.length));
  };

  if (name === 'play') {
    // Round 5, Tide runs strong. Every current is contested, both Gates hurt.
    duel.round = 5;
    duel.activeElement = 1;
    duel.player.life = 7;
    duel.keeper.life = 6;
    duel.player.lanes = [cards([3]), cards([7]), cards([14])]; // Spark Fox / Moon Jelly / Bamboo Panda
    duel.keeper.lanes = [cards([2]), cards([9]), [surged(15)]]; // Coalback / Tide Serpent / Thorn Owl
    duel.player.hand = cards([5, 10, 16, 4, 11]);
    duel.keeper.hand = cards([1, 13, 0, 8]);
    duel.player.mana = 4;
    duel.keeper.mana = 1;
    duel.selected = 1; // Harbor Whale, ready to answer the Tide current
    setPiles(duel.player, 19, 9);
    setPiles(duel.keeper, 19, 10);
    duel.player.damageDealt = 6;
    duel.keeper.damageDealt = 5;
    duel.stats = { cardsPlayed: 13, lanesWon: 7, biggestHit: 3 };
    duel.log = [
      'The Keeper played Thorn Owl (4) into the Verdant current.',
      'You played Bamboo Panda (4) into the Verdant current.',
      'Round 5: the Tide current runs strong (+1).',
    ];
    return;
  }

  if (name === 'win') {
    // Round 7, Verdant runs strong, Keeper Gate at 4: the Ember current ends it.
    duel.round = 7;
    duel.activeElement = 2;
    duel.player.life = 5;
    duel.keeper.life = 4;
    duel.player.lanes = [cards([5, 4]), cards([10]), cards([16])]; // Dragon+Crane / Whale / Rootkeeper
    duel.keeper.lanes = [cards([0]), cards([11]), cards([13])]; // Moth / Eel / Deer
    duel.player.hand = cards([6, 1, 12, 15]);
    duel.keeper.hand = cards([3, 7, 14]);
    duel.player.mana = 1;
    duel.keeper.mana = 0;
    duel.selected = -1;
    setPiles(duel.player, 14, 14);
    setPiles(duel.keeper, 15, 15);
    duel.player.damageDealt = 8;
    duel.keeper.damageDealt = 7;
    duel.stats = { cardsPlayed: 19, lanesWon: 10, biggestHit: 4 };
    duel.log = [
      'You played Ashen Dragon (7) into the Ember current.',
      'The Keeper played Storm Eel (4) into the Tide current.',
      'Round 7: the Verdant current runs strong (+1).',
    ];
  } else {
    // Round 6, Ember runs strong, your Gate at 4: the Keeper's dragon ends it.
    duel.round = 6;
    duel.activeElement = 0;
    duel.player.life = 4;
    duel.keeper.life = 8;
    duel.player.lanes = [cards([1]), cards([7]), cards([13])]; // Koi / Jelly / Deer
    duel.keeper.lanes = [cards([5]), cards([10, 11]), cards([16])]; // Dragon / Whale+Eel / Rootkeeper
    duel.player.hand = cards([0, 17, 6]);
    duel.keeper.hand = cards([4, 14, 9, 2]);
    duel.player.mana = 0;
    duel.keeper.mana = 2;
    duel.selected = -1;
    setPiles(duel.player, 18, 12);
    setPiles(duel.keeper, 15, 13);
    duel.player.damageDealt = 4;
    duel.keeper.damageDealt = 8;
    duel.stats = { cardsPlayed: 16, lanesWon: 5, biggestHit: 3 };
    duel.log = [
      'The Keeper played Ashen Dragon (7) into the Ember current.',
      'You kindled Spark Fox for +1 mana.',
      'Round 6: the Ember current runs strong (+1).',
    ];
  }
  duel.lastEvents = [];
  for (let lane = 0; lane < 3; lane += 1) {
    resolveLane(duel, lane);
    if (duelWinner(duel)) break;
  }
  duel.winner = duelWinner(duel);
  duel.phase = PHASE.OVER;
}

let lastFrame = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  ui.time += dt;
  for (const floater of ui.floaters) floater.age += dt;
  ui.floaters = ui.floaters.filter((floater) => floater.age < 1.4);
  draw();
}

if (shot) {
  stageShot(shot);
  ui.time = 2.4;
  draw();
  requestAnimationFrame(() => {
    draw();
    window.__shotReady = true;
  });
} else {
  announce('Lanternfall. Press Play or Enter to start.');
  requestAnimationFrame(frame);
}

// Referenced so the pool stays part of the module graph for the dossier.
void CARD_POOL;
