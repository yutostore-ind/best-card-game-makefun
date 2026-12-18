// Emberfall Duels entry: input (mouse + keyboard), screen flow, event juice.
// Screenshot modes (?shot=title|table|win|loss) render real game states so the
// maker's screenshots are honest renders of this exact code.

import { newGame, startRound, playCard, endPlayerTurn } from './engine.js';
import { makeCard } from './cards.js';
import { renderTable, renderTitle, renderEnd, floatText } from './render.js';
import { sfx, toggleMute, isMuted } from './audio.js';

const root = document.getElementById('app');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261218;

let state = newGame(seed);
let ui = freshUi();
let screen = 'title';

function freshUi() {
  return { selected: null, busy: false, muted: isMuted(), message: '', flash: new Set(), shake: new Set(), confettiDone: false };
}

function draw() {
  ui.muted = isMuted();
  if (screen === 'title') renderTitle(root, ui);
  else if (screen === 'over') renderEnd(root, state, ui);
  else renderTable(root, state, ui);
  bind();
  const status = document.getElementById('status');
  if (status) status.textContent = screen === 'table'
    ? `Round ${state.round}. You ${state.player.life} life, rival ${state.rival.life} life. ${ui.message}`
    : screen;
}

function startDuel() {
  state = newGame(seed + Math.floor(Math.random() * 0) + (ui.rematches || 0) * 7919);
  ui = { ...freshUi(), rematches: ui.rematches || 0 };
  screen = 'table';
  startRound(state);
  ui.message = 'Your move: click a glowing card, then a lane. Spells cast at once.';
  sfx.turn();
  draw();
}

function applyEvents(events) {
  ui.flash = new Set(events.filter((e) => e.type === 'summon').map((e) => e.card.uid));
  ui.shake = new Set(events.filter((e) => e.type === 'hit').map((e) => `${e.side}:${e.lane}`));
  draw();
  for (const e of events) {
    if (e.type === 'hit') { floatText(root, e.side, e.lane, `-${e.amount}`); sfx.hit(); }
    if (e.type === 'heroHit') { floatText(root, e.side, -1, `-${e.amount}`); sfx.heroHit(); }
    if (e.type === 'death') { floatText(root, e.side, e.lane, '✕', 'info'); sfx.death(); }
    if (e.type === 'bloom') { floatText(root, e.side, e.lane, '+1 ♥', 'heal'); sfx.bloom(); }
    if (e.type === 'summon') sfx.summon();
    if (e.type === 'spell') sfx.spell();
  }
  if (state.winner) {
    screen = 'over';
    setTimeout(() => { draw(); (state.winner === 'player' ? sfx.win : sfx.lose)(); }, 650);
  }
}

function chooseCard(uid) {
  if (screen !== 'table' || ui.busy || state.phase !== 'play') return;
  const card = state.player.hand.find((c) => c.uid === uid);
  if (!card) return;
  if (card.cost > state.player.energy) {
    ui.message = `${card.name} costs ${card.cost} energy — you have ${state.player.energy}.`;
    draw(); return;
  }
  if (card.kind === 'spell') {
    ui.selected = null;
    const events = playCard(state, 'player', uid);
    ui.message = `You cast ${card.name}.`;
    applyEvents(events);
    return;
  }
  ui.selected = ui.selected && ui.selected.uid === uid ? null : card;
  ui.message = ui.selected ? `${card.name}: pick a glowing lane (Q / W / E).` : 'Selection cleared.';
  sfx.select();
  draw();
}

function chooseLane(lane) {
  if (!ui.selected || ui.busy) return;
  const card = ui.selected;
  if (state.player.lanes[lane]) { ui.message = `Lane ${lane + 1} is occupied.`; draw(); return; }
  ui.selected = null;
  const events = playCard(state, 'player', card.uid, lane);
  ui.message = `${card.name} takes lane ${lane + 1}${card.fresh ? ' — it attacks next round' : ''}.`;
  applyEvents(events);
}

