// DOM renderer for Emberfall Duels. Rebuilds the table from state each frame;
// CSS animations (deal, summon pop, hit shake, floaters) carry the feel.

import { SUITS } from './cards.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function cardHtml(card, opts = {}) {
  const suit = SUITS[card.suit];
  const size = opts.size || 'hand';
  const stats = card.kind === 'creature'
    ? `<div class="stats"><span class="atk" title="Attack">⚔ ${card.curAtk}</span><span class="hp ${card.curHp < card.hp ? 'hurt' : ''}" title="Health">♥ ${card.curHp}</span></div>`
    : `<div class="stats spell-tag">✦ SPELL</div>`;
  const ability = card.ability && card.kind === 'creature'
    ? `<div class="ability">${esc(card.ability.replace(/\d/, ' $&').toUpperCase())}</div>` : '';
  return `<div class="card suit-${card.suit} size-${size} ${opts.cls || ''}" data-uid="${card.uid}"
      style="--suit:${suit.color};--deep:${suit.deep}" title="${esc(card.name)} — ${esc(card.text)}">
    <div class="card-top"><span class="cost">${card.cost}</span><span class="suit-glyph">${suit.glyph}</span></div>
    <div class="card-name">${esc(card.name)}</div>
    <div class="card-art">${suit.glyph}</div>
    ${ability}
    <div class="card-text">${esc(card.text)}</div>
    ${stats}
    ${opts.key ? `<div class="key-hint">${opts.key}</div>` : ''}
  </div>`;
}

function heroHtml(side, p, label) {
  const pips = Array.from({ length: p.maxEnergy }, (_, i) =>
    `<span class="pip ${i < p.energy ? 'on' : ''}"></span>`).join('');
  return `<div class="hero hero-${side}" id="hero-${side}">
    <div class="hero-face">${side === 'player' ? '🧙' : '👹'}</div>
    <div class="hero-meta">
      <div class="hero-name">${label}</div>
      <div class="hero-life">♥ ${Math.max(0, p.life)}${p.shield ? ` <span class="shield">🛡 ${p.shield}</span>` : ''}</div>
      <div class="pips" title="Energy">${pips}</div>
    </div>
    <div class="deck-count" title="Cards left in deck">🂠 ${p.deck.length}</div>
  </div>`;
}

function laneRow(state, side, ui) {
  const p = state[side];
  return `<div class="lane-row lane-${side}">` + p.lanes.map((c, i) => {
    const targetable = side === 'player' && ui.selected && ui.selected.kind === 'creature' && !c;
    const flash = c && ui.flash.has(c.uid) ? ' flash-summon' : '';
    const shaking = ui.shake.has(`${side}:${i}`) ? ' shake' : '';
    const inner = c
      ? cardHtml(c, { size: 'lane', cls: (c.fresh ? 'fresh' : 'ready') + flash + shaking })
      : `<div class="empty-slot">${targetable ? `▼ lane ${i + 1} (${'QWE'[i]})` : `lane ${i + 1}`}</div>`;
    return `<div class="lane-slot ${targetable ? 'targetable' : ''}" data-side="${side}" data-lane="${i}">${inner}</div>`;
  }).join('') + `</div>`;
}

export function renderTable(root, state, ui) {
  const rivalHand = state.rival.hand.map((c) => cardHtml(c, { size: 'mini' })).join('');
  const playerHand = state.player.hand.map((c, i) => {
    const playable = c.cost <= state.player.energy && state.phase === 'play';
    const sel = ui.selected && ui.selected.uid === c.uid;
    return cardHtml(c, {
      size: 'hand', key: i + 1,
      cls: `${playable ? 'playable' : 'unplayable'} ${sel ? 'selected' : ''} deal`,
    });
  }).join('');
  const intent = state.intent
    ? `<div class="intent">🔮 Rival intent: <b>${esc(state.intent.label)}</b> — its hand is face-up. Counter it.</div>` : '';
  const logLine = state.log[state.log.length - 1] || '';
  root.innerHTML = `
  <header class="topbar">
    <div class="logo">▲ EMBERFALL <span>DUELS</span></div>
    <div class="round-badge">ROUND ${Math.max(1, state.round)}</div>
    <div class="top-actions">
      <button id="btn-help" class="ghost-btn">? Rules</button>
      <button id="btn-mute" class="ghost-btn">${ui.muted ? '🔇' : '🔊'}</button>
      <button id="btn-restart" class="ghost-btn">↻ Restart</button>
    </div>
  </header>
  <section class="rival-zone">
    ${heroHtml('rival', state.rival, 'RIVAL SEER')}
    <div class="rival-hand-wrap"><div class="zone-label">RIVAL HAND · FACE-UP</div><div class="rival-hand">${rivalHand || '<div class="no-cards">no cards</div>'}</div></div>
  </section>
  ${intent}
  <main class="board">
    ${laneRow(state, 'rival', ui)}
    <div class="vs-line"><span>⚔</span></div>
    ${laneRow(state, 'player', ui)}
  </main>
  <section class="player-zone">
    ${heroHtml('player', state.player, 'YOU')}
    <div class="player-hand">${playerHand || '<div class="no-cards">no cards — end turn to draw</div>'}</div>
    <button id="btn-end" class="end-btn" ${state.phase !== 'play' || ui.busy ? 'disabled' : ''}>
      ${ui.busy ? 'FIGHTING…' : 'END TURN ⏎'}<small>your ready creatures attack</small>
    </button>
  </section>
  <footer class="log-line">${esc(ui.message || logLine)}</footer>
  <div id="floaters"></div>`;
}

