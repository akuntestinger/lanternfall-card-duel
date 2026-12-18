// Entry point: input (mouse + keyboard), turn flow with Keeper animation,
// seeded screenshot states (?shot=duel|title|win|loss&seed=7), and stage scaling.
import { crashCurrents, fireGatePower, kindle, mulligan, newDuel, playSpirit } from './engine.js';
import { keeperStep } from './keeper-ai.js';
import { renderApp } from './render.js';
import { crashSound, defeatSound, isMuted, kindleSound, novaSound, playCardSound, setMuted, victorySound } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
let state = newDuel({ keeperId: params.get('keeper') || 'keeper', seed });
state.screen = 'title';
const ui = { help: false };
let busy = false;

const stage = document.getElementById('stage');
function draw() { stage.innerHTML = renderApp(state, ui); }
function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  stage.style.transform = `scale(${scale})`;
}
addEventListener('resize', fitStage);

// A readable mid-duel moment for the cover screenshot: both hands, a lit Lantern
// Pair, a Surge, the forecast, and one current already won on preview.
function stageDuelShot() {
  state = newDuel({ keeperId: 'keeper', seed });
  state.round = 5; state.strong = 'tide';
  state.you.life = 8; state.foe.life = 7;
  state.you.mana = 4; state.you.manaMax = 6;
  state.you.hand = ['ashen-dragon', 'harbor-whale', 'old-rootkeeper', 'kiln-crane', 'storm-eel'];
  state.foe.hand = ['thorn-owl', 'jade-beetle', 'cinder-moth', 'moon-jelly'];
  state.you.deck = state.you.deck.slice(0, 19); state.you.discard = state.you.discard.concat(Array(9).fill('ember-koi'));
  state.lanes[0].foe = [{ id: 'coalback-turtle', surged: false }];
  state.lanes[0].you = [{ id: 'spark-fox', surged: true }];
  state.lanes[1].foe = [{ id: 'tide-serpent', surged: false }];
  state.lanes[1].you = [{ id: 'moon-jelly', surged: false }, { id: 'ripple-frog', surged: false }];
  state.lanes[2].foe = [{ id: 'thorn-owl', surged: true }];
  state.lanes[2].you = [{ id: 'bamboo-panda', surged: false }];
  state.selected = 1;
  state.screen = 'duel';
}

function stageEndShot(won) {
  state = newDuel({ keeperId: 'keeper', seed });
  state.round = won ? 7 : 6;
  state.you.life = won ? 5 : 0;
  state.foe.life = won ? 0 : 8;
  state.stats = { currentsWon: won ? 11 : 5, damageDealt: won ? 12 : 4, pairsLit: won ? 3 : 1, kindles: 2 };
  state.winner = won ? 'you' : 'foe';
  state.screen = won ? 'win' : 'loss';
}

const shot = params.get('shot');
if (shot) document.body.classList.add('shot');
if (shot === 'duel') stageDuelShot();
else if (shot === 'win') stageEndShot(true);
else if (shot === 'loss') stageEndShot(false);
else if (shot === 'title') state.screen = 'title';

function startDuel() {
  const keeperId = state.keeper.id;
  state = newDuel({ keeperId, seed: shot ? seed : Math.floor(Math.random() * 1e9) });
  state.screen = 'duel';
  draw();
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// End Turn: the Keeper answers one spirit at a time, then the currents crash.
async function endTurn() {
  if (busy || state.phase !== 'play') return;
  busy = true;
  state.selected = null;
  if (!state.keeperMoved) {
    state.phase = 'keeper';
    draw();
    await sleep(450);
    await keeperPlaysOut();
    state.keeperMoved = true;
  }
  state.phase = 'crash';
  crashSound();
  draw();
  await sleep(700);
  crashCurrents(state);
  if (state.screen === 'win') victorySound();
  if (state.screen === 'loss') defeatSound();
  // The river turns: on even rounds the Keeper opens and you answer.
  if (!state.winner && state.round % 2 === 0) {
    state.phase = 'keeper';
    draw();
    await sleep(550);
    await keeperPlaysOut();
    state.keeperMoved = true;
    state.phase = 'play';
  }
  busy = false;
  draw();
}

async function keeperPlaysOut() {
  let guard = 0;
  while (guard++ < 8) {
    const step = keeperStep(state);
    if (!step) break;
    if (step.kind === 'play') playCardSound();
    if (step.kind === 'kindle') kindleSound();
    if (step.kind === 'nova') novaSound();
    draw();
    await sleep(620);
  }
}

function tryPlay(laneIndex) {
  if (state.selected === null || state.phase !== 'play') return;
  if (playSpirit(state, 'you', state.selected, laneIndex)) {
    playCardSound();
    state.selected = null;
    draw();
  }
}

stage.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const action = el.dataset.action;
  if (action === 'keeper') { state.keeper = newDuel({ keeperId: el.dataset.id, seed }).keeper; draw(); }
  else if (action === 'play' || action === 'rematch') startDuel();
  else if (action === 'title') { state.screen = 'title'; draw(); }
  else if (action === 'help') { ui.help = true; draw(); }
  else if (action === 'close-help') { ui.help = false; draw(); }
  else if (action === 'select' && state.phase === 'play') {
    const i = Number(el.dataset.index);
    state.selected = state.selected === i ? null : i;
    draw();
  } else if (action === 'lane') tryPlay(Number(el.dataset.index));
  else if (action === 'kindle' && state.selected !== null && !state.kindled) {
    if (kindle(state, 'you', state.selected)) { kindleSound(); state.selected = null; draw(); }
  } else if (action === 'nova' && state.phase === 'play') {
    if (fireGatePower(state, 'you')) { novaSound(); draw(); }
  } else if (action === 'mulligan') { if (mulligan(state)) draw(); }
  else if (action === 'end') endTurn();
});

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'h') { ui.help = !ui.help; draw(); return; }
  if (key === 'm') { setMuted(!isMuted()); return; }
  if (state.screen !== 'duel' || state.phase !== 'play') return;
  if (key >= '1' && key <= '5') {
    const i = Number(key) - 1;
    if (i < state.you.hand.length) { state.selected = i; draw(); }
  } else if (key === 'q') tryPlay(0);
  else if (key === 'w') tryPlay(1);
  else if (key === 'e') tryPlay(2);
  else if (key === 'k' && state.selected !== null && !state.kindled) {
    if (kindle(state, 'you', state.selected)) { kindleSound(); state.selected = null; draw(); }
  } else if (key === 'g') { if (fireGatePower(state, 'you')) { novaSound(); draw(); } }
  else if (key === 'enter') endTurn();
});

fitStage();
draw();
