// Rendering: title with annotated card anatomy, the duel table with labelled lane
// totals and crash previews, and clean full-screen victory / defeat panels.
import { ELEMENTS, KEYWORDS, spiritById } from './cards.js';
import { GATE_POWERS, KEEPER_LADDER, lanePreview, lanternPairBonus, spiritPower, strongNext } from './engine.js';
import { gateSvg, riverBackdrop, spiritPortrait } from './art.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// One spirit card. Power top-left in a dark disc, cost top-right in a blue diamond —
// the same anatomy on the title screen, in hand and in the currents.
export function spiritCardHtml(card, { size = 'hand', bonus = 0, selected = false, dimmed = false, index = -1 } = {}) {
  const el = ELEMENTS[card.element];
  const kw = KEYWORDS[card.keyword];
  return `<div class="card ${size} rarity-${card.rarity} ${selected ? 'selected' : ''} ${dimmed ? 'dimmed' : ''}"
      style="--el:${el.color};--deep:${el.deep}" ${index >= 0 ? `data-action="select" data-index="${index}" role="button" tabindex="0"` : ''}
      title="${esc(card.name)} — ${esc(kw.text)}">
    <div class="card-top">
      <span class="power-disc">${card.power + bonus}${bonus ? `<i>+${bonus}</i>` : ''}</span>
      <span class="element-glyph" style="color:${el.deep}">${el.glyph}</span>
      <span class="cost-diamond"><i>${card.cost}</i></span>
    </div>
    ${spiritPortrait(card)}
    <div class="card-name">${esc(card.name)}</div>
    ${kw.label ? `<div class="keyword" style="background:${el.deep}">${kw.label}</div>` : `<div class="keyword plain">${el.name}</div>`}
  </div>`;
}

function cardBackHtml() {
  return `<div class="card-back"><span class="back-lantern"></span></div>`;
}

function gateLifeHtml(label, side, who) {
  const pct = Math.max(0, Math.round((side.life / side.maxLife) * 100));
  return `<div class="gate-life ${who}">
    <div class="gate-label">${label}</div>
    <div class="gate-numbers"><b>${Math.max(0, side.life)}</b><span>/ ${side.maxLife} GATE LIFE</span></div>
    <div class="life-bar"><i style="width:${pct}%"></i></div>
  </div>`;
}

export function titleHtml(state) {
  const sample = spiritById('ashen-dragon');
  const ladder = KEEPER_LADDER.map((k) => `
    <button class="keeper-pick ${state.keeper.id === k.id ? 'chosen' : ''}" data-action="keeper" data-id="${k.id}">
      <b>${k.name}</b><span>${k.title} · ${k.life} life</span><small>${k.blurb}</small>
    </button>`).join('');
  return `${riverBackdrop()}
  <main class="screen title-screen">
    <section class="title-left">
      <h1>LANTERNFALL</h1>
      <h2>Duel of Three Currents</h2>
      <p class="tagline">Outplay the Keeper across the Ember, Tide and Verdant currents.
      Win a current to wound the enemy Gate — first Gate to fall loses.</p>
      <div class="title-actions">
        <button class="big-btn play" data-action="play">▶ Play the duel</button>
        <button class="big-btn ghost" data-action="help">How to Play</button>
      </div>
      <div class="rule-strip">
        <div><b>1</b><span>Play spirits with mana<br><small>5-card hand · mana 3 → 6</small></span></div>
        <div><b>2</b><span>Strong current gives +1<br><small>Ember → Tide → Verdant, forecast shown</small></span></div>
        <div><b>3</b><span>Win a current, wound the Gate<br><small>margin dealt, max 3 · Shield blocks 2</small></span></div>
      </div>
      <div class="keeper-ladder"><h3>Choose your Keeper</h3><div class="ladder-row">${ladder}</div></div>
    </section>
    <section class="title-right">
      <div class="anatomy">
        ${spiritCardHtml(sample, { size: 'hero' })}
        <div class="callout power-callout">7 = POWER<br><small>wins currents</small></div>
        <div class="callout cost-callout">4 = COST ◆<br><small>paid in mana</small></div>
        <div class="fan">
          ${spiritCardHtml(spiritById('harbor-whale'), { size: 'mini' })}
          ${spiritCardHtml(spiritById('old-rootkeeper'), { size: 'mini' })}
        </div>
      </div>
      <p class="depth-line">18 spirits · Shield / Surge / Anchor · <b>Lantern Pair</b> combos ·
      Kindle tempo · one <b>Gate Power</b> each · a Keeper who counts lethal</p>
    </section>
  </main>`;
}

