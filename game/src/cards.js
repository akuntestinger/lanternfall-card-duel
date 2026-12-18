// Card pool: 18 original river spirits, three elements, three keywords, three rarities.
export const ELEMENTS = {
  ember:   { name: 'Ember',   glyph: '▲', color: '#ff7a3c', deep: '#8a2f12', soft: '#ffe3d3' },
  tide:    { name: 'Tide',    glyph: '●', color: '#22b8cf', deep: '#0b5a6e', soft: '#d8f4f8' },
  verdant: { name: 'Verdant', glyph: '◆', color: '#51cf66', deep: '#1e6b34', soft: '#ddf5e2' },
};
export const ELEMENT_ORDER = ['ember', 'tide', 'verdant'];

export const KEYWORDS = {
  shield: { label: 'SHIELD', text: 'Blocks 2 Gate damage from its current' },
  surge:  { label: 'SURGE',  text: '+2 power into a current the foe leads' },
  anchor: { label: 'ANCHOR', text: '+1 power to each lane-mate' },
  none:   { label: '',       text: 'A steady spirit of the river' },
};

// form drives the procedural spirit portrait in art.js; rarity is shown on the card frame.
export const SPIRITS = [
  { id: 'cinder-moth',    name: 'Cinder Moth',    element: 'ember',   power: 2, cost: 1, keyword: 'surge',  form: 'moth',   rarity: 'common' },
  { id: 'ember-koi',      name: 'Ember Koi',      element: 'ember',   power: 3, cost: 1, keyword: 'none',   form: 'fish',   rarity: 'common' },
  { id: 'coalback-turtle',name: 'Coalback Turtle',element: 'ember',   power: 2, cost: 2, keyword: 'shield', form: 'turtle', rarity: 'common' },
  { id: 'spark-fox',      name: 'Spark Fox',      element: 'ember',   power: 5, cost: 3, keyword: 'surge',  form: 'fox',    rarity: 'rare' },
  { id: 'kiln-crane',     name: 'Kiln Crane',     element: 'ember',   power: 4, cost: 3, keyword: 'anchor', form: 'crane',  rarity: 'rare' },
  { id: 'ashen-dragon',   name: 'Ashen Dragon',   element: 'ember',   power: 7, cost: 4, keyword: 'none',   form: 'dragon', rarity: 'legend' },
  { id: 'ripple-frog',    name: 'Ripple Frog',    element: 'tide',    power: 2, cost: 1, keyword: 'anchor', form: 'frog',   rarity: 'common' },
  { id: 'storm-eel',      name: 'Storm Eel',      element: 'tide',    power: 4, cost: 3, keyword: 'surge',  form: 'eel',    rarity: 'rare' },
  { id: 'moon-jelly',     name: 'Moon Jelly',     element: 'tide',    power: 3, cost: 2, keyword: 'shield', form: 'jelly',  rarity: 'common' },
  { id: 'tide-serpent',   name: 'Tide Serpent',   element: 'tide',    power: 5, cost: 3, keyword: 'surge',  form: 'serpent',rarity: 'rare' },
  { id: 'harbor-whale',   name: 'Harbor Whale',   element: 'tide',    power: 6, cost: 4, keyword: 'shield', form: 'whale',  rarity: 'legend' },
  { id: 'lantern-crab',   name: 'Lantern Crab',   element: 'tide',    power: 3, cost: 2, keyword: 'anchor', form: 'crab',   rarity: 'common' },
  { id: 'moss-sprite',    name: 'Moss Sprite',    element: 'verdant', power: 3, cost: 2, keyword: 'anchor', form: 'sprite', rarity: 'common' },
  { id: 'fern-deer',      name: 'Fern Deer',      element: 'verdant', power: 3, cost: 2, keyword: 'none',   form: 'deer',   rarity: 'common' },
  { id: 'bamboo-panda',   name: 'Bamboo Panda',   element: 'verdant', power: 4, cost: 3, keyword: 'shield', form: 'panda',  rarity: 'rare' },
  { id: 'thorn-owl',      name: 'Thorn Owl',      element: 'verdant', power: 4, cost: 2, keyword: 'surge',  form: 'owl',    rarity: 'rare' },
  { id: 'jade-beetle',    name: 'Jade Beetle',    element: 'verdant', power: 5, cost: 3, keyword: 'shield', form: 'beetle', rarity: 'rare' },
  { id: 'old-rootkeeper', name: 'Old Rootkeeper', element: 'verdant', power: 6, cost: 4, keyword: 'anchor', form: 'tree',   rarity: 'legend' },
];

export const spiritById = (id) => SPIRITS.find((s) => s.id === id);

// Two copies of every spirit: a 36-card deck where pairs can light a Lantern Pair combo.
export function buildDeck(rng) {
  const deck = [];
  for (const spirit of SPIRITS) deck.push(spirit.id, spirit.id);
  return shuffle(deck, rng);
}

export function shuffle(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Deterministic RNG so screenshot states and rematches can be seeded.
export function seededRng(seed) {
  let t = (seed >>> 0) || 1;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
