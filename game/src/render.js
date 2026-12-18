// Lanternfall renderer: draws the whole duel on one 1280x480 canvas, the
// exact frame the screenshots are taken at, scaled up for bigger windows.
// Layout is exported so mouse input hit-tests the same rectangles.

import { ELEMENTS, KEYWORD_TEXT, elementOf } from './cards.js';
import { GATE_LIFE, PHASE, cardPower, lanePower } from './engine.js';
import {
  VIEW, drawElementIcon, drawGate, drawLantern, drawPortrait,
  drawRiverBackdrop, drawSpirit, roundRect,
} from './art.js';

export const LAYOUT = {
  laneX: (i) => 204 + i * 296,
  laneW: 280,
  laneTop: 68,
  laneBottom: 336,
  keeperCardY: 104,
  playerCardY: 238,
  boardCardW: 78,
  boardCardH: 94,
  handY: 348,
  handCardW: 106,
  handCardH: 126,
  handX: (i, count) => 640 - (count * 114) / 2 + i * 114,
  endTurn: { x: 1108, y: 300, w: 148, h: 52 },
  kindle: { x: 1108, y: 238, w: 148, h: 44 },
  play: { x: 120, y: 330, w: 220, h: 58 },
  howTo: { x: 356, y: 330, w: 220, h: 58 },
  again: { x: 530, y: 356, w: 220, h: 54 },
};

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function text(ctx, value, x, y, size, color, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function panel(ctx, x, y, w, h, fill = 'rgba(13,18,44,0.78)') {
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,130,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function button(ctx, rect, label, enabled, hover, accent = '#f4a940') {
  const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  if (!enabled) {
    grad.addColorStop(0, '#3a4060');
    grad.addColorStop(1, '#272c47');
  } else if (hover) {
    grad.addColorStop(0, '#ffc46b');
    grad.addColorStop(1, '#f08c2e');
  } else {
    grad.addColorStop(0, accent);
    grad.addColorStop(1, '#d97a26');
  }
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,235,200,0.8)';
  ctx.lineWidth = 2;
  ctx.stroke();
  const labelSize = Math.min(21, (rect.w - 18) / (label.length * 0.58));
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, labelSize, enabled ? '#2b1608' : '#9aa3c7', 'center', 800);
}