function endTurn() {
  if (screen !== 'table' || ui.busy || state.phase !== 'play') return;
  ui.busy = true; ui.selected = null;
  ui.message = 'Combat! Then the Rival Seer answers…';
  draw();
  setTimeout(() => {
    const events = endPlayerTurn(state);
    ui.busy = false;
    if (!state.winner) {
      ui.message = `Round ${state.round}. Rival intent: ${state.intent.label}.`;
      sfx.turn();
    }
    applyEvents(events);
  }, 420);
}

function bind() {
  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
  on('btn-start', startDuel);
  on('btn-again', () => { ui.rematches = (ui.rematches || 0) + 1; startDuel(); });
  on('btn-end', endTurn);
  on('btn-restart', () => { ui.rematches = (ui.rematches || 0) + 1; startDuel(); });
  on('btn-mute', () => { toggleMute(); draw(); });
  on('btn-help', () => { screen = 'title'; draw(); });
  root.querySelectorAll('.player-hand .card').forEach((el) =>
    el.addEventListener('click', () => chooseCard(Number(el.dataset.uid))));
  root.querySelectorAll('.lane-slot.targetable').forEach((el) =>
    el.addEventListener('click', () => chooseLane(Number(el.dataset.lane))));
}

document.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'm') { toggleMute(); draw(); return; }
  if (screen === 'title' && (k === 'enter' || k === ' ')) { e.preventDefault(); startDuel(); return; }
  if (screen === 'over' && k === 'enter') { ui.rematches = (ui.rematches || 0) + 1; startDuel(); return; }
  if (screen !== 'table') return;
  if (k >= '1' && k <= '7') {
    const card = state.player.hand[Number(k) - 1];
    if (card) chooseCard(card.uid);
  } else if (k === 'q') chooseLane(0);
  else if (k === 'w') chooseLane(1);
  else if (k === 'e') chooseLane(2);
  else if (k === 'enter') endTurn();
  else if (k === 'escape') { ui.selected = null; draw(); }
});

// ---- deterministic screenshot states: real states, built through the engine ----
function shotState(kind) {
  state = newGame(4242);
  ui = freshUi();
  if (kind === 'title') { screen = 'title'; draw(); return; }
  startRound(state);
  const place = (side, lane, id, hp) => {
    const c = makeCard(id); c.fresh = false; if (hp) c.curHp = hp;
    state[side].lanes[lane] = c;
  };
  if (kind === 'table') {
    state.round = 4;
    state.player.life = 14; state.player.shield = 3;
    state.player.maxEnergy = 5; state.player.energy = 4;
    state.rival.life = 11; state.rival.maxEnergy = 5; state.rival.energy = 5;
    place('rival', 0, 'reef-serpent', 4);
    place('rival', 1, 'ash-knight');
    place('player', 0, 'tide-warden', 2);
    place('player', 1, 'thorn-wolf');
    place('player', 2, 'sprout-sprite');
    state.player.hand = ['magma-brute', 'ember-volley', 'second-wind', 'gale-sprite', 'rain-mend'].map(makeCard);
    state.rival.hand = ['sky-lancer', 'mist-veil', 'oak-elder', 'cinder-imp'].map(makeCard);
    state.intent = { label: 'leads storm (Sky Lancer) into lane 3', suit: 'storm', lane: 2 };
    ui.message = 'Your move: the Sky Lancer is coming for lane 3 — guard it, volley it, or race it.';
    screen = 'table';
  } else {
    state.round = 7;
    if (kind === 'win') { state.player.life = 9; state.rival.life = 0; state.winner = 'player'; }
    else { state.player.life = 0; state.rival.life = 6; state.winner = 'rival'; }
    state.phase = 'over';
    screen = 'over';
  }
  draw();
}

const shot = params.get('shot');
if (shot) { document.body.classList.add('no-anim'); shotState(shot); }
else draw();