export function helpHtml() {
  return `<div class="overlay"><section class="panel help-panel">
    <h2>How to Play</h2>
    <ul>
      <li><b>Goal:</b> drop the Keeper's Gate from its life total to 0 before yours falls.</li>
      <li><b>Each round</b> you hold 5 spirits and spend mana (3, growing to 6) to play them into the
      Ember, Tide and Verdant currents. Click a card, then a current. Keys 1–5 select, Q/W/E play.</li>
      <li><b>Strong current:</b> one element runs strong each round (+1 power); the forecast shows next round's.</li>
      <li><b>Keywords:</b> Shield blocks 2 Gate damage · Surge +2 into a current the foe leads ·
      Anchor +1 to each lane-mate.</li>
      <li><b>Lantern Pair:</b> two spirits of one element in a current light +2 for that side.</li>
      <li><b>Kindle (K):</b> burn a hand card for +1 mana, once per round.</li>
      <li><b>Gate Power (G):</b> Lantern Nova, +2 to every current you hold, once per duel. The Keeper has one too.</li>
      <li><b>Crash:</b> the lead alternates — you open odd rounds, the Keeper opens even ones. After both have played, each current compares totals; the losing Gate takes the
      margin, at most 3. Round 1 offers a free mulligan.</li>
    </ul>
    <button class="big-btn play" data-action="close-help">Back to the river</button>
  </section></div>`;
}

function laneHtml(state, lane, laneIndex) {
  const el = ELEMENTS[lane.element];
  const p = lanePreview(state, lane);
  const strong = state.strong === lane.element;
  const row = (side) => lane[side].length
    ? lane[side].map((e) => spiritCardHtml(spiritById(e.id), {
        size: 'inlane',
        bonus: spiritPower(state, side, lane, e) - spiritById(e.id).power,
      })).join('')
    : `<div class="empty-slot">${side === 'foe' ? 'Keeper plays here' : 'Your spirits land here'}</div>`;
  const verdict = p.winner === 'you' ? `<span class="verdict you-win">YOU WIN · ${p.damage ? `Gate −${p.damage}` : 'Shield blocks it'}</span>`
    : p.winner === 'foe' ? `<span class="verdict foe-win">KEEPER WINS · ${p.damage ? `Gate −${p.damage}` : 'Shield blocks it'}</span>`
    : `<span class="verdict tied">TIED · no damage</span>`;
  const pairYou = lanternPairBonus(state, 'you', lane) ? '<span class="pair-badge">PAIR +2</span>' : '';
  const pairFoe = lanternPairBonus(state, 'foe', lane) ? '<span class="pair-badge foe">PAIR +2</span>' : '';
  const targetable = state.phase === 'play' && state.selected !== null;
  return `<section class="lane ${strong ? 'strong' : ''} ${targetable ? 'targetable' : ''}"
      style="--el:${el.color};--deep:${el.deep}" data-action="lane" data-index="${laneIndex}">
    <header><span class="lane-glyph">${el.glyph}</span> ${el.name} Current
      ${strong ? '<span class="strong-badge">STRONG +1</span>' : ''}</header>
    <div class="lane-side foe-side"><span class="side-tag foe-tag">KEEPER ${pairFoe}</span><div class="lane-cards">${row('foe')}</div></div>
    <div class="lane-totals">
      <span class="total foe-total">${p.foe}</span>${verdict}<span class="total you-total">${p.you}</span>
    </div>
    <div class="lane-side you-side"><div class="lane-cards">${row('you')}</div><span class="side-tag you-tag">YOU ${pairYou}</span></div>
  </section>`;
}