/** One face-up card: power top-left, cost gem top-right, spirit, name, keyword. */
export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const el = elementOf(card);
  ctx.save();
  if (opts.angle) {
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(opts.angle);
    ctx.translate(-w / 2, -h / 2);
    x = 0;
    y = 0;
  }
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = opts.selected ? 22 : 10;
  ctx.shadowOffsetY = 4;
  roundRect(ctx, x, y, w, h, 10);
  const body = ctx.createLinearGradient(x, y, x, y + h);
  body.addColorStop(0, el.pale);
  body.addColorStop(0.55, '#fdf6e3');
  body.addColorStop(1, '#f3e3bd');
  ctx.fillStyle = body;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = opts.selected ? '#ffd166' : el.deep;
  ctx.lineWidth = opts.selected ? 4 : 2.5;
  ctx.stroke();

  // Element banner across the top.
  ctx.save();
  roundRect(ctx, x, y, w, h, 10);
  ctx.clip();
  ctx.fillStyle = el.color;
  ctx.fillRect(x, y, w, h * 0.3);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.arc(x + w * 0.82, y + h * 0.1, w * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawSpirit(ctx, card, x + w / 2, y + h * 0.52, Math.min(w, h) * 0.34);

  // Printed power, huge, in a dark disc; bonus shown as a green +N chip.
  const discR = Math.max(13, w * 0.17);
  ctx.fillStyle = '#1b2145';
  ctx.beginPath();
  ctx.arc(x + discR + 3, y + discR + 3, discR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, String(card.power), x + discR + 3, y + discR + 4, discR * 1.25, '#fff7e0', 'center', 900);
  if (opts.bonus > 0) {
    roundRect(ctx, x + 2, y + discR * 2 + 6, 34, 17, 8);
    ctx.fillStyle = '#2e9e4f';
    ctx.fill();
    text(ctx, `+${opts.bonus}`, x + 19, y + discR * 2 + 15, 13, '#ffffff', 'center', 900);
  }

  // Mana cost gem, top right.
  const gemX = x + w - discR - 3;
  const gemY = y + discR + 3;
  ctx.fillStyle = opts.unaffordable ? '#8b93b8' : '#3157d6';
  ctx.beginPath();
  ctx.moveTo(gemX, gemY - discR);
  ctx.lineTo(gemX + discR * 0.8, gemY);
  ctx.lineTo(gemX, gemY + discR);
  ctx.lineTo(gemX - discR * 0.8, gemY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#dbe7ff';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, String(card.cost), gemX, gemY + 1, discR * 1.15, '#ffffff', 'center', 900);

  drawElementIcon(ctx, card.element, x + w / 2, y + h * 0.17, Math.max(9, w * 0.11), '#ffffff');

  const nameSize = Math.min(w >= 100 ? 13.5 : 11, (w - 6) / (card.name.length * 0.52));
  text(ctx, card.name, x + w / 2, y + h - (w >= 100 ? 30 : 25), nameSize, '#23203a', 'center', 800);
  if (card.keyword !== 'none') {
    const label = card.keyword.toUpperCase();
    const kwW = Math.min(w - 10, label.length * (w >= 100 ? 8.4 : 7) + 14);
    roundRect(ctx, x + (w - kwW) / 2, y + h - (w >= 100 ? 21 : 18), kwW, w >= 100 ? 16 : 14, 7);
    ctx.fillStyle = el.deep;
    ctx.fill();
    text(ctx, label, x + w / 2, y + h - (w >= 100 ? 12.5 : 10.5), w >= 100 ? 11 : 9.5, '#ffffff', 'center', 900);
  } else {
    text(ctx, el.name, x + w / 2, y + h - 12, w >= 100 ? 11 : 9.5, el.deep, 'center', 800);
  }
  if (opts.unaffordable) {
    roundRect(ctx, x, y, w, h, 10);
    ctx.fillStyle = 'rgba(20,24,52,0.42)';
    ctx.fill();
  }
  ctx.restore();
}

/** A face-down card back with a lantern motif. */
export function drawCardBack(ctx, x, y, w, h, angle = 0) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(angle);
  roundRect(ctx, -w / 2, -h / 2, w, h, 8);
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, '#3b2a6e');
  grad.addColorStop(1, '#1c1440');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#c9a45c';
  ctx.lineWidth = 2;
  ctx.stroke();
  roundRect(ctx, -w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 6);
  ctx.strokeStyle = 'rgba(201,164,92,0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  drawLantern(ctx, 0, 0, Math.min(w, h) * 0.22, 0.95);
  ctx.restore();
}

