// Card definitions for Emberfall Duels: four suits told apart by colour AND shape.
// Ember (triangle, attack), Tide (drop, shield/draw), Grove (leaf, heal/grow),
// Storm (bolt, tempo). Every card is original to this game.

export const SUITS = {
  ember: { name: 'Ember', glyph: '▲', color: '#ff7a45', deep: '#7a2d12' },
  tide:  { name: 'Tide',  glyph: '●', color: '#4fc3e8', deep: '#14506b' },
  grove: { name: 'Grove', glyph: '◆', color: '#8fd45a', deep: '#33581c' },
  storm: { name: 'Storm', glyph: '★', color: '#c99aff', deep: '#4a2a78' },
};

// kind: 'creature' goes to a lane; 'spell' resolves at once.
// ability: guard (must be attacked first in its lane row), pierce (overflow hits hero),
// spark n (damage on play), bloom (heal hero when it survives combat), draw n, shield n,
// mend n (heal hero), surge (gain energy), weaken n (enemy lane creatures lose attack).
export const CARD_POOL = [
  { id: 'cinder-imp',    name: 'Cinder Imp',    suit: 'ember', cost: 1, kind: 'creature', atk: 2, hp: 1, ability: 'spark1',  text: 'Spark 1: deal 1 when played.' },
  { id: 'ash-knight',    name: 'Ash Knight',    suit: 'ember', cost: 2, kind: 'creature', atk: 3, hp: 2, ability: 'pierce',  text: 'Pierce: overflow hits the hero.' },
  { id: 'magma-brute',   name: 'Magma Brute',   suit: 'ember', cost: 3, kind: 'creature', atk: 4, hp: 4, ability: '',        text: 'Slow, enormous, certain.' },
  { id: 'ember-volley',  name: 'Ember Volley',  suit: 'ember', cost: 2, kind: 'spell',    atk: 0, hp: 0, ability: 'volley',  text: 'Deal 2 to every rival creature.' },
  { id: 'tide-warden',   name: 'Tide Warden',   suit: 'tide',  cost: 1, kind: 'creature', atk: 1, hp: 3, ability: 'guard',   text: 'Guard: rivals must strike it first.' },
  { id: 'reef-serpent',  name: 'Reef Serpent',  suit: 'tide',  cost: 3, kind: 'creature', atk: 3, hp: 5, ability: 'guard',   text: 'Guard. The reef remembers.' },
  { id: 'second-wind',   name: 'Second Wind',   suit: 'tide',  cost: 1, kind: 'spell',    atk: 0, hp: 0, ability: 'draw2',   text: 'Draw 2 cards.' },
  { id: 'mist-veil',     name: 'Mist Veil',     suit: 'tide',  cost: 1, kind: 'spell',    atk: 0, hp: 0, ability: 'shield3', text: 'Gain 3 shield.' },
  { id: 'sprout-sprite', name: 'Sprout Sprite', suit: 'grove', cost: 0, kind: 'creature', atk: 1, hp: 1, ability: 'bloom',   text: 'Bloom: heal 1 after it survives combat.' },
  { id: 'oak-elder',     name: 'Oak Elder',     suit: 'grove', cost: 3, kind: 'creature', atk: 2, hp: 6, ability: 'bloom',   text: 'Bloom. Roots before branches.' },
  { id: 'thorn-wolf',    name: 'Thorn Wolf',    suit: 'grove', cost: 2, kind: 'creature', atk: 3, hp: 3, ability: '',        text: 'It hunts in straight lines.' },
  { id: 'rain-mend',     name: 'Rain Mend',     suit: 'grove', cost: 1, kind: 'spell',    atk: 0, hp: 0, ability: 'mend4',   text: 'Heal your hero for 4.' },
  { id: 'gale-sprite',   name: 'Gale Sprite',   suit: 'storm', cost: 1, kind: 'creature', atk: 2, hp: 2, ability: '',        text: 'Here, then elsewhere.' },
  { id: 'storm-herald',  name: 'Storm Herald',  suit: 'storm', cost: 2, kind: 'creature', atk: 2, hp: 3, ability: 'spark1',  text: 'Spark 1: deal 1 when played.' },
  { id: 'sky-lancer',    name: 'Sky Lancer',    suit: 'storm', cost: 3, kind: 'creature', atk: 5, hp: 2, ability: 'pierce',  text: 'Pierce. A spear with weather.' },
  { id: 'tailwind',      name: 'Tailwind',      suit: 'storm', cost: 0, kind: 'spell',    atk: 0, hp: 0, ability: 'surge',   text: 'Gain 1 energy this turn. Draw 1.' },
];

let uid = 0;
export function makeCard(defId) {
  const def = CARD_POOL.find((c) => c.id === defId);
  if (!def) throw new Error(`unknown card ${defId}`);
  return { ...def, uid: ++uid, curHp: def.hp, curAtk: def.atk, fresh: false };
}

export function buildDeck(rng) {
  // Two copies of every card: a 32-card deck where suit combos actually happen.
  const ids = CARD_POOL.flatMap((c) => [c.id, c.id]);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids.map(makeCard);
}

// Deterministic RNG so screenshots and tests are reproducible.
export function seededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
