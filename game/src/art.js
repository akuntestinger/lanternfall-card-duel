// All Lanternfall art is drawn in code: the night river, paper lanterns,
// river Gates, the Keeper's mask and every spirit on the cards. Flat shapes
// and warm light, no image files, so the game loads offline from game/ alone.

import { ELEMENTS, elementOf } from './cards.js';

export const VIEW = { width: 1280, height: 480 };

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function seededDots(count, seed) {
  let s = seed;
  const dots = [];
  for (let i = 0; i < count; i += 1) {
    s = (s * 16807) % 2147483647;
    const x = (s % 1280) / 1280;
    s = (s * 16807) % 2147483647;
    const y = (s % 480) / 480;
    dots.push([x, y]);
  }
  return dots;
}

const STARS = seededDots(90, 1234567);
const LANTERNS = seededDots(26, 987654);

/** The night river behind every screen: sky, moon, hills, lit water. */
export function drawRiverBackdrop(ctx, time, dim = 0) {
  const { width: W, height: H } = VIEW;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0a0f2e');
  sky.addColorStop(0.45, '#16204d');
  sky.addColorStop(0.72, '#1d2f5e');
  sky.addColorStop(1, '#0d2b45');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = 'rgba(255,244,214,0.85)';
  for (const [fx, fy] of STARS) {
    if (fy > 0.42) continue;
    ctx.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(time * 0.7 + fx * 40));
    ctx.fillRect(fx * W, fy * H, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Moon with a soft halo, top right.
  const moon = ctx.createRadialGradient(1140, 62, 8, 1140, 62, 90);
  moon.addColorStop(0, 'rgba(255,240,200,0.9)');
  moon.addColorStop(0.35, 'rgba(255,240,200,0.25)');
  moon.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = moon;
  ctx.fillRect(1040, -40, 220, 220);
  ctx.fillStyle = '#fdf3d0';
  ctx.beginPath();
  ctx.arc(1140, 62, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(220,200,160,0.5)';
  ctx.beginPath();
  ctx.arc(1130, 54, 6, 0, Math.PI * 2);
  ctx.arc(1152, 72, 4, 0, Math.PI * 2);
  ctx.fill();

  // Layered hills.
  for (const [base, amp, color] of [[210, 46, '#131c42'], [252, 34, '#0f2a3d']]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 40) {
      ctx.lineTo(x, base - Math.abs(Math.sin(x * 0.004 + base)) * amp);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
  }

  // Water sheen and drifting lantern reflections.
  const water = ctx.createLinearGradient(0, 300, 0, H);
  water.addColorStop(0, 'rgba(38,90,130,0.55)');
  water.addColorStop(1, 'rgba(10,40,70,0.75)');
  ctx.fillStyle = water;
  ctx.fillRect(0, 300, W, H - 300);
  ctx.strokeStyle = 'rgba(140,210,235,0.20)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 22; i += 1) {
    const y = 312 + i * 8;
    const offset = Math.sin(time * 0.9 + i * 1.7) * 26;
    ctx.beginPath();
    ctx.moveTo(60 + ((i * 173) % 1000) + offset, y);
    ctx.lineTo(150 + ((i * 173) % 1000) + offset, y);
    ctx.stroke();
  }

  // Floating paper lanterns.
  for (const [fx, fy] of LANTERNS) {
    const x = fx * W + Math.sin(time * 0.5 + fy * 30) * 8;
    const y = 250 + fy * 210 + Math.sin(time * 0.8 + fx * 50) * 3;
    drawLantern(ctx, x, y, 7 + fx * 7, 0.55 + fy * 0.4);
  }

  if (dim > 0) {
    ctx.fillStyle = `rgba(5,8,24,${dim})`;
    ctx.fillRect(0, 0, W, H);
  }
}

/** One glowing paper lantern. */
export function drawLantern(ctx, x, y, radius, alpha = 1) {
  const glow = ctx.createRadialGradient(x, y, 1, x, y, radius * 3.2);
  glow.addColorStop(0, `rgba(255,190,90,${0.75 * alpha})`);
  glow.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(255,214,140,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, radius * 0.78, radius, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(190,90,40,${0.8 * alpha})`;
  ctx.lineWidth = 1.4;
  for (const f of [-0.45, 0, 0.45]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.abs(radius * 0.78 * (1 - Math.abs(f))), radius, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#7a3b1e';
  ctx.fillRect(x - radius * 0.4, y - radius - 3, radius * 0.8, 4);
  ctx.fillRect(x - radius * 0.4, y + radius - 1, radius * 0.8, 4);
}

/** A river Gate: two posts, a curved lintel and a lantern at its heart. */
export function drawGate(ctx, x, y, scale, lit, broken) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = broken ? '#3a3f55' : '#5b2d3a';
  ctx.fillRect(-34, -52, 11, 104);
  ctx.fillRect(23, -52, 11, 104);
  ctx.fillStyle = broken ? '#2c3044' : '#7c3547';
  ctx.beginPath();
  ctx.moveTo(-52, -52);
  ctx.quadraticCurveTo(0, -78, 52, -52);
  ctx.lineTo(52, -40);
  ctx.quadraticCurveTo(0, -62, -52, -40);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-40, -30, 80, 8);
  if (lit) drawLantern(ctx, 0, 6, 17, 1);
  else drawLantern(ctx, 0, 6, 17, 0.22);
  if (broken) {
    ctx.strokeStyle = 'rgba(10,12,26,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-28, -50);
    ctx.lineTo(-20, -18);
    ctx.lineTo(-30, 16);
    ctx.lineTo(-22, 50);
    ctx.stroke();
  }
  ctx.restore();
}

/** The Keeper's masked portrait; the player gets a warm hood instead. */
export function drawPortrait(ctx, x, y, radius, isKeeper) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.clip();
  const bg = ctx.createLinearGradient(x, y - radius, x, y + radius);
  bg.addColorStop(0, isKeeper ? '#2a1e4d' : '#173d4d');
  bg.addColorStop(1, isKeeper ? '#120c2a' : '#0a2432');
  ctx.fillStyle = bg;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  if (isKeeper) {
    ctx.fillStyle = '#e8ddc8';
    ctx.beginPath();
    ctx.ellipse(x, y + radius * 0.08, radius * 0.52, radius * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#241a3d';
    ctx.beginPath();
    ctx.ellipse(x - radius * 0.2, y - radius * 0.08, radius * 0.09, radius * 0.16, 0.25, 0, Math.PI * 2);
    ctx.ellipse(x + radius * 0.2, y - radius * 0.08, radius * 0.09, radius * 0.16, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b0413e';
    ctx.lineWidth = radius * 0.07;
    ctx.beginPath();
    ctx.arc(x, y + radius * 0.34, radius * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#3a2a63';
    ctx.beginPath();
    ctx.moveTo(x - radius, y + radius);
    ctx.quadraticCurveTo(x, y + radius * 0.42, x + radius, y + radius);
    ctx.closePath();
    ctx.fill();
    drawLantern(ctx, x + radius * 0.72, y - radius * 0.55, radius * 0.2, 0.95);
  } else {
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath();
    ctx.ellipse(x, y + radius * 0.12, radius * 0.46, radius * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c95f38';
    ctx.beginPath();
    ctx.arc(x, y - radius * 0.05, radius * 0.66, Math.PI * 0.95, Math.PI * 2.05);
    ctx.quadraticCurveTo(x, y - radius * 0.5, x - radius * 0.66, y - radius * 0.05);
    ctx.fill();
    ctx.fillStyle = '#2b1c14';
    ctx.beginPath();
    ctx.arc(x - radius * 0.17, y + radius * 0.1, radius * 0.055, 0, Math.PI * 2);
    ctx.arc(x + radius * 0.17, y + radius * 0.1, radius * 0.055, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a4b2a';
    ctx.lineWidth = radius * 0.06;
    ctx.beginPath();
    ctx.arc(x, y + radius * 0.3, radius * 0.18, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#1f6f6a';
    ctx.beginPath();
    ctx.moveTo(x - radius, y + radius);
    ctx.quadraticCurveTo(x, y + radius * 0.5, x + radius, y + radius);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,205,130,0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
}

/**
 * Element suit icon, one bold shape each and impossible to confuse:
 * Ember is a leaning, forked flame; Tide a smooth droplet; Verdant a leaf.
 */
export function drawElementIcon(ctx, elementIndex, x, y, size, color) {
  const el = ELEMENTS[elementIndex];
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color ?? el.color;
  ctx.beginPath();
  if (el.icon === 'flame') {
    // Forked, wind-leaning flame with a notch — never a droplet.
    ctx.moveTo(size * 0.55, -size);
    ctx.quadraticCurveTo(size * 0.15, -size * 0.45, size * 0.62, -size * 0.18);
    ctx.quadraticCurveTo(size * 0.95, size * 0.25, size * 0.55, size * 0.72);
    ctx.quadraticCurveTo(size * 0.3, size, -size * 0.05, size);
    ctx.quadraticCurveTo(-size * 0.72, size, -size * 0.78, size * 0.35);
    ctx.quadraticCurveTo(-size * 0.8, -size * 0.05, -size * 0.42, -size * 0.28);
    ctx.quadraticCurveTo(-size * 0.55, -size * 0.72, -size * 0.18, -size * 0.95);
    ctx.quadraticCurveTo(-size * 0.08, -size * 0.55, size * 0.18, -size * 0.42);
    ctx.quadraticCurveTo(size * 0.32, -size * 0.78, size * 0.55, -size);
  } else if (el.icon === 'drop') {
    ctx.moveTo(0, -size);
    ctx.quadraticCurveTo(size * 0.8, size * 0.15, size * 0.62, size * 0.55);
    ctx.quadraticCurveTo(size * 0.35, size, 0, size);
    ctx.quadraticCurveTo(-size * 0.35, size, -size * 0.62, size * 0.55);
    ctx.quadraticCurveTo(-size * 0.8, size * 0.15, 0, -size);
  } else {
    ctx.moveTo(-size * 0.7, size * 0.8);
    ctx.quadraticCurveTo(-size * 0.75, -size * 0.7, size * 0.8, -size * 0.85);
    ctx.quadraticCurveTo(size * 0.75, size * 0.65, -size * 0.7, size * 0.8);
  }
  ctx.fill();
  if (el.icon === 'leaf') {
    ctx.strokeStyle = 'rgba(20,60,20,0.65)';
    ctx.lineWidth = size * 0.14;
    ctx.beginPath();
    ctx.moveTo(-size * 0.6, size * 0.7);
    ctx.quadraticCurveTo(0, 0, size * 0.65, -size * 0.7);
    ctx.stroke();
  }
  ctx.restore();
}

/** A simple, readable spirit glyph per art kind, in the element's colours. */
export function drawSpirit(ctx, card, cx, cy, size) {
  const el = elementOf(card);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = el.color;
  ctx.strokeStyle = el.deep;
  ctx.lineWidth = size * 0.07;
  const s = size;
  const eye = (ex, ey, r = 0.07) => {
    ctx.fillStyle = '#141a33';
    ctx.beginPath();
    ctx.arc(ex * s, ey * s, r * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = el.color;
  };
  switch (card.art) {
    case 'moth':
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(dir * 0.42 * s, -0.18 * s, 0.42 * s, 0.26 * s, dir * -0.5, 0, Math.PI * 2);
        ctx.ellipse(dir * 0.36 * s, 0.3 * s, 0.34 * s, 0.2 * s, dir * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = el.deep;
      ctx.beginPath();
      ctx.ellipse(0, 0.05 * s, 0.14 * s, 0.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'koi': case 'eel': case 'serpent':
      ctx.beginPath();
      ctx.moveTo(-0.75 * s, 0.35 * s);
      ctx.quadraticCurveTo(-0.2 * s, -0.55 * s, 0.45 * s, -0.25 * s);
      ctx.quadraticCurveTo(0.8 * s, -0.05 * s, 0.72 * s, 0.3 * s);
      ctx.quadraticCurveTo(0.1 * s, 0.65 * s, -0.75 * s, 0.35 * s);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-0.7 * s, 0.35 * s);
      ctx.lineTo(-0.95 * s, 0.02 * s);
      ctx.lineTo(-0.92 * s, 0.68 * s);
      ctx.closePath();
      ctx.fill();
      if (card.art === 'serpent') {
        // A crest of fins sets the serpent apart from koi and eel.
        for (const fx of [-0.35, 0, 0.35]) {
          ctx.beginPath();
          ctx.moveTo(fx * s, -0.42 * s);
          ctx.lineTo((fx + 0.14) * s, -0.78 * s);
          ctx.lineTo((fx + 0.28) * s, -0.36 * s);
          ctx.closePath();
          ctx.fill();
        }
      }
      if (card.art === 'eel') {
        ctx.strokeStyle = el.deep;
        ctx.lineWidth = 0.08 * s;
        ctx.beginPath();
        ctx.moveTo(-0.55 * s, 0.18 * s);
        ctx.quadraticCurveTo(0, -0.25 * s, 0.55 * s, 0.05 * s);
        ctx.stroke();
      }
      eye(0.5, 0.02);
      break;
    case 'turtle': case 'beetle':
      ctx.beginPath();
      ctx.ellipse(0, 0.12 * s, 0.68 * s, 0.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0.72 * s, -0.05 * s, 0.24 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = el.deep;
      ctx.beginPath();
      ctx.moveTo(0, -0.38 * s);
      ctx.lineTo(0, 0.62 * s);
      ctx.moveTo(-0.6 * s, 0.12 * s);
      ctx.lineTo(0.6 * s, 0.12 * s);
      ctx.stroke();
      if (card.art === 'beetle') {
        ctx.lineWidth = 0.09 * s;
        for (const dir of [-1, 1]) {
          for (const ly of [-0.1, 0.25, 0.55]) {
            ctx.beginPath();
            ctx.moveTo(dir * 0.55 * s, ly * s);
            ctx.lineTo(dir * 0.92 * s, (ly + 0.18) * s);
            ctx.stroke();
          }
        }
      }
      eye(0.78, -0.12, 0.05);
      break;
    case 'panda':
      for (const dir of [-1, 1]) {
        ctx.fillStyle = el.deep;
        ctx.beginPath();
        ctx.arc(dir * 0.45 * s, -0.52 * s, 0.24 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fdf6e3';
      ctx.beginPath();
      ctx.ellipse(0, 0.05 * s, 0.58 * s, 0.62 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = el.deep;
      ctx.stroke();
      for (const dir of [-1, 1]) {
        ctx.fillStyle = el.deep;
        ctx.beginPath();
        ctx.ellipse(dir * 0.24 * s, -0.1 * s, 0.15 * s, 0.2 * s, dir * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(dir * 0.24 * s, -0.12 * s, 0.055 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = el.deep;
      ctx.beginPath();
      ctx.ellipse(0, 0.28 * s, 0.11 * s, 0.08 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'fox': case 'deer': case 'owl': case 'sprite':
      if (card.art === 'deer') {
        ctx.strokeStyle = el.deep;
        ctx.lineWidth = 0.11 * s;
        for (const dir of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(dir * 0.3 * s, -0.5 * s);
          ctx.quadraticCurveTo(dir * 0.55 * s, -0.9 * s, dir * 0.85 * s, -0.95 * s);
          ctx.moveTo(dir * 0.48 * s, -0.78 * s);
          ctx.lineTo(dir * 0.5 * s, -1.05 * s);
          ctx.stroke();
        }
        ctx.fillStyle = el.color;
      } else {
        for (const dir of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(dir * 0.18 * s, -0.42 * s);
          ctx.lineTo(dir * 0.55 * s, -0.95 * s);
          ctx.lineTo(dir * 0.62 * s, -0.3 * s);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.beginPath();
      ctx.ellipse(0, 0.05 * s, 0.55 * s, 0.6 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = el.pale;
      ctx.beginPath();
      ctx.ellipse(0, 0.38 * s, 0.3 * s, 0.26 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      if (card.art === 'owl') {
        for (const dir of [-1, 1]) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(dir * 0.24 * s, -0.1 * s, 0.19 * s, 0, Math.PI * 2);
          ctx.fill();
        }
        eye(-0.24, -0.1, 0.09);
        eye(0.24, -0.1, 0.09);
        ctx.fillStyle = '#f4b942';
        ctx.beginPath();
        ctx.moveTo(-0.1 * s, 0.14 * s);
        ctx.lineTo(0.1 * s, 0.14 * s);
        ctx.lineTo(0, 0.3 * s);
        ctx.closePath();
        ctx.fill();
      } else {
        eye(-0.22, -0.08, 0.08);
        eye(0.22, -0.08, 0.08);
      }
      if (card.art === 'sprite') {
        drawElementIcon(ctx, 2, 0, -0.72 * s, 0.22 * s, el.deep);
      }
      break;
    case 'crane': case 'otter':
      ctx.beginPath();
      ctx.ellipse(-0.1 * s, 0.25 * s, 0.62 * s, 0.36 * s, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = el.color;
      ctx.lineWidth = 0.2 * s;
      ctx.beginPath();
      ctx.moveTo(0.35 * s, 0.1 * s);
      ctx.quadraticCurveTo(0.75 * s, -0.35 * s, 0.62 * s, -0.68 * s);
      ctx.stroke();
      ctx.fillStyle = el.color;
      ctx.beginPath();
      ctx.arc(0.62 * s, -0.72 * s, 0.2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f4b942';
      ctx.beginPath();
      ctx.moveTo(0.78 * s, -0.72 * s);
      ctx.lineTo(1.05 * s, -0.62 * s);
      ctx.lineTo(0.76 * s, -0.56 * s);
      ctx.closePath();
      ctx.fill();
      eye(0.66, -0.78, 0.05);
      break;
    case 'jelly':
      ctx.beginPath();
      ctx.arc(0, -0.05 * s, 0.58 * s, Math.PI, 0);
      ctx.quadraticCurveTo(0, 0.22 * s, -0.58 * s, -0.05 * s);
      ctx.fill();
      ctx.strokeStyle = el.color;
      ctx.lineWidth = 0.1 * s;
      for (const fx of [-0.38, -0.13, 0.13, 0.38]) {
        ctx.beginPath();
        ctx.moveTo(fx * s, 0.12 * s);
        ctx.quadraticCurveTo((fx + 0.14) * s, 0.45 * s, fx * s, 0.78 * s);
        ctx.stroke();
      }
      eye(-0.2, -0.28, 0.07);
      eye(0.2, -0.28, 0.07);
      break;
    case 'frog':
      ctx.beginPath();
      ctx.ellipse(0, 0.22 * s, 0.62 * s, 0.48 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(dir * 0.34 * s, -0.32 * s, 0.2 * s, 0, Math.PI * 2);
        ctx.fill();
        eye(dir * 0.34, -0.36, 0.09);
      }
      ctx.strokeStyle = el.deep;
      ctx.lineWidth = 0.07 * s;
      ctx.beginPath();
      ctx.arc(0, 0.22 * s, 0.34 * s, 0.25 * Math.PI, 0.75 * Math.PI);
      ctx.stroke();
      break;
    case 'whale':
      ctx.beginPath();
      ctx.moveTo(-0.85 * s, 0.1 * s);
      ctx.quadraticCurveTo(-0.3 * s, -0.62 * s, 0.45 * s, -0.42 * s);
      ctx.quadraticCurveTo(0.95 * s, -0.2 * s, 0.85 * s, 0.28 * s);
      ctx.quadraticCurveTo(0.2 * s, 0.66 * s, -0.5 * s, 0.48 * s);
      ctx.quadraticCurveTo(-0.9 * s, 0.38 * s, -0.85 * s, 0.1 * s);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-0.82 * s, 0.08 * s);
      ctx.lineTo(-1.02 * s, -0.42 * s);
      ctx.lineTo(-0.58 * s, -0.28 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = el.deep;
      ctx.lineWidth = 0.07 * s;
      ctx.beginPath();
      ctx.arc(0.45 * s, 0.18 * s, 0.3 * s, 0.15 * Math.PI, 0.75 * Math.PI);
      ctx.stroke();
      eye(0.58, -0.08, 0.07);
      break;
    case 'dragon':
      // Wing, horns and a spined back: a dragon, never a fish.
      ctx.beginPath();
      ctx.moveTo(-0.25 * s, -0.3 * s);
      ctx.quadraticCurveTo(-0.75 * s, -1.0 * s, -0.15 * s, -0.95 * s);
      ctx.quadraticCurveTo(-0.35 * s, -0.62 * s, 0.05 * s, -0.55 * s);
      ctx.quadraticCurveTo(-0.05 * s, -0.35 * s, 0.22 * s, -0.42 * s);
      ctx.closePath();
      ctx.fillStyle = el.deep;
      ctx.fill();
      ctx.fillStyle = el.color;
      ctx.beginPath();
      ctx.moveTo(-0.85 * s, 0.25 * s);
      ctx.quadraticCurveTo(-0.35 * s, -0.45 * s, 0.4 * s, -0.38 * s);
      ctx.quadraticCurveTo(0.92 * s, -0.3 * s, 0.9 * s, 0.12 * s);
      ctx.quadraticCurveTo(0.88 * s, 0.42 * s, 0.45 * s, 0.45 * s);
      ctx.quadraticCurveTo(-0.2 * s, 0.7 * s, -0.85 * s, 0.25 * s);
      ctx.fill();
      for (const fx of [-0.55, -0.25, 0.05]) {
        ctx.beginPath();
        ctx.moveTo(fx * s, -0.34 * s);
        ctx.lineTo((fx + 0.13) * s, -0.68 * s);
        ctx.lineTo((fx + 0.27) * s, -0.3 * s);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = '#fdf6e3';
      ctx.lineWidth = 0.1 * s;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo((0.62 + dir * 0.12) * s, -0.38 * s);
        ctx.quadraticCurveTo((0.72 + dir * 0.16) * s, -0.72 * s, (0.55 + dir * 0.2) * s, -0.92 * s);
        ctx.stroke();
      }
      ctx.fillStyle = '#fdf6e3';
      ctx.beginPath();
      ctx.moveTo(0.68 * s, 0.34 * s);
      ctx.lineTo(0.78 * s, 0.55 * s);
      ctx.lineTo(0.86 * s, 0.32 * s);
      ctx.closePath();
      ctx.fill();
      eye(0.62, -0.14, 0.08);
      break;
    case 'root':
      ctx.fillRect(-0.16 * s, -0.1 * s, 0.32 * s, 0.85 * s);
      ctx.strokeStyle = el.color;
      ctx.lineWidth = 0.16 * s;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, -0.25 * s);
        ctx.quadraticCurveTo(dir * 0.55 * s, -0.55 * s, dir * 0.8 * s, -0.95 * s);
        ctx.stroke();
      }
      ctx.fillStyle = el.color;
      for (const [lx, ly] of [[-0.8, -0.95], [0.8, -0.95], [0, -0.85], [-0.45, -0.7], [0.45, -0.7]]) {
        ctx.beginPath();
        ctx.arc(lx * s, ly * s, 0.24 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      eye(-0.08, 0.28, 0.05);
      eye(0.08, 0.28, 0.05);
      break;
    default:
      ctx.beginPath();
      ctx.arc(0, 0, 0.55 * s, 0, Math.PI * 2);
      ctx.fill();
      eye(-0.2, -0.1);
      eye(0.2, -0.1);
  }
  ctx.restore();
}
