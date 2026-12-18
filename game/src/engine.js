// Emberfall Duels rules engine: pure state transitions, no DOM.
// Two heroes at 20 life, three lanes, energy that grows by one each round.
// Creatures fight the creature opposite them, or the hero if the lane is open.
// Guard creatures in a row must be struck before the hero behind them.
// The rival's hand is face-up (the Seer's Table): every turn is a counter-pick.

import { buildDeck, seededRng } from './cards.js';

export const LANES = 3;
export const START_LIFE = 20;

export function newGame(seed = Date.now() % 100000) {
  const rng = seededRng(seed);
  const mk = () => ({
    life: START_LIFE, shield: 0, energy: 0, maxEnergy: 0,
    deck: buildDeck(rng), hand: [], lanes: [null, null, null],
  });
  const state = {
    seed, rng, round: 0, turn: 'player', phase: 'title',
    player: mk(), rival: mk(), log: [], winner: null, intent: null,
  };
  drawCards(state, 'player', 4);
  drawCards(state, 'rival', 4);
  return state;
}

export function drawCards(state, side, n) {
  const p = state[side];
  for (let i = 0; i < n; i++) {
    if (p.deck.length === 0) { hurtHero(state, side, 1, 'fatigue'); continue; }
    if (p.hand.length < 7) p.hand.push(p.deck.pop());
  }
}

export function startRound(state) {
  state.round += 1;
  for (const side of ['player', 'rival']) {
    const p = state[side];
    p.maxEnergy = Math.min(6, state.round + 1);
    p.energy = p.maxEnergy;
    for (const c of p.lanes) if (c) c.fresh = false;
  }
  state.turn = 'player';
  state.phase = 'play';
  drawCards(state, 'player', 1);
  state.intent = planRivalIntent(state);
  log(state, `Round ${state.round}. The rival telegraphs: ${state.intent.label}.`);
  return state;
}

export function canPlay(state, side, card) {
  return state.phase === 'play' && state[side].energy >= card.cost;
}

// Play a card from hand. lane is required for creatures, ignored for spells.
// Returns an event list the renderer turns into animation + sound.
export function playCard(state, side, uid, lane = -1) {
  const events = [];
  const p = state[side];
  const foe = state[side === 'player' ? 'rival' : 'player'];
  const idx = p.hand.findIndex((c) => c.uid === uid);
  if (idx < 0) return events;
  const card = p.hand[idx];
  if (!canPlay(state, side, card)) return events;
  if (card.kind === 'creature' && (lane < 0 || lane >= LANES || p.lanes[lane])) return events;
  p.hand.splice(idx, 1);
  p.energy -= card.cost;
  if (card.kind === 'creature') {
    card.fresh = true;
    p.lanes[lane] = card;
    events.push({ type: 'summon', side, lane, card });
    if (card.ability === 'spark1') events.push(...spark(state, side, 1));
  } else {
    events.push({ type: 'spell', side, card });
    events.push(...resolveSpell(state, side, card));
  }
  checkWinner(state);
  return events;
}

function spark(state, side, n) {
  const foeSide = side === 'player' ? 'rival' : 'player';
  const foe = state[foeSide];
  // Spark zaps the weakest enemy creature, else the hero: readable, counterable.
  let best = -1;
  foe.lanes.forEach((c, i) => { if (c && (best < 0 || c.curHp < foe.lanes[best].curHp)) best = i; });
  if (best >= 0) return damageCreature(state, foeSide, best, n);
  hurtHero(state, foeSide, n, 'spark');
  return [{ type: 'heroHit', side: foeSide, amount: n }];
}

function resolveSpell(state, side, card) {
  const p = state[side];
  const foeSide = side === 'player' ? 'rival' : 'player';
  const events = [];
  switch (card.ability) {
    case 'volley':
      for (let i = 0; i < LANES; i++) if (state[foeSide].lanes[i]) events.push(...damageCreature(state, foeSide, i, 2));
      break;
    case 'draw2': drawCards(state, side, 2); break;
    case 'shield3': p.shield += 3; break;
    case 'mend4': p.life = Math.min(START_LIFE, p.life + 4); break;
    case 'surge': p.energy += 1; drawCards(state, side, 1); break;
  }
  return events;
}

export function damageCreature(state, side, lane, n, pierce = false) {
  const p = state[side];
  const c = p.lanes[lane];
  if (!c) return [];
  c.curHp -= n;
  const events = [{ type: 'hit', side, lane, amount: n }];
  if (c.curHp <= 0) {
    const overflow = pierce ? -c.curHp : 0;
    p.lanes[lane] = null;
    events.push({ type: 'death', side, lane, card: c });
    if (overflow > 0) { hurtHero(state, side, overflow, 'pierce'); events.push({ type: 'heroHit', side, amount: overflow }); }
  }
  return events;
}

export function hurtHero(state, side, n, why = '') {
  const p = state[side];
  const absorbed = Math.min(p.shield, n);
  p.shield -= absorbed;
  p.life -= (n - absorbed);
  if (why) log(state, `${side === 'player' ? 'You take' : 'Rival takes'} ${n - absorbed} (${why}).`);
}