export function renderTitle(root, ui) {
  root.innerHTML = `
  <div class="overlay title-screen">
    <div class="title-suits"><span class="ts-ember">▲</span><span class="ts-tide">●</span><span class="ts-grove">◆</span><span class="ts-storm">★</span></div>
    <h1>EMBERFALL<br><span>DUELS</span></h1>
    <p class="tagline">A card duel on the Seer's Table — your rival's hand is face-up,<br>its plan is telegraphed, and every counter is yours to find.</p>
    <div class="title-rules">
      <div><b>♥ 20 life</b><span>Reduce the Rival Seer to zero.</span></div>
      <div><b>3 lanes</b><span>Creatures fight across their lane, or hit the hero.</span></div>
      <div><b>4 suits</b><span>▲ Ember attacks · ● Tide guards · ◆ Grove heals · ★ Storm surges.</span></div>
      <div><b>🔮 Intent</b><span>Read the telegraph. Play the counter.</span></div>
    </div>
    <button id="btn-start" class="big-btn">▶ &nbsp;START DUEL</button>
    <p class="controls-hint">Mouse: click a card, then a lane &nbsp;·&nbsp; Keys: 1–7 select · Q W E lanes · Enter end turn · M mute</p>
  </div>`;
}

export function renderEnd(root, state, ui) {
  const won = state.winner === 'player';
  const draw = state.winner === 'draw';
  root.innerHTML = `
  <div class="overlay end-screen ${won ? 'win' : 'lose'}">
    <div class="end-emblem">${draw ? '⚖' : won ? '🏆' : '💀'}</div>
    <h1>${draw ? 'DRAW' : won ? 'VICTORY!' : 'DEFEAT'}</h1>
    <p class="tagline">${draw
      ? 'Both seers fall together. The table demands a rematch.'
      : won
        ? `The Rival Seer crumbles in round ${state.round}. You finish at ♥ ${Math.max(0, state.player.life)} — the Seer's Table is yours.`
        : `The Rival Seer stands at ♥ ${Math.max(0, state.rival.life)} in round ${state.round}. Read its hand, counter harder.`}</p>
    <div class="end-score">
      <div><span>YOU</span><b>♥ ${Math.max(0, state.player.life)}</b></div>
      <div class="end-vs">—</div>
      <div><span>RIVAL</span><b>♥ ${Math.max(0, state.rival.life)}</b></div>
      <div><span>ROUNDS</span><b>${state.round}</b></div>
    </div>
    <button id="btn-again" class="big-btn">${won ? '▶ &nbsp;DUEL AGAIN' : '↻ &nbsp;REMATCH'}</button>
    <p class="controls-hint">Press Enter for an instant rematch</p>
  </div>
  <div id="floaters"></div>`;
  if (won && !ui.confettiDone) spawnConfetti(root);
}

function spawnConfetti(root) {
  const colors = ['#ff7a45', '#4fc3e8', '#8fd45a', '#c99aff', '#ffd166'];
  const wrap = document.createElement('div');
  wrap.className = 'confetti';
  for (let i = 0; i < 90; i++) {
    const bit = document.createElement('i');
    bit.style.left = `${(i * 37) % 100}%`;
    bit.style.background = colors[i % colors.length];
    bit.style.animationDelay = `${(i % 20) * 0.09}s`;
    bit.style.transform = `rotate(${(i * 53) % 360}deg)`;
    wrap.appendChild(bit);
  }
  root.appendChild(wrap);
}

export function floatText(root, side, lane, text, cls = '') {
  const layer = root.querySelector('#floaters');
  if (!layer) return;
  const anchor = lane >= 0
    ? root.querySelector(`.lane-slot[data-side="${side}"][data-lane="${lane}"]`)
    : root.querySelector(`#hero-${side}`);
  if (!anchor) return;
  const r = anchor.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = `floater ${cls}`;
  el.textContent = text;
  el.style.left = `${r.left + r.width / 2}px`;
  el.style.top = `${r.top + r.height / 3}px`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1300);
}
