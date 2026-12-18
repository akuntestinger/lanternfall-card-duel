// Procedural art: every spirit portrait, lantern and Gate is drawn as inline SVG in code.
import { ELEMENTS } from './cards.js';

// Simple bold silhouettes per form, readable at thumbnail size.
const FORMS = {
  moth:   '<ellipse cx="50" cy="52" rx="10" ry="20"/><ellipse cx="28" cy="42" rx="20" ry="12" transform="rotate(-30 28 42)"/><ellipse cx="72" cy="42" rx="20" ry="12" transform="rotate(30 72 42)"/><ellipse cx="32" cy="66" rx="15" ry="9" transform="rotate(25 32 66)"/><ellipse cx="68" cy="66" rx="15" ry="9" transform="rotate(-25 68 66)"/>',
  fish:   '<path d="M12 50 Q42 22 72 50 Q42 78 12 50Z"/><path d="M70 50 L92 32 L88 50 L92 68Z"/><circle cx="30" cy="45" r="4" fill="#12233a"/>',
  turtle: '<ellipse cx="48" cy="56" rx="34" ry="22"/><circle cx="86" cy="48" r="9"/><path d="M24 74 l-8 10 M66 74 l6 10" stroke-width="7" stroke-linecap="round"/><path d="M30 44 Q48 34 66 44 M34 62 Q48 54 62 62" fill="none" stroke="#12233a" stroke-width="3" opacity=".35"/>',
  fox:    '<path d="M22 18 L40 34 Q50 28 60 34 L78 18 L74 52 Q68 80 50 88 Q32 80 26 52Z"/><circle cx="40" cy="54" r="4" fill="#12233a"/><circle cx="60" cy="54" r="4" fill="#12233a"/><path d="M44 72 Q50 76 56 72" fill="none" stroke="#12233a" stroke-width="3" stroke-linecap="round"/>',
  crane:  '<ellipse cx="44" cy="62" rx="28" ry="16"/><path d="M64 54 Q82 40 78 20" fill="none" stroke-width="9" stroke-linecap="round"/><circle cx="78" cy="18" r="8"/><path d="M84 18 L98 22 L84 26Z"/><path d="M36 78 L34 94 M52 78 L54 94" stroke-width="4" stroke-linecap="round"/>',
  dragon: '<path d="M30 84 Q14 60 26 40 L8 26 Q30 22 40 34 Q44 16 64 14 L58 28 Q82 30 88 48 L72 50 Q84 68 70 84 Q50 94 30 84Z"/><path d="M64 14 L76 2 L74 20 M44 20 L36 6 L50 14" fill="none" stroke-width="6" stroke-linecap="round"/><circle cx="68" cy="44" r="4" fill="#12233a"/><path d="M76 58 Q84 60 88 56" fill="none" stroke="#12233a" stroke-width="3" stroke-linecap="round"/>',
  frog:   '<ellipse cx="50" cy="62" rx="34" ry="24"/><circle cx="32" cy="40" r="11"/><circle cx="68" cy="40" r="11"/><circle cx="32" cy="40" r="4" fill="#12233a"/><circle cx="68" cy="40" r="4" fill="#12233a"/><path d="M34 66 Q50 76 66 66" fill="none" stroke="#12233a" stroke-width="3" stroke-linecap="round"/>',
  eel:    '<path d="M8 66 Q30 30 52 56 Q72 80 92 40" fill="none" stroke-width="15" stroke-linecap="round"/><circle cx="88" cy="42" r="4" fill="#12233a"/>',
  jelly:  '<path d="M18 52 Q18 16 50 16 Q82 16 82 52 Q66 62 50 52 Q34 62 18 52Z"/><path d="M30 58 Q26 76 32 90 M50 56 Q46 76 52 92 M70 58 Q66 76 72 90" fill="none" stroke-width="6" stroke-linecap="round"/><circle cx="40" cy="40" r="3.5" fill="#12233a"/><circle cx="60" cy="40" r="3.5" fill="#12233a"/>',
  serpent:'<path d="M12 82 Q40 82 40 60 Q40 40 64 42 Q88 44 84 24" fill="none" stroke-width="15" stroke-linecap="round"/><circle cx="84" cy="22" r="10"/><circle cx="87" cy="20" r="3" fill="#12233a"/>',
  whale:  '<path d="M8 56 Q14 30 48 28 Q82 30 88 50 L96 38 L94 62 Q80 80 44 78 Q14 76 8 56Z"/><circle cx="28" cy="52" r="4" fill="#12233a"/><path d="M40 28 Q44 14 54 12 M52 28 Q58 16 66 16" fill="none" stroke-width="4" stroke-linecap="round"/>',
  crab:   '<ellipse cx="50" cy="58" rx="28" ry="20"/><circle cx="16" cy="34" r="13"/><circle cx="84" cy="34" r="13"/><path d="M24 72 l-14 10 M76 72 l14 10 M28 80 l-8 12 M72 80 l8 12" stroke-width="6" stroke-linecap="round"/><circle cx="41" cy="52" r="3.5" fill="#12233a"/><circle cx="59" cy="52" r="3.5" fill="#12233a"/>',
  sprite: '<circle cx="50" cy="46" r="24"/><path d="M50 22 Q44 6 30 4 Q36 20 50 22 Q64 20 70 4 Q56 6 50 22Z"/><circle cx="41" cy="44" r="4" fill="#12233a"/><circle cx="59" cy="44" r="4" fill="#12233a"/><path d="M42 58 Q50 64 58 58" fill="none" stroke="#12233a" stroke-width="3" stroke-linecap="round"/><path d="M34 84 Q50 74 66 84 L62 96 Q50 90 38 96Z"/>',
  deer:   '<ellipse cx="50" cy="58" rx="24" ry="28"/><path d="M34 36 Q20 20 24 4 M32 26 Q18 24 12 14 M66 36 Q80 20 76 4 M68 26 Q82 24 88 14" fill="none" stroke-width="6" stroke-linecap="round"/><circle cx="41" cy="56" r="4" fill="#12233a"/><circle cx="59" cy="56" r="4" fill="#12233a"/><ellipse cx="50" cy="74" rx="7" ry="5" fill="#12233a"/>',
  panda:  '<circle cx="26" cy="26" r="13"/><circle cx="74" cy="26" r="13"/><circle cx="50" cy="54" r="34" fill="#f4f7f2"/><ellipse cx="37" cy="50" rx="8" ry="11" transform="rotate(-18 37 50)"/><ellipse cx="63" cy="50" rx="8" ry="11" transform="rotate(18 63 50)"/><circle cx="38" cy="49" r="3" fill="#fff"/><circle cx="62" cy="49" r="3" fill="#fff"/><ellipse cx="50" cy="66" rx="6" ry="4.5"/>',
  owl:    '<ellipse cx="50" cy="54" rx="30" ry="38"/><path d="M26 30 L36 16 L44 28 M74 30 L64 16 L56 28"/><circle cx="38" cy="46" r="10" fill="#fff"/><circle cx="62" cy="46" r="10" fill="#fff"/><circle cx="38" cy="46" r="4.5" fill="#12233a"/><circle cx="62" cy="46" r="4.5" fill="#12233a"/><path d="M44 60 L56 60 L50 68Z" fill="#ffb020"/>',
  beetle: '<ellipse cx="50" cy="58" rx="28" ry="34"/><path d="M50 26 L50 92" stroke="#12233a" stroke-width="4" opacity=".4"/><circle cx="50" cy="22" r="10"/><path d="M24 44 L8 34 M22 64 L6 64 M26 82 L12 92 M76 44 L92 34 M78 64 L94 64 M74 82 L88 92" stroke-width="6" stroke-linecap="round"/>',
  tree:   '<path d="M42 96 L46 58 L54 58 L58 96Z"/><circle cx="50" cy="36" r="28"/><circle cx="28" cy="50" r="16"/><circle cx="72" cy="50" r="16"/><circle cx="42" cy="40" r="3.5" fill="#12233a"/><circle cx="58" cy="40" r="3.5" fill="#12233a"/><path d="M42 52 Q50 57 58 52" fill="none" stroke="#12233a" stroke-width="3" stroke-linecap="round"/>',
};