function lifeBar(ctx, x, y, w, life, color) {
  roundRect(ctx, x, y, w, 13, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  const frac = Math.max(0, life / GATE_LIFE);
  if (frac > 0) {
    roundRect(ctx, x, y, Math.max(13, w * frac), 13, 6);
    ctx.fillStyle = life <= 4 ? '#ff5a4d' : color;
    ctx.fill();
  }
  text(ctx, `${life} / ${GATE_LIFE}`, x + w / 2, y + 7, 11, '#ffffff', 'center', 900);
}

function sideHud(ctx, duel, side, isKeeper, y) {
  panel(ctx, 12, y, 176, 118);
  drawPortrait(ctx, 50, y + 42, 31, isKeeper);
  text(ctx, isKeeper ? 'THE KEEPER' : 'YOU', 90, y + 26, 15, '#ffe9bf', 'left', 900);
  text(ctx, isKeeper ? 'Gate of Masks' : 'Gate of Lanterns', 90, y + 47, 11.5, '#aeb8e8', 'left', 600);
  text(ctx, 'GATE LIFE', 24, y + 84, 10.5, '#8fa0d8', 'left', 800);
  lifeBar(ctx, 24, y + 94, 152, side.life, isKeeper ? '#b07fe8' : '#ffb84d');
}

function drawLane(ctx, duel, lane, ui) {
  const x = LAYOUT.laneX(lane);
  const w = LAYOUT.laneW;
  const el = ELEMENTS[lane];
  const active = duel.activeElement === lane;
  const flash = ui.flashLane === lane;

  roundRect(ctx, x, LAYOUT.laneTop, w, LAYOUT.laneBottom - LAYOUT.laneTop, 16);
  ctx.fillStyle = flash ? 'rgba(255,190,90,0.20)' : 'rgba(16,26,64,0.62)';
  ctx.fill();
  ctx.strokeStyle = active ? el.color : 'rgba(150,170,230,0.35)';
  ctx.lineWidth = active ? 3 : 1.5;
  ctx.stroke();

  // Current header: element icon, name, and the active +1 badge.
  drawElementIcon(ctx, lane, x + 34, LAYOUT.laneTop + 17, 12, el.color);
  text(ctx, `${el.name} Current`, x + 54, LAYOUT.laneTop + 18, 16, '#eef1ff', 'left', 800);
  if (active) {
    roundRect(ctx, x + w - 92, LAYOUT.laneTop + 6, 82, 23, 11);
    ctx.fillStyle = el.color;
    ctx.fill();
    text(ctx, 'STRONG +1', x + w - 51, LAYOUT.laneTop + 18, 12, '#161c3a', 'center', 900);
  }

  const mine = lanePower(duel, duel.player, lane);
  const theirs = lanePower(duel, duel.keeper, lane);

  // Board cards, centred in the lane.
  const place = (side, cardY) => {
    const cards = side.lanes[lane];
    const totalW = cards.length * (LAYOUT.boardCardW + 10) - 10;
    cards.forEach((card, i) => {
      const cx = x + (w - totalW) / 2 + i * (LAYOUT.boardCardW + 10);
      const bonus = cardPower(duel, side, lane, card) - card.power;
      drawCard(ctx, card, cx, cardY, LAYOUT.boardCardW, LAYOUT.boardCardH, { bonus });
    });
    if (cards.length === 0) {
      roundRect(ctx, x + w / 2 - LAYOUT.boardCardW / 2, cardY, LAYOUT.boardCardW, LAYOUT.boardCardH, 10);
      ctx.strokeStyle = 'rgba(170,190,240,0.30)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
    }
  };
  place(duel.keeper, LAYOUT.keeperCardY);
  place(duel.player, LAYOUT.playerCardY);

  // Power totals on the centre line, winner's side lit.
  const midY = 216;
  ctx.strokeStyle = 'rgba(255,205,130,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 14, midY);
  ctx.lineTo(x + w - 14, midY);
  ctx.stroke();
  const badge = (value, bx, winning) => {
    ctx.fillStyle = winning ? '#f4a940' : '#232b57';
    ctx.beginPath();
    ctx.arc(bx, midY, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = winning ? '#ffe2ae' : 'rgba(170,190,240,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, String(value), bx, midY + 1, 20, winning ? '#2b1608' : '#dfe6ff', 'center', 900);
  };
  badge(theirs, x + w / 2 - 46, theirs > mine);
  badge(mine, x + w / 2 + 46, mine > theirs);
  text(ctx, 'vs', x + w / 2, midY, 13, '#aeb8e8', 'center', 800);
}

function drawTable(ctx, duel, ui) {
  sideHud(ctx, duel, duel.keeper, true, 12);
  sideHud(ctx, duel, duel.player, false, 350);

  // Round + active current, left middle.
  panel(ctx, 12, 140, 176, 92);
  text(ctx, `ROUND ${duel.round}`, 100, 162, 19, '#ffe9bf', 'center', 900);
  const el = ELEMENTS[duel.activeElement];
  drawElementIcon(ctx, duel.activeElement, 52, 192, 13, el.color);
  text(ctx, `${el.name} strong`, 72, 193, 15, '#eef1ff', 'left', 800);
  text(ctx, 'matching cards +1', 100, 216, 11.5, '#aeb8e8', 'center', 600);

  panel(ctx, 12, 242, 176, 98);
  text(ctx, 'RIVER LOG', 24, 258, 10.5, '#8fa0d8', 'left', 800);
  duel.log.slice(0, 3).forEach((line, i) => {
    const words = line.split(' ');
    let row = '';
    let rows = 0;
    for (const word of words) {
      if ((row + word).length > 27 && rows < 1) {
        text(ctx, row, 24, 276 + i * 30 + rows * 13, 10.5, '#cfd8ff', 'left', 600);
        row = '';
        rows += 1;
      }
      row += `${word} `;
    }
    text(ctx, row.trim(), 24, 276 + i * 30 + rows * 13, 10.5, '#cfd8ff', 'left', 600);
  });

  // Keeper's hand, face down across the top.
  const kCount = duel.keeper.hand.length;
  duel.keeper.hand.forEach((_, i) => {
    const cx = 640 + (i - (kCount - 1) / 2) * 52;
    drawCardBack(ctx, cx - 21, 8, 42, 56, (i - (kCount - 1) / 2) * 0.06);
  });

  for (let lane = 0; lane < 3; lane += 1) drawLane(ctx, duel, lane, ui);

  // Player hand.
  duel.player.hand.forEach((card, i) => {
    const x = LAYOUT.handX(i, duel.player.hand.length);
    const selected = duel.selected === i;
    const lift = selected ? -16 : ui.hoverHand === i ? -7 : 0;
    drawCard(ctx, card, x, LAYOUT.handY + lift, LAYOUT.handCardW, LAYOUT.handCardH, {
      selected,
      unaffordable: card.cost > duel.player.mana && duel.phase === PHASE.PLAYER,
    });
    ctx.fillStyle = 'rgba(13,18,44,0.85)';
    ctx.beginPath();
    ctx.arc(x + LAYOUT.handCardW / 2, LAYOUT.handY + lift - 2, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,205,130,0.7)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    text(ctx, String(i + 1), x + LAYOUT.handCardW / 2, LAYOUT.handY + lift - 1, 12, '#ffe9bf', 'center', 900);
  });
  if (duel.player.hand.length === 0) {
    text(ctx, 'Hand empty — end the turn to draw.', 640, 410, 17, '#cfd8ff', 'center', 700);
  }

  // Right rail: mana, deck, kindle, end turn, selected card help.
  panel(ctx, 1096, 12, 172, 456);
  text(ctx, 'MANA', 1182, 36, 12, '#8fa0d8', 'center', 900);
  for (let i = 0; i < 6; i += 1) {
    const gx = 1128 + i * 22;
    ctx.fillStyle = i < duel.player.mana ? '#4d7dff' : 'rgba(255,255,255,0.13)';
    ctx.beginPath();
    ctx.moveTo(gx, 50);
    ctx.lineTo(gx + 8, 62);
    ctx.lineTo(gx, 74);
    ctx.lineTo(gx - 8, 62);
    ctx.closePath();
    ctx.fill();
  }
  text(ctx, `${duel.player.mana} mana`, 1182, 92, 16, '#dbe7ff', 'center', 800);
  drawCardBack(ctx, 1136, 112, 44, 58, -0.05);
  text(ctx, `Deck ${duel.player.deck.length}`, 1194, 132, 13.5, '#cfd8ff', 'left', 700);
  text(ctx, `Discard ${duel.player.discard.length}`, 1194, 154, 13.5, '#cfd8ff', 'left', 700);

  const selectedCard = duel.phase === PHASE.PLAYER ? duel.player.hand[duel.selected] : null;
  if (selectedCard) {
    text(ctx, selectedCard.name, 1182, 192, 15, '#ffe9bf', 'center', 900);
    const kwWords = KEYWORD_TEXT[selectedCard.keyword].split(' ');
    let kwLine = '';
    let kwRow = 0;
    for (const word of kwWords) {
      if ((kwLine + word).length > 26) {
        text(ctx, kwLine.trim(), 1182, 208 + kwRow * 14, 10.5, '#aeb8e8', 'center', 600);
        kwLine = '';
        kwRow += 1;
      }
      kwLine += `${word} `;
    }
    text(ctx, kwLine.trim(), 1182, 208 + kwRow * 14, 10.5, '#aeb8e8', 'center', 600);
  } else if (duel.phase === PHASE.PLAYER) {
    text(ctx, 'Pick a card (1-5),', 1182, 198, 13, '#cfd8ff', 'center', 700);
    text(ctx, 'then a current.', 1182, 218, 13, '#cfd8ff', 'center', 700);
  }

  button(ctx, LAYOUT.kindle, 'Kindle +1 mana',
    duel.phase === PHASE.PLAYER && !!selectedCard && !duel.player.kindled,
    ui.hover === 'kindle', '#7a5fd0');
  button(ctx, LAYOUT.endTurn, duel.phase === PHASE.PLAYER ? 'End Turn ▸' : '…',
    duel.phase === PHASE.PLAYER, ui.hover === 'end');
  text(ctx, 'Enter = end turn · K = kindle', 1182, 374, 10.5, '#8fa0d8', 'center', 600);
  text(ctx, 'H = help · M = sound', 1182, 392, 10.5, '#8fa0d8', 'center', 600);
  if (ui.message) {
    text(ctx, ui.message, 1182, 428, 12.5, '#ffb0a0', 'center', 800);
  }
  if (duel.phase === PHASE.KEEPER) {
    text(ctx, 'The Keeper plays…', 640, 340, 16, '#ffe9bf', 'center', 800);
  }
  if (duel.phase === PHASE.RESOLVE) {
    text(ctx, 'The currents crash!', 640, 340, 16, '#ffe9bf', 'center', 800);
  }
}

function drawTitle(ctx, duel, ui, heroCards) {
  drawGate(ctx, 90, 210, 1.5, true, false);
  for (let i = 0; i < 7; i += 1) {
    drawLantern(ctx, 150 + i * 160, 52 + Math.sin(ui.time * 1.2 + i * 1.9) * 5, 13, 0.95);
  }
  text(ctx, 'LANTERNFALL', 120, 128, 74, '#fff3d6', 'left', 900);
  text(ctx, 'DUEL OF THREE CURRENTS', 124, 176, 24, '#ffb84d', 'left', 900);
  text(ctx, 'Outplay the Keeper across Ember, Tide and Verdant currents.', 124, 214, 18, '#dfe6ff', 'left', 600);
  text(ctx, 'Win each current to wound the enemy Gate. First Gate to fall loses.', 124, 240, 18, '#dfe6ff', 'left', 600);

  heroCards.forEach((card, i) => {
    drawCard(ctx, card, 796 + i * 134, 92 + Math.abs(i - 1) * 16, 132, 168, {
      angle: (i - 1) * 0.07,
    });
  });

  button(ctx, LAYOUT.play, '▶  Play', true, ui.hover === 'play');
  button(ctx, LAYOUT.howTo, 'How to Play', true, ui.hover === 'howto', '#7a5fd0');

  // Rules strip: the whole game in three chips.
  const chips = [
    ['1', 'Play spirits with mana', 'cost ◆ · power ●'],
    ['2', 'Strong current gives +1', 'Ember → Tide → Verdant'],
    ['3', 'Win a current, wound the Gate', '12 life · max 4 per current'],
  ];
  chips.forEach(([num, head, sub], i) => {
    const x = 120 + i * 356;
    panel(ctx, x, 408, 340, 56, 'rgba(13,18,44,0.82)');
    ctx.fillStyle = '#f4a940';
    ctx.beginPath();
    ctx.arc(x + 30, 436, 17, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, num, x + 30, 437, 18, '#2b1608', 'center', 900);
    text(ctx, head, x + 58, 426, 16, '#fff3d6', 'left', 800);
    text(ctx, sub, x + 58, 448, 12.5, '#aeb8e8', 'left', 600);
  });
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(5,8,24,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 340, 56, 600, 368, 'rgba(16,22,52,0.97)');
  text(ctx, 'HOW TO PLAY', 640, 92, 30, '#fff3d6', 'center', 900);
  const lines = [
    'Each round you get mana (3, growing to 6) and a hand of 5 spirits.',
    'Click a card (or press 1-5), then click a current (or Q / W / E).',
    'The Keeper answers, then each current compares total power.',
    'The loser\'s Gate takes the difference, at most 4. First to 0 falls.',
    '',
    'STRONG CURRENT — rotates Ember → Tide → Verdant each round.',
    'Cards of that element get +1 power while it runs strong.',
    'SHIELD blocks 2 Gate damage from its current.',
    'SURGE gets +2 power when played into a current the foe leads.',
    'ANCHOR gives +1 power to each lane-mate in its current.',
    'KINDLE (K) burns a selected card for +1 mana, once per turn.',
    '',
    'Enter ends your turn. H closes this help. M toggles sound.',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, 640, 132 + i * 21, 15.5, i === 0 ? '#dfe6ff' : '#cfd8ff', 'center', 600);
  });
}

