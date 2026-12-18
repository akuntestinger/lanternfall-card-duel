// The Lanternfall card pool: eighteen original river spirits in three elements.
// Every card carries a mana cost, a printed power, one element (its suit) and
// at most one keyword. Shield softens a lost lane, Surge rewards answering a
// lane the opponent already leads, and Anchor strengthens lane-mates.

export const ELEMENTS = [
  { id: 'ember', name: 'Ember', color: '#ff7a4d', deep: '#8f2f16', pale: '#ffd9c4', icon: 'flame' },
  { id: 'tide', name: 'Tide', color: '#2fd4c4', deep: '#0c5a63', pale: '#c8f6f0', icon: 'drop' },
  { id: 'verdant', name: 'Verdant', color: '#8ee06a', deep: '#2c611e', pale: '#e2f7cf', icon: 'leaf' },
];

export const KEYWORD_TEXT = {
  shield: 'Shield: block 2 Gate damage from this lane',
  surge: 'Surge: +2 power if the foe leads this lane',
  anchor: 'Anchor: +1 power to each lane-mate',
  none: 'No keyword — honest power',
};

// name, element index, cost, power, keyword, art kind drawn by the renderer
const POOL = [
  ['Cinder Moth', 0, 1, 2, 'surge', 'moth'],
  ['Ember Koi', 0, 2, 3, 'none', 'koi'],
  ['Coalback Turtle', 0, 2, 2, 'shield', 'turtle'],
  ['Spark Fox', 0, 3, 5, 'surge', 'fox'],
  ['Kiln Crane', 0, 3, 4, 'anchor', 'crane'],
  ['Ashen Dragon', 0, 4, 7, 'none', 'dragon'],
  ['Ripple Frog', 1, 1, 2, 'anchor', 'frog'],
  ['Moon Jelly', 1, 2, 3, 'shield', 'jelly'],
  ['Current Otter', 1, 2, 4, 'none', 'otter'],
  ['Tide Serpent', 1, 3, 5, 'surge', 'serpent'],
  ['Harbor Whale', 1, 4, 6, 'shield', 'whale'],
  ['Storm Eel', 1, 3, 4, 'surge', 'eel'],
  ['Moss Sprite', 2, 1, 1, 'anchor', 'sprite'],
  ['Fern Deer', 2, 2, 3, 'none', 'deer'],
  ['Bamboo Panda', 2, 3, 4, 'shield', 'panda'],
  ['Thorn Owl', 2, 2, 4, 'surge', 'owl'],
  ['Old Rootkeeper', 2, 4, 6, 'anchor', 'root'],
  ['Jade Beetle', 2, 1, 3, 'none', 'beetle'],
];

export const CARD_POOL = POOL.map(([name, element, cost, power, keyword, art], index) => ({
  id: index,
  name,
  element,
  cost,
  power,
  keyword,
  art,
}));

let nextInstanceId = 1;

/** A fresh physical copy of a pool card, ready to sit in a hand or a lane. */
export function makeCardInstance(poolIndex) {
  const base = CARD_POOL[poolIndex];
  return { ...base, uid: nextInstanceId++, surged: false, justPlayed: 0 };
}

/** Deterministic shuffle so a seed always deals the same duel. */
export function shuffledDeck(random, copiesPerCard = 2) {
  const deck = [];
  for (let copy = 0; copy < copiesPerCard; copy += 1) {
    for (const card of CARD_POOL) deck.push(makeCardInstance(card.id));
  }
  shuffleInPlace(deck, random);
  return deck;
}

export function shuffleInPlace(cards, random) {
  for (let i = cards.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

/** Small seeded PRNG (mulberry32) shared by dealing, AI ties and screenshots. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function elementOf(card) {
  return ELEMENTS[card.element];
}