function guardLane(state, side) {
  return state[side].lanes.findIndex((c) => c && c.ability === 'guard');
}

// Combat: each ready creature strikes across its lane. Simultaneous per lane,
// so trades are honest; Bloom heals if the creature is still standing after.
export function resolveCombat(state, side) {
  const events = [];
  const foeSide = side === 'player' ? 'rival' : 'player';
  const mine = state[side];
  for (let lane = 0; lane < LANES; lane++) {
    const c = mine.lanes[lane];
    if (!c || c.fresh) continue;
    const target = state[foeSide].lanes[lane];
    if (target) {
      events.push({ type: 'attack', side, lane });
      events.push(...damageCreature(state, foeSide, lane, c.curAtk, c.ability === 'pierce'));
      if (state[foeSide].lanes[lane] === target && target.curHp > 0 && mine.lanes[lane] === c) {
        events.push(...damageCreature(state, side, lane, target.curAtk, false));
      }
    } else {
      const g = guardLane(state, foeSide);
      events.push({ type: 'attack', side, lane });
      if (g >= 0) events.push(...damageCreature(state, foeSide, g, c.curAtk, c.ability === 'pierce'));
      else { hurtHero(state, foeSide, c.curAtk, c.name); events.push({ type: 'heroHit', side: foeSide, amount: c.curAtk }); }
    }
    if (mine.lanes[lane] === c && c.ability === 'bloom') {
      mine.life = Math.min(START_LIFE, mine.life + 1);
      events.push({ type: 'bloom', side, lane });
    }
    checkWinner(state);
    if (state.winner) break;
  }
  return events;
}

// The rival telegraphs its plan before you move: which suit it leads with and
// which lane it wants. You see its whole hand, so the counter is yours to find.
export function planRivalIntent(state) {
  const r = state.rival;
  const affordable = r.hand.filter((c) => c.cost <= r.maxEnergy + 1);
  const lead = affordable.sort((a, b) => (b.atk + b.hp) - (a.atk + a.hp))[0];
  if (!lead) return { label: 'holds back and draws', suit: null, lane: -1 };
  const open = r.lanes.findIndex((c) => !c);
  return {
    label: `leads ${lead.suit} (${lead.name})${open >= 0 && lead.kind === 'creature' ? ` into lane ${open + 1}` : ''}`,
    suit: lead.suit, lane: open, cardUid: lead.uid,
  };
}

// Rival AI: greedy but legible. Plays its telegraphed lead first, then any
// affordable card that improves its board, preferring lanes where it trades up.
export function rivalTurn(state) {
  const events = [];
  const r = state.rival;
  drawCards(state, 'rival', 1);
  let guard = 0;
  while (guard++ < 8) {
    const options = r.hand.filter((c) => c.cost <= r.energy);
    if (!options.length) break;
    options.sort((a, b) => scoreCard(state, b) - scoreCard(state, a));
    const card = options[0];
    if (card.kind === 'creature') {
      const lane = bestLaneFor(state, card);
      if (lane < 0) { r.hand = r.hand.filter((c) => c !== card); r.hand.push(card); break; }
      events.push(...playCard(state, 'rival', card.uid, lane));
    } else {
      if (card.ability === 'mend4' && r.life > 14) break;
      if (card.ability === 'volley' && !state.player.lanes.some(Boolean)) break;
      events.push(...playCard(state, 'rival', card.uid));
    }
    if (state.winner) return events;
  }
  events.push(...resolveCombat(state, 'rival'));
  return events;
}

function scoreCard(state, card) {
  let s = card.atk * 2 + card.hp - card.cost;
  if (card.ability === 'guard') s += 2;
  if (card.ability === 'volley') s += state.player.lanes.filter(Boolean).length * 2;
  if (card.ability === 'draw2') s += 1;
  if (state.intent && card.uid === state.intent.cardUid) s += 5; // honour the telegraph
  return s;
}

function bestLaneFor(state, card) {
  let best = -1, bestScore = -Infinity;
  for (let lane = 0; lane < LANES; lane++) {
    if (state.rival.lanes[lane]) continue;
    const foe = state.player.lanes[lane];
    let s = 0;
    if (!foe) s += 3;                                   // open lane: face damage
    else if (card.atk >= foe.curHp && foe.atk < card.hp) s += 5; // clean trade up
    else if (card.atk >= foe.curHp) s += 2;             // even trade
    else s -= 1;                                        // bounces off
    if (card.ability === 'guard' && foe) s += 1;
    if (s > bestScore) { bestScore = s; best = lane; }
  }
  return best;
}

export function endPlayerTurn(state) {
  const events = resolveCombat(state, 'player');
  if (!state.winner) events.push(...rivalTurn(state));
  if (!state.winner) startRound(state);
  return events;
}

export function checkWinner(state) {
  if (state.winner) return state.winner;
  if (state.rival.life <= 0 && state.player.life <= 0) state.winner = 'draw';
  else if (state.rival.life <= 0) state.winner = 'player';
  else if (state.player.life <= 0) state.winner = 'rival';
  if (state.winner) state.phase = 'over';
  return state.winner;
}

function log(state, msg) {
  state.log.push(msg);
  if (state.log.length > 30) state.log.shift();
}