function drawGameOver(ctx, duel, ui) {
  const won = duel.winner === 'player';
  ctx.fillStyle = won ? 'rgba(30,24,4,0.45)' : 'rgba(10,6,26,0.58)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawGate(ctx, 640, 128, 1.35, won, !won);
  for (let i = 0; i < 9; i += 1) {
    drawLantern(ctx, 300 + i * 85, 66 + Math.sin(ui.time * 1.4 + i * 2.2) * 6, 12, won ? 1 : 0.3);
  }
  text(ctx, won ? 'VICTORY' : 'DEFEAT', 640, 228, 84, won ? '#ffd166' : '#b9a8e8', 'center', 900);
  text(ctx, won
    ? 'The Keeper\'s Gate opens. Every lantern on the river is yours.'
    : 'Your Gate goes dark. The Keeper keeps the river… this time.',
  640, 278, 19, '#eef1ff', 'center', 600);
  const stats = [
    [`${duel.round}`, 'rounds'],
    [`${duel.player.damageDealt}`, 'Gate damage dealt'],
    [`${duel.stats.lanesWon}`, 'currents won'],
    [`${duel.player.life}`, 'your Gate life left'],
  ];
  stats.forEach(([value, label], i) => {
    const x = 400 + i * 160;
    panel(ctx, x - 72, 302, 144, 44, 'rgba(13,18,44,0.85)');
    text(ctx, value, x, 318, 20, '#ffe9bf', 'center', 900);
    text(ctx, label, x, 338, 10.5, '#aeb8e8', 'center', 700);
  });
  button(ctx, LAYOUT.again, won ? 'Play Again' : 'Rematch', true, ui.hover === 'again');
}

/** Draw one full frame for the duel's current phase. */
export function drawScene(ctx, duel, ui, heroCards) {
  drawRiverBackdrop(ctx, ui.time, duel.phase === PHASE.TITLE ? 0.12 : 0.3);
  if (duel.phase === PHASE.TITLE) {
    drawTitle(ctx, duel, ui, heroCards);
  } else {
    drawTable(ctx, duel, ui);
    if (duel.phase === PHASE.OVER) drawGameOver(ctx, duel, ui);
  }
  for (const floater of ui.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - floater.age / 1.4);
    text(ctx, floater.value, floater.x, floater.y - floater.age * 42, 30, floater.color, 'center', 900);
    ctx.globalAlpha = 1;
  }
  if (ui.help) drawHelp(ctx);
}