export function spiritPortrait(card) {
  const el = ELEMENTS[card.element];
  return `<svg viewBox="0 0 100 100" class="portrait" aria-hidden="true">
    <rect width="100" height="100" fill="${el.soft}"/>
    <circle cx="50" cy="52" r="40" fill="${el.color}" opacity=".28"/>
    <g fill="${el.deep}" stroke="${el.deep}">${FORMS[card.form] || FORMS.fish}</g>
  </svg>`;
}

export function lanternSvg(x, y, scale = 1, lit = true) {
  return `<g transform="translate(${x} ${y}) scale(${scale})" opacity="${lit ? 1 : 0.35}">
    ${lit ? '<circle r="26" fill="#ffb020" opacity=".22"/>' : ''}
    <rect x="-9" y="-14" width="18" height="28" rx="8" fill="${lit ? '#ffb020' : '#5a6b84'}"/>
    <rect x="-9" y="-14" width="18" height="28" rx="8" fill="none" stroke="#7a4a12" stroke-width="2"/>
    <path d="M-9 -5 H9 M-9 5 H9" stroke="#7a4a12" stroke-width="1.6"/>
    <rect x="-5" y="-19" width="10" height="5" fill="#7a4a12"/><rect x="-5" y="14" width="10" height="5" fill="#7a4a12"/>
  </g>`;
}

// The river-at-night backdrop: moon, torii Gate, floating lanterns, layered water.
export function riverBackdrop() {
  const lanterns = [
    [90, 70, 1], [230, 46, .7], [420, 64, .9], [640, 40, .65], [850, 62, .95], [1060, 48, .75], [1190, 84, 1],
    [160, 640, .8], [360, 672, .6], [980, 660, .7], [1150, 630, .9],
  ].map(([x, y, s]) => lanternSvg(x, y, s)).join('');
  return `<svg class="backdrop" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0a1830"/><stop offset=".62" stop-color="#10294d"/><stop offset="1" stop-color="#0d3a4a"/>
    </linearGradient></defs>
    <rect width="1280" height="720" fill="url(#sky)"/>
    <circle cx="1130" cy="96" r="44" fill="#f7ead0"/><circle cx="1112" cy="84" r="40" fill="#10294d" opacity=".28"/>
    ${lanterns}
    <path d="M0 560 Q320 530 640 556 T1280 548 V720 H0Z" fill="#0a2c42" opacity=".85"/>
    <path d="M0 620 Q360 592 720 616 T1280 608 V720 H0Z" fill="#072238" opacity=".9"/>
  </svg>`;
}

export function gateSvg(lit) {
  const c = lit ? '#ff8a4c' : '#46586e';
  return `<svg viewBox="0 0 120 110" class="gate-art" aria-hidden="true">
    <path d="M6 22 Q60 8 114 22 L108 36 Q60 24 12 36Z" fill="${c}"/>
    <rect x="24" y="34" width="12" height="70" fill="${c}"/><rect x="84" y="34" width="12" height="70" fill="${c}"/>
    <rect x="18" y="52" width="84" height="9" fill="${c}"/>
    ${lanternSvg(60, 78, 1.15, lit)}
  </svg>`;
}