export function duelHtml(state) {
  const next = ELEMENTS[strongNext(state)];
  const strong = ELEMENTS[state.strong];
  const hand = state.you.hand.map((id, i) => {
    const card = spiritById(id);
    return spiritCardHtml(card, {
      size: 'hand', index: i, selected: state.selected === i,
      dimmed: card.cost > state.you.mana || state.phase !== 'play',
    });
  }).join('');
  const foeHand = state.foe.hand.map(() => cardBackHtml()).join('');
  const manaPips = Array.from({ length: state.you.manaMax }, (_, i) =>
    `<span class="pip ${i < state.you.mana ? 'full' : ''}">◆</span>`).join('');
  const selectedCard = state.selected !== null ? spiritById(state.you.hand[state.selected]) : null;
  const hint = state.phase === 'keeper' ? `${state.keeper.name} is answering…`
    : state.phase === 'crash' ? 'The currents crash!'
    : state.keeperMoved ? `${state.keeper.name} opened this round — answer the currents, then End Turn to crash them.`
    : selectedCard ? `${selectedCard.name}: ${KEYWORDS[selectedCard.keyword].text}. Click a current to play it.`
    : 'Click a spirit, then a current. Kindle burns a card for +1 mana.';
  return `${riverBackdrop()}
  <main class="screen duel-screen">
    <header class="duel-top">
      <div class="duelist foe-box">
        <div class="avatar mask-avatar"></div>
        <div><b>${esc(state.keeper.name.toUpperCase())}</b><small>${esc(state.keeper.title)}</small></div>
        ${gateLifeHtml('KEEPER GATE', state.foe, 'foe')}
        <div class="foe-hand" title="The Keeper's hand">${foeHand}</div>
      </div>
      <div class="forecast">
        <b>ROUND ${state.round}</b>
        <span class="strong-now" style="--el:${strong.color}">${strong.glyph} ${strong.name} strong +1</span>
        <span class="strong-next">next: ${next.glyph} ${next.name}</span>
      </div>
      <div class="mana-box">
        <div class="mana-pips">${manaPips}</div>
        <b>${state.you.mana}/${state.you.manaMax} mana</b>
        <small>Deck ${state.you.deck.length} · Discard ${state.you.discard.length}</small>
      </div>
    </header>
    <div class="lanes">${state.lanes.map((lane, i) => laneHtml(state, lane, i)).join('')}</div>
    <p class="hint-line">${esc(hint)}</p>
    <footer class="duel-bottom">
      <div class="duelist you-box">
        <div class="avatar you-avatar"></div>
        <div><b>YOU</b><small>Gate of Lanterns</small></div>
        ${gateLifeHtml('YOUR GATE', state.you, 'you')}
      </div>
      <div class="hand-row">${hand || '<div class="empty-hand">Hand empty — end the turn</div>'}</div>
      <div class="action-stack">
        <button class="action-btn nova" data-action="nova" ${state.novaYou || state.phase !== 'play' ? 'disabled' : ''}
          title="${GATE_POWERS.you.text}">✦ ${GATE_POWERS.you.name}${state.novaYou ? ' (spent)' : ''}</button>
        <button class="action-btn" data-action="kindle" ${state.kindled || state.selected === null || state.phase !== 'play' ? 'disabled' : ''}>
          Kindle: burn → +1 mana</button>
        ${state.round === 1 && !state.mulliganUsed
          ? '<button class="action-btn" data-action="mulligan">Mulligan hand (free)</button>' : ''}
        <button class="big-btn end-turn" data-action="end" ${state.phase !== 'play' ? 'disabled' : ''}>End Turn ▶</button>
      </div>
    </footer>
  </main>`;
}

// Clean end screens: one centred panel, big result, four stats, no board clutter.
export function endHtml(state) {
  const won = state.winner === 'you';
  const s = state.stats;
  const stats = [
    [state.round, 'rounds'], [s.damageDealt, 'Gate damage dealt'],
    [s.currentsWon, 'currents won'], [s.pairsLit, 'Lantern Pairs lit'],
  ].map(([n, label]) => `<div class="stat"><b>${n}</b><span>${label}</span></div>`).join('');
  return `${riverBackdrop()}
  <main class="screen end-screen ${won ? 'won' : 'lost'}">
    <section class="end-panel">
      ${gateSvg(won)}
      <h1 class="end-title">${won ? 'VICTORY' : 'DEFEAT'}</h1>
      <p class="end-line">${won
        ? `${esc(state.keeper.name)}'s Gate opens. Every lantern on the river is yours.`
        : `Your Gate goes dark. ${esc(state.keeper.name)} keeps the river… this time.`}</p>
      <div class="end-score">
        <span>YOUR GATE <b>${Math.max(0, state.you.life)}</b></span>
        <span class="end-vs">—</span>
        <span>KEEPER GATE <b>${Math.max(0, state.foe.life)}</b></span>
      </div>
      <div class="stat-row">${stats}</div>
      <div class="title-actions centred">
        <button class="big-btn play" data-action="rematch">${won ? 'Play Again' : 'Rematch'}</button>
        <button class="big-btn ghost" data-action="title">Choose another Keeper</button>
      </div>
    </section>
  </main>`;
}

export function renderApp(state, ui) {
  const screen = state.screen === 'title' ? titleHtml(state)
    : state.screen === 'win' || state.screen === 'loss' ? endHtml(state)
    : duelHtml(state);
  return screen + (ui.help ? helpHtml() : '');
}
