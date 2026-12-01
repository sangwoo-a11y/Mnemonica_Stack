'use strict';

/* =========================================================
 * Mnemonica 스택 (Juan Tamariz) — 1번(맨 위)부터 52번까지
 * ========================================================= */
const STACK = [
  '4C', '2H', '7D', '3C', '4H', '6D', 'AS', '5H', '9S', '2S', 'QH', '3D', 'QC',
  '8H', '6S', '5S', '9H', 'KC', '2D', 'JH', '3S', '8S', '6H', '10C', '5D', 'KD',
  '2C', '3H', '8D', '5C', 'KS', 'JD', '8C', '10S', 'KH', 'JC', '7S', '10H', 'AD',
  '4S', '7H', '4D', 'AC', '9C', 'JS', 'QD', '7C', 'QS', '10D', '6C', 'AH', '9D',
];

const SUITS = {
  S: { sym: '♠', name: '스페이드', red: false },
  H: { sym: '♥', name: '하트', red: true },
  D: { sym: '♦', name: '다이아몬드', red: true },
  C: { sym: '♣', name: '클럽', red: false },
};
const SUIT_KEYS = ['S', 'H', 'D', 'C'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const RANK_NAMES = { A: '에이스', J: '잭', Q: '퀸', K: '킹' };
const CHUNKS = [[1, 13], [14, 26], [27, 39], [40, 52]];
const POS = Object.fromEntries(STACK.map((c, i) => [c, i + 1]));

/* ---------- 유틸 ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rankOf = c => c.slice(0, -1);
const suitOf = c => c.slice(-1);
const isRed = c => SUITS[suitOf(c)].red;
const label = c => rankOf(c) + SUITS[suitOf(c)].sym;
const cardName = c => `${SUITS[suitOf(c)].name} ${RANK_NAMES[rankOf(c)] || rankOf(c)}`;
const wrapPos = p => ((((p - 1) % 52) + 52) % 52) + 1;
const cardAt = p => STACK[wrapPos(p) - 1];
const clampPos = n => Math.min(52, Math.max(1, Math.round(n) || 1));
const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const fmtSec = ms => (ms / 1000).toFixed(1) + '초';
const fmtClock = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function labelHTML(c) {
  return `<span class="cl${isRed(c) ? ' red' : ''}" title="${cardName(c)}">${label(c)}</span>`;
}
function cardHTML(c, size = 'md', extra = '') {
  const r = rankOf(c), s = SUITS[suitOf(c)];
  const cls = `card card-${size} ${s.red ? 'red' : 'black'} ${extra}`;
  if (size === 'lg') {
    return `<div class="${cls}" role="img" aria-label="${cardName(c)}">
      <div class="corner tl"><b>${r}</b><i>${s.sym}</i></div>
      <div class="mid"><b>${r}</b><i>${s.sym}</i></div>
      <div class="corner br"><b>${r}</b><i>${s.sym}</i></div></div>`;
  }
  return `<div class="${cls}" role="img" aria-label="${cardName(c)}"><b>${r}</b><i>${s.sym}</i></div>`;
}
const backHTML = (size = 'lg') => `<div class="card card-${size} back" role="img" aria-label="뒷면"></div>`;
const numBox = (p, extra = '') => `<div class="numbox ${extra}" role="img" aria-label="${p}번"><small>#</small>${p}</div>`;
const qBox = () => `<div class="numbox q" aria-label="?">?</div>`;

function parseCard(str) {
  const s = String(str).trim().toUpperCase()
    .replace('♠', 'S').replace('♥', 'H').replace('♦', 'D').replace('♣', 'C').replace(/\s+/g, '');
  const m = s.match(/^(A|K|Q|J|10|T|[2-9])([SHDC])$/);
  if (!m) return null;
  return (m[1] === 'T' ? '10' : m[1]) + m[2];
}

/* ---------- 저장소 (localStorage) ---------- */
const STORE_KEY = 'mnemonica-trainer:v1';
const THEME_KEY = 'mnemonica-trainer:theme';
function loadStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      return { stats: d.stats || {}, memos: d.memos || {} };
    }
  } catch (e) { /* 저장소 사용 불가 */ }
  return { stats: {}, memos: {} };
}
let store = loadStore();
function saveStore() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) { /* 무시 */ }
}
function getStat(c) {
  return store.stats[c] || { seen: 0, correct: 0, box: 0, time: 0, timed: 0 };
}
/** box: 0=미연습, 정답이면 +1(최대 5), 오답이면 1로 리셋. box ≥ 4 = 숙달 */
function record(c, ok, ms) {
  const s = { ...getStat(c) };
  s.seen++;
  if (ok) { s.correct++; s.box = Math.min(5, s.box + 1); } else { s.box = 1; }
  if (ms && ms < 60000) { s.time += ms; s.timed++; }
  s.last = Date.now();
  store.stats[c] = s;
  saveStore();
}
const accOf = s => (s.seen ? s.correct / s.seen : null);
function weakScore(c) {
  const s = getStat(c);
  if (!s.seen) return 0.6;
  return (1 - s.correct / s.seen) + (5 - s.box) * 0.08;
}
function summary() {
  let seen = 0, mastered = 0, tot = 0, cor = 0, time = 0, timed = 0;
  for (const c of STACK) {
    const s = getStat(c);
    if (s.seen) seen++;
    if (s.box >= 4) mastered++;
    tot += s.seen; cor += s.correct; time += s.time; timed += s.timed;
  }
  return { seen, mastered, tot, cor, acc: tot ? cor / tot : null, avg: timed ? time / timed : null };
}

/* ---------- 테마 ---------- */
function applyTheme(t) {
  if (t === 'dark' || t === 'light') document.documentElement.dataset.theme = t;
  else delete document.documentElement.dataset.theme;
}
try { applyTheme(localStorage.getItem(THEME_KEY)); } catch (e) { /* 무시 */ }
$('#themeBtn').addEventListener('click', () => {
  const cur = document.documentElement.dataset.theme
    || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const next = cur === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* 무시 */ }
});

/* ---------- 탭 ---------- */
let currentTab = 'home';
function showTab(name) {
  if (!document.getElementById('tab-' + name)) name = 'home';
  currentTab = name;
  $$('.tabs button').forEach(b => {
    const on = b.dataset.tab === name;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', String(on));
  });
  $$('.panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + name));
  if (name === 'home') renderHome();
  if (name === 'stack') renderStack();
  if (name === 'stats') renderStats();
  try { history.replaceState(null, '', '#' + name); } catch (e) { /* 무시 */ }
  window.scrollTo({ top: 0 });
}
$$('.tabs button').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));

function setView(mode, view) {
  for (const v of ['Setup', 'Trainer', 'Result']) {
    $(`#${mode}${v}`).classList.toggle('hidden', v.toLowerCase() !== view);
  }
}

/* ---------- 범위 선택 ---------- */
const RANGE_OPTS = [
  ['1-52', '전체 (1–52)'], ['1-13', '1–13'], ['14-26', '14–26'], ['27-39', '27–39'],
  ['40-52', '40–52'], ['1-26', '1–26'], ['27-52', '27–52'], ['custom', '직접 지정'],
];
function mountRange(el) {
  el.className = 'range';
  el.innerHTML = `<label>범위 <select>${RANGE_OPTS.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>
    <span class="custom hidden"><input type="number" min="1" max="52" value="1" aria-label="시작 위치"> – <input type="number" min="1" max="52" value="13" aria-label="끝 위치"></span>`;
  const sel = $('select', el), cu = $('.custom', el);
  const [a, b] = $$('input', cu);
  const sync = () => cu.classList.toggle('hidden', sel.value !== 'custom');
  sel.addEventListener('change', sync);
  return {
    get() {
      let f, t;
      if (sel.value === 'custom') { f = clampPos(+a.value); t = clampPos(+b.value); }
      else [f, t] = sel.value.split('-').map(Number);
      if (f > t) [f, t] = [t, f];
      return [f, t];
    },
    set(v) {
      if (RANGE_OPTS.some(o => o[0] === v)) sel.value = v;
      else { const [f, t] = v.split('-'); sel.value = 'custom'; a.value = f; b.value = t; }
      sync();
    },
  };
}
const ranges = {};
$$('[data-range]').forEach(el => { ranges[el.dataset.range] = mountRange(el); });

/* ---------- 카드 선택기 ---------- */
function createPicker(el, onPick) {
  el.innerHTML = `<div class="picker-sel" aria-live="polite"></div>
    <div class="picker-ranks">${RANKS.map(r => `<button type="button" data-r="${r}">${r}</button>`).join('')}</div>
    <div class="picker-suits">${SUIT_KEYS.map(s => `<button type="button" data-s="${s}" class="${SUITS[s].red ? 'red' : ''}" aria-label="${SUITS[s].name}">${SUITS[s].sym}</button>`).join('')}</div>
    <p class="hint">키보드: A · 2–9 · 0(=10) · J · Q · K 와 S · H · D · C</p>`;
  const st = { r: null, s: null, enabled: true };
  const sel = $('.picker-sel', el);
  function update() {
    $$('[data-r]', el).forEach(b => b.classList.toggle('on', b.dataset.r === st.r));
    $$('[data-s]', el).forEach(b => b.classList.toggle('on', b.dataset.s === st.s));
    if (!st.r && !st.s) { sel.textContent = '숫자와 무늬를 고르세요'; return; }
    const r = st.r || '?', s = st.s ? SUITS[st.s].sym : '?';
    sel.innerHTML = `<span class="cl${st.s && SUITS[st.s].red ? ' red' : ''}">${r}${s}</span>`;
  }
  function choose(kind, v) {
    if (!st.enabled) return;
    st[kind] = v;
    update();
    if (st.r && st.s) {
      const code = st.r + st.s;
      st.r = st.s = null;
      update();
      onPick(code);
    }
  }
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.r) choose('r', b.dataset.r);
    else if (b.dataset.s) choose('s', b.dataset.s);
  });
  update();
  const keyMap = { a: 'A', '1': 'A', '0': '10', t: '10', j: 'J', q: 'Q', k: 'K' };
  return {
    key(k) {
      if (!st.enabled || k.length > 1 && k !== 'Backspace' && k !== 'Escape') return false;
      if (k === 'Backspace' || k === 'Escape') { st.r = st.s = null; update(); return true; }
      const lk = k.toLowerCase();
      if (/^[2-9]$/.test(lk)) { choose('r', lk); return true; }
      if (keyMap[lk]) { choose('r', keyMap[lk]); return true; }
      if ('shdc'.includes(lk)) { choose('s', lk.toUpperCase()); return true; }
      return false;
    },
    enable(v) { st.enabled = v; el.classList.toggle('disabled', !v); },
    reset() { st.r = st.s = null; update(); },
  };
}

/* =========================================================
 * 홈
 * ========================================================= */
function statTiles(sm, withAvg) {
  return `<div class="stat-tiles">
    <div class="stat-tile"><span class="num">${sm.mastered}<small> / 52</small></span><span class="lbl">숙달한 카드</span></div>
    <div class="stat-tile"><span class="num">${sm.seen}<small> / 52</small></span><span class="lbl">연습해 본 카드</span></div>
    <div class="stat-tile"><span class="num">${sm.acc === null ? '–' : Math.round(sm.acc * 100) + '<small>%</small>'}</span><span class="lbl">전체 정답률</span></div>
    ${withAvg ? `<div class="stat-tile"><span class="num">${sm.avg === null ? '–' : (sm.avg / 1000).toFixed(1) + '<small>초</small>'}</span><span class="lbl">평균 응답 시간</span></div>` : ''}
  </div>`;
}
function renderHome() {
  const sm = summary();
  $('#homeProgress').innerHTML = statTiles(sm, false) +
    `<div class="bar" title="숙달 ${sm.mastered}/52"><div style="width:${(sm.mastered / 52) * 100}%"></div></div>`;
  $('#homeChunks').innerHTML = CHUNKS.map(([f, t]) => {
    const cs = STACK.slice(f - 1, t);
    const m = cs.filter(c => getStat(c).box >= 4).length;
    return `<div class="chunk">
      <div class="chunk-head"><b>${f}–${t}번</b><span>${m}/13 숙달</span></div>
      <div class="dots">${cs.map((c, i) => `<span class="dot b${getStat(c).box}" title="${f + i}번"></span>`).join('')}</div>
      <button type="button" class="btn small" data-chunk="${f}-${t}">이 구간 플래시카드</button>
    </div>`;
  }).join('');
}
const LANDMARKS = [
  [1, '맨 위 카드 — 여기서 시작'],
  [2, '숫자와 위치가 같아요'],
  [7, '스페이드 에이스'],
  [9, '숫자와 위치가 같아요'],
  [13, '첫 구간의 끝'],
  [26, '정확히 한가운데'],
  [39, '셋째 구간의 끝'],
  [52, '맨 아래 카드'],
];
$('#landmarks').innerHTML = LANDMARKS.map(([p, note]) =>
  `<li><span class="pos">${p}번</span>${labelHTML(STACK[p - 1])}<span class="muted small">${note}</span></li>`).join('');

/* =========================================================
 * 스택 보기
 * ========================================================= */
const stackPeek = new Set();
function stackTarget() {
  const q = $('#stackSearch').value.trim();
  if (!q) return null;
  if (/^\d+$/.test(q)) { const n = +q; return n >= 1 && n <= 52 ? STACK[n - 1] : null; }
  return parseCard(q);
}
function renderStack(scroll = false) {
  const hideC = $('#hideCards').checked, hideP = $('#hidePos').checked;
  const hit = stackTarget();
  $('#stackGrid').innerHTML = CHUNKS.map(([f, t]) => `<div class="chunk-block"><h3>${f}–${t}번</h3><div class="tiles">${
    STACK.slice(f - 1, t).map((c, i) => {
      const p = f + i, peek = stackPeek.has(c), memo = store.memos[c];
      const cls = ['tile', hideC && !peek ? 'mask-card' : '', hideP && !peek ? 'mask-pos' : '', hit === c ? 'hit' : '', memo ? 'has-memo' : ''].join(' ');
      const aria = (hideC && !peek) || (hideP && !peek) ? '가려진 카드, 눌러서 보기' : `${p}번 ${cardName(c)}`;
      return `<button type="button" class="${cls}" data-c="${c}" aria-label="${aria}"><span class="tpos">${p}</span>${cardHTML(c, 'md')}${memo ? `<span class="tmemo">${esc(memo)}</span>` : ''}</button>`;
    }).join('')}</div></div>`).join('');
  if (scroll && hit) {
    const el = $(`.tile[data-c="${hit}"]`);
    if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
}
$('#stackSearch').addEventListener('input', () => renderStack(true));
$('#hideCards').addEventListener('change', () => { stackPeek.clear(); renderStack(); });
$('#hidePos').addEventListener('change', () => { stackPeek.clear(); renderStack(); });
$('#flipAll').addEventListener('click', () => {
  if (stackPeek.size) stackPeek.clear(); else STACK.forEach(c => stackPeek.add(c));
  renderStack();
});
$('#stackGrid').addEventListener('click', e => {
  const t = e.target.closest('.tile');
  if (!t) return;
  const c = t.dataset.c;
  const masked = t.classList.contains('mask-card') || t.classList.contains('mask-pos');
  if (masked) { stackPeek.add(c); renderStack(); }
  else openMemo(c);
});

/* ---------- 메모 ---------- */
let memoCode = null;
function openMemo(c) {
  memoCode = c;
  const p = POS[c];
  $('#memoCard').innerHTML = cardHTML(c, 'md');
  $('#memoPos').textContent = `${p}번`;
  $('#memoName').textContent = cardName(c);
  $('#memoNbr').innerHTML = `이전 ${wrapPos(p - 1)}번 ${labelHTML(cardAt(p - 1))} · 다음 ${wrapPos(p + 1)}번 ${labelHTML(cardAt(p + 1))}`;
  $('#memoText').value = store.memos[c] || '';
  const d = $('#memoDialog');
  d.returnValue = '';
  d.showModal();
  $('#memoText').focus();
}
$('#memoDialog').addEventListener('close', () => {
  if ($('#memoDialog').returnValue === 'save' && memoCode) {
    const v = $('#memoText').value.trim();
    if (v) store.memos[memoCode] = v; else delete store.memos[memoCode];
    saveStore();
    if (currentTab === 'stack') renderStack();
    if (currentTab === 'flash' && fc.active && fc.revealed) flashExtra();
  }
});

/* =========================================================
 * 플래시카드
 * ========================================================= */
const fc = { active: false, lastMissed: [] };
function flashStart(list) {
  let cards;
  if (list) cards = shuffle(list.slice());
  else {
    const [f, t] = ranges.flash.get();
    cards = STACK.slice(f - 1, t);
    const order = $('#flashOrder').value;
    if (order === 'rand') shuffle(cards);
    else if (order === 'weak') cards.sort((a, b) => weakScore(b) - weakScore(a));
  }
  Object.assign(fc, {
    active: true, queue: cards, total: cards.length, done: 0, first: 0,
    missed: new Set(), dir: $('#flashDir').value,
  });
  setView('flash', 'trainer');
  flashNext();
}
function flashNext() {
  if (!fc.queue.length) { flashFinish(); return; }
  fc.cur = fc.queue.shift();
  fc.curDir = fc.dir === 'mix' ? (Math.random() < 0.5 ? 'p2c' : 'c2p') : fc.dir;
  fc.revealed = false;
  fc.t0 = performance.now();
  const c = fc.cur, p = POS[c];
  if (fc.curDir === 'p2c') {
    $('#flashQ').innerHTML = numBox(p);
    $('#flashA').innerHTML = backHTML();
    $('#flashPrompt').textContent = `${p}번 위치의 카드는?`;
  } else {
    $('#flashQ').innerHTML = cardHTML(c, 'lg');
    $('#flashA').innerHTML = qBox();
    $('#flashPrompt').textContent = '이 카드는 몇 번?';
  }
  $('#flashExtra').innerHTML = '';
  $('#flashReveal').classList.remove('hidden');
  $('#flashGrade').classList.add('hidden');
  $('#flashCount').textContent = `${fc.done} / ${fc.total}`;
  $('#flashBar').style.width = `${(fc.done / fc.total) * 100}%`;
}
function flashReveal() {
  if (!fc.active || fc.revealed) return;
  fc.revealed = true;
  fc.ms = performance.now() - fc.t0;
  const c = fc.cur, p = POS[c];
  $('#flashA').innerHTML = fc.curDir === 'p2c' ? cardHTML(c, 'lg', 'pop') : numBox(p, 'pop');
  flashExtra();
  $('#flashReveal').classList.add('hidden');
  $('#flashGrade').classList.remove('hidden');
}
function flashExtra() {
  const c = fc.cur, p = POS[c], memo = store.memos[c];
  $('#flashExtra').innerHTML = `<div><b>${cardName(c)}</b> · 이전 ${wrapPos(p - 1)}번 ${labelHTML(cardAt(p - 1))} · 다음 ${wrapPos(p + 1)}번 ${labelHTML(cardAt(p + 1))}</div>
    <div class="memo-line">${memo ? `메모: ${esc(memo)} ` : ''}<button type="button" class="link" data-memo="${c}">${memo ? '수정' : '연상 메모 쓰기'}</button></div>`;
}
function flashGrade(ok) {
  if (!fc.active || !fc.revealed) return;
  record(fc.cur, ok, fc.ms);
  if (ok) {
    fc.done++;
    if (!fc.missed.has(fc.cur)) fc.first++;
  } else {
    fc.missed.add(fc.cur);
    fc.queue.splice(Math.min(3, fc.queue.length), 0, fc.cur);
  }
  flashNext();
}
function flashFinish() {
  fc.active = false;
  const missed = [...fc.missed].sort((a, b) => POS[a] - POS[b]);
  fc.lastMissed = missed;
  const pct = Math.round((fc.first / fc.total) * 100);
  $('#flashResult').innerHTML = `<h2>완료!</h2>
    <p class="big-stat">${fc.first} / ${fc.total}<small>첫 시도에 맞힌 카드 (${pct}%)</small></p>
    ${missed.length
      ? `<h3>헷갈린 카드</h3><div class="mini-list">${missed.map(c => `<div class="mini"><span>${POS[c]}</span>${cardHTML(c, 'sm')}</div>`).join('')}</div>`
      : '<p>모든 카드를 한 번에 맞혔어요. 훌륭해요!</p>'}
    <div class="actions">
      ${missed.length ? '<button type="button" class="btn primary" data-act="flash-missed">헷갈린 카드만 다시</button>' : ''}
      <button type="button" class="btn" data-act="flash-again">같은 설정으로 다시</button>
      <button type="button" class="btn ghost" data-act="flash-setup">설정으로</button>
    </div>`;
  setView('flash', 'result');
}
function flashKey(k) {
  if (k === ' ' || k === 'Enter') { flashReveal(); return true; }
  if (fc.revealed) {
    if (k === '1' || k === 'ArrowLeft') { flashGrade(false); return true; }
    if (k === '2' || k === 'ArrowRight') { flashGrade(true); return true; }
  }
  return false;
}
$('#flashStart').addEventListener('click', () => flashStart());
$('#flashReveal').addEventListener('click', flashReveal);
$('#flashYes').addEventListener('click', () => flashGrade(true));
$('#flashNo').addEventListener('click', () => flashGrade(false));
$('#flashQuit').addEventListener('click', () => { fc.active = false; setView('flash', 'setup'); });

/* =========================================================
 * 퀴즈
 * ========================================================= */
const QTYPES = { p2c: '위치 → 카드', c2p: '카드 → 위치', next: '다음 카드', prev: '이전 카드' };
const qz = { session: 0, qs: [], i: 0, results: [] };
const pickers = {};
pickers.quiz = createPicker($('#quizCardAns'), code => quizAnswer(code));

function makeQuestion(type, p) {
  const c = STACK[p - 1];
  switch (type) {
    case 'p2c': return { type, p, ansKind: 'card', answer: c, stat: c, prompt: numBox(p), text: `${p}번 위치의 카드는?` };
    case 'c2p': return { type, p, ansKind: 'pos', answer: p, stat: c, prompt: cardHTML(c, 'lg'), text: '이 카드는 몇 번?' };
    case 'next': { const a = cardAt(p + 1); return { type, p, ansKind: 'card', answer: a, stat: a, prompt: cardHTML(c, 'lg'), text: '이 카드 바로 다음 카드는?' }; }
    default: { const a = cardAt(p - 1); return { type: 'prev', p, ansKind: 'card', answer: a, stat: a, prompt: cardHTML(c, 'lg'), text: '이 카드 바로 앞 카드는?' }; }
  }
}
function quizStart(prev) {
  let qs;
  if (prev) qs = shuffle(prev.map(q => makeQuestion(q.type, q.p)));
  else {
    const types = $$('#quizTypes input:checked').map(i => i.value);
    if (!types.length) { $('#quizErr').textContent = '문제 유형을 하나 이상 골라 주세요.'; return; }
    $('#quizErr').textContent = '';
    const [f, t] = ranges.quiz.get();
    const n = +$('#quizN').value;
    const pool = [];
    for (let p = f; p <= t; p++) pool.push(p);
    qs = [];
    let bag = [];
    while (qs.length < n) {
      if (!bag.length) bag = shuffle(pool.slice());
      qs.push(makeQuestion(types[Math.floor(Math.random() * types.length)], bag.pop()));
    }
  }
  qz.session++;
  Object.assign(qz, { qs, i: 0, results: [], locked: false, waiting: false, active: true });
  setView('quiz', 'trainer');
  quizShow();
}
function quizShow() {
  const q = qz.qs[qz.i];
  qz.locked = false;
  qz.waiting = false;
  qz.t0 = performance.now();
  const isCard = q.ansKind === 'card';
  const correct = qz.results.filter(r => r.ok).length;
  $('#quizProg').textContent = `${qz.i + 1} / ${qz.qs.length} · 정답 ${correct}`;
  $('#quizBar').style.width = `${(qz.i / qz.qs.length) * 100}%`;
  $('#quizPrompt').innerHTML = `<div class="q-type">${QTYPES[q.type]}</div>
    <p class="q-text">${q.text}</p>
    <div class="stage">${q.prompt}<div class="arrow" aria-hidden="true">→</div><div id="quizSlot">${isCard ? backHTML() : qBox()}</div></div>`;
  const fb = $('#quizFb');
  fb.className = 'feedback';
  fb.textContent = '';
  $('#quizCardAns').classList.toggle('hidden', !isCard);
  $('#quizPosAns').classList.toggle('hidden', isCard);
  pickers.quiz.reset();
  pickers.quiz.enable(true);
  const inp = $('#quizPosInput');
  inp.value = '';
  inp.disabled = false;
  if (!isCard) inp.focus({ preventScroll: true });
  $('#quizNext').classList.add('hidden');
}
function quizAnswer(val) {
  if (!qz.active || qz.locked) return;
  const q = qz.qs[qz.i];
  const fb = $('#quizFb');
  if (q.ansKind === 'pos') {
    val = parseInt(val, 10);
    if (!(val >= 1 && val <= 52)) { fb.className = 'feedback bad'; fb.textContent = '1부터 52 사이의 숫자를 입력하세요.'; return; }
  }
  qz.locked = true;
  const ms = performance.now() - qz.t0;
  const ok = val === q.answer;
  record(q.stat, ok, ms);
  qz.results.push({ q, val, ok, ms });
  const slot = $('#quizSlot');
  slot.innerHTML = q.ansKind === 'card' ? cardHTML(q.answer, 'lg', 'pop') : numBox(q.answer, 'pop');
  slot.className = ok ? 'slot-ok' : 'slot-bad';
  pickers.quiz.enable(false);
  $('#quizPosInput').disabled = true;
  const show = v => (q.ansKind === 'card' ? labelHTML(v) : `${v}번`);
  if (ok) {
    fb.className = 'feedback ok';
    fb.textContent = `정답! (${fmtSec(ms)})`;
    const s = qz.session, i = qz.i;
    setTimeout(() => { if (qz.session === s && qz.i === i && qz.active) quizAdvance(); }, 750);
  } else {
    fb.className = 'feedback bad';
    fb.innerHTML = `오답 — 입력 ${show(val)}, 정답 ${show(q.answer)}`;
    qz.waiting = true;
    $('#quizNext').classList.remove('hidden');
  }
}
function quizAdvance() {
  if (!qz.active) return;
  qz.i++;
  if (qz.i >= qz.qs.length) quizFinish(); else quizShow();
}
function qSummary(q) {
  const c = STACK[q.p - 1];
  if (q.type === 'p2c') return `${q.p}번 → ?`;
  if (q.type === 'c2p') return `${labelHTML(c)} → ?번`;
  if (q.type === 'next') return `${labelHTML(c)} 다음`;
  return `${labelHTML(c)} 앞`;
}
function quizFinish() {
  qz.active = false;
  const rs = qz.results, n = rs.length;
  const ok = rs.filter(r => r.ok).length;
  const avg = rs.reduce((a, r) => a + r.ms, 0) / n;
  const wrong = rs.filter(r => !r.ok);
  qz.lastWrong = wrong.map(r => r.q);
  qz.lastAll = qz.qs;
  const show = (q, v) => (q.ansKind === 'card' ? labelHTML(v) : `${v}번`);
  $('#quizResult').innerHTML = `<h2>퀴즈 결과</h2>
    <p class="big-stat">${ok} / ${n}<small>정답률 ${Math.round((ok / n) * 100)}% · 평균 ${fmtSec(avg)}</small></p>
    ${wrong.length ? `<h3>틀린 문제</h3><div class="table-wrap"><table>
      <thead><tr><th>문제</th><th>내 답</th><th>정답</th></tr></thead>
      <tbody>${wrong.map(r => `<tr><td>${qSummary(r.q)}</td><td class="bad">${show(r.q, r.val)}</td><td class="ok">${show(r.q, r.q.answer)}</td></tr>`).join('')}</tbody>
    </table></div>` : '<p>만점입니다!</p>'}
    <div class="actions">
      ${wrong.length ? '<button type="button" class="btn primary" data-act="quiz-wrong">틀린 문제만 다시</button>' : ''}
      <button type="button" class="btn" data-act="quiz-again">새 퀴즈</button>
      <button type="button" class="btn ghost" data-act="quiz-setup">설정으로</button>
    </div>`;
  setView('quiz', 'result');
}
$('#quizStart').addEventListener('click', () => quizStart());
$('#quizNext').addEventListener('click', quizAdvance);
$('#quizQuit').addEventListener('click', () => { qz.active = false; qz.session++; setView('quiz', 'setup'); });
$('#quizPosAns').addEventListener('submit', e => {
  e.preventDefault();
  if (qz.waiting) quizAdvance(); else quizAnswer($('#quizPosInput').value);
});

/* =========================================================
 * 연속 암송
 * ========================================================= */
const sq = { active: false, timer: null };
pickers.seq = createPicker($('#seqPicker'), code => seqPick(code));
function seqStart() {
  const [f, t] = ranges.seq.get();
  Object.assign(sq, {
    active: true, from: f, to: t, idx: f, mistakes: 0, tried: false,
    strict: $('#seqStrict').checked, t0: Date.now(), log: [],
  });
  $('#seqDealt').innerHTML = '';
  $('#seqFb').textContent = '';
  $('#seqFb').className = 'feedback';
  clearInterval(sq.timer);
  sq.timer = setInterval(seqTick, 500);
  seqTick();
  setView('seq', 'trainer');
  seqShow();
}
function seqTick() { $('#seqTime').textContent = fmtClock(Date.now() - sq.t0); }
function seqShow() {
  const total = sq.to - sq.from + 1, done = sq.idx - sq.from;
  $('#seqPos').innerHTML = numBox(sq.idx, 'md');
  $('#seqBar').style.width = `${(done / total) * 100}%`;
  $('#seqMist').textContent = `${done}/${total} · 실수 ${sq.mistakes}`;
  pickers.seq.reset();
}
function seqDeal(code, status) {
  sq.log.push({ p: sq.idx, code, status });
  $('#seqDealt').insertAdjacentHTML('beforeend', `<div class="dealt-item ${status}"><span>${sq.idx}</span>${cardHTML(code, 'sm')}</div>`);
}
function seqAdvance() {
  sq.idx++;
  sq.tried = false;
  if (sq.idx > sq.to) seqFinish(); else seqShow();
}
function seqPick(code) {
  if (!sq.active) return;
  const ans = STACK[sq.idx - 1];
  const fb = $('#seqFb');
  if (code === ans) {
    if (!sq.tried) record(ans, true);
    fb.className = 'feedback ok';
    fb.innerHTML = `${sq.idx}번 ${labelHTML(ans)} ✓`;
    seqDeal(ans, sq.tried ? 'late' : 'ok');
    seqAdvance();
    return;
  }
  if (!sq.tried) { record(ans, false); sq.mistakes++; }
  fb.className = 'feedback bad';
  if (sq.strict) {
    sq.tried = true;
    fb.innerHTML = `${labelHTML(code)}는 아니에요. 다시 떠올려 보세요.`;
    seqShow();
  } else {
    fb.innerHTML = `${sq.idx}번은 ${labelHTML(ans)} (입력 ${labelHTML(code)})`;
    seqDeal(ans, 'bad');
    seqAdvance();
  }
}
function seqHint() {
  if (!sq.active) return;
  const ans = STACK[sq.idx - 1];
  if (!sq.tried) { record(ans, false); sq.mistakes++; }
  const fb = $('#seqFb');
  fb.className = 'feedback bad';
  fb.innerHTML = `${sq.idx}번은 ${labelHTML(ans)}`;
  seqDeal(ans, 'bad');
  seqAdvance();
}
function seqFinish() {
  sq.active = false;
  clearInterval(sq.timer);
  const ms = Date.now() - sq.t0;
  const total = sq.to - sq.from + 1;
  const misses = sq.log.filter(l => l.status !== 'ok');
  $('#seqResult').innerHTML = `<h2>${sq.from}–${sq.to}번 암송 완료</h2>
    <p class="big-stat">${total - misses.length} / ${total}<small>막힘 없이 떠올린 카드 · 걸린 시간 ${fmtClock(ms)} (장당 ${fmtSec(ms / total)})</small></p>
    ${misses.length
      ? `<h3>막혔던 위치</h3><div class="mini-list">${misses.map(l => `<div class="mini"><span>${l.p}</span>${cardHTML(l.code, 'sm')}</div>`).join('')}</div>`
      : '<p>한 번도 막히지 않았어요. 완벽합니다!</p>'}
    <div class="actions">
      <button type="button" class="btn primary" data-act="seq-again">다시 하기</button>
      <button type="button" class="btn ghost" data-act="seq-setup">설정으로</button>
    </div>`;
  setView('seq', 'result');
}
$('#seqStart').addEventListener('click', seqStart);
$('#seqHint').addEventListener('click', seqHint);
$('#seqQuit').addEventListener('click', () => { sq.active = false; clearInterval(sq.timer); setView('seq', 'setup'); });

/* =========================================================
 * 통계
 * ========================================================= */
function weakList() {
  return STACK.filter(c => getStat(c).seen > 0)
    .filter(c => { const s = getStat(c); return s.box < 4 || accOf(s) < 0.85; })
    .sort((a, b) => weakScore(b) - weakScore(a))
    .slice(0, 12);
}
function boxDots(box) {
  let h = '';
  for (let i = 1; i <= 5; i++) h += i <= box ? '●' : '<span class="off">●</span>';
  return `<span class="boxdots" aria-label="숙달 단계 ${box}/5">${h}</span>`;
}
function renderStats() {
  $('#statsSummary').innerHTML = statTiles(summary(), true);
  $('#statsGrid').innerHTML = STACK.map((c, i) => {
    const s = getStat(c), a = accOf(s);
    const cls = a === null ? 'none' : a >= 0.85 ? 'good' : a >= 0.6 ? 'mid' : 'bad';
    return `<div class="sg ${cls}" data-memo="${c}" title="${i + 1}번 ${cardName(c)} · ${s.correct}/${s.seen}">
      <span class="sg-pos">${i + 1}</span>${labelHTML(c)}<span class="sg-acc">${a === null ? '–' : Math.round(a * 100) + '%'}</span></div>`;
  }).join('');
  const weak = weakList();
  $('#statsWeak').innerHTML = weak.length
    ? `<div class="table-wrap"><table>
        <thead><tr><th>위치</th><th>카드</th><th>정답</th><th>평균 시간</th><th>숙달 단계</th></tr></thead>
        <tbody>${weak.map(c => {
          const s = getStat(c);
          return `<tr><td>${POS[c]}번</td><td>${labelHTML(c)}</td><td>${s.correct}/${s.seen} (${Math.round(accOf(s) * 100)}%)</td><td>${s.timed ? fmtSec(s.time / s.timed) : '–'}</td><td>${boxDots(s.box)}</td></tr>`;
        }).join('')}</tbody></table></div>
      <div class="actions"><button type="button" class="btn primary" data-act="weak-flash">이 카드들로 플래시카드</button></div>`
    : `<p class="muted">${summary().seen ? '약한 카드가 없어요. 잘하고 있어요!' : '아직 기록이 없어요. 플래시카드나 퀴즈로 연습을 시작해 보세요.'}</p>`;
}

/* =========================================================
 * 공통 이벤트
 * ========================================================= */
document.addEventListener('click', e => {
  const goto = e.target.closest('[data-goto]');
  if (goto) { e.preventDefault(); showTab(goto.dataset.goto); return; }

  const chunk = e.target.closest('[data-chunk]');
  if (chunk) {
    ranges.flash.set(chunk.dataset.chunk);
    showTab('flash');
    flashStart();
    return;
  }

  const memo = e.target.closest('[data-memo]');
  if (memo) { openMemo(memo.dataset.memo); return; }

  const act = e.target.closest('[data-act]');
  if (!act) return;
  switch (act.dataset.act) {
    case 'flash-missed': flashStart(fc.lastMissed); break;
    case 'flash-again': flashStart(); break;
    case 'flash-setup': setView('flash', 'setup'); break;
    case 'quiz-wrong': quizStart(qz.lastWrong); break;
    case 'quiz-again': quizStart(); break;
    case 'quiz-setup': setView('quiz', 'setup'); break;
    case 'seq-again': seqStart(); break;
    case 'seq-setup': setView('seq', 'setup'); break;
    case 'weak-flash': { const w = weakList(); showTab('flash'); flashStart(w); break; }
    case 'reset-stats':
      if (confirm('모든 학습 기록을 지울까요? (연상 메모는 유지됩니다)')) {
        store.stats = {};
        saveStore();
        renderStats();
      }
      break;
  }
});

// 마우스로 누른 버튼은 포커스를 풀어 Space/Enter 단축키가 중복 실행되지 않게 함
document.addEventListener('click', e => {
  const b = e.target.closest('.trainer button');
  if (b && e.detail > 0) b.blur();
});

document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  if ($('#memoDialog').open) return;
  const tag = e.target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (tag === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return; // 포커스된 버튼은 기본 동작
  let handled = false;
  if (currentTab === 'flash' && fc.active) {
    handled = flashKey(e.key);
  } else if (currentTab === 'quiz' && qz.active) {
    const q = qz.qs[qz.i];
    if (e.key === 'Enter' && qz.waiting) { quizAdvance(); handled = true; }
    else if (!qz.locked && q.ansKind === 'card') handled = pickers.quiz.key(e.key);
    else if (!qz.locked && q.ansKind === 'pos' && /^\d$/.test(e.key)) {
      const inp = $('#quizPosInput');
      inp.focus();
      inp.value += e.key;
      handled = true;
    }
  } else if (currentTab === 'seq' && sq.active) {
    handled = pickers.seq.key(e.key);
  }
  if (handled) e.preventDefault();
});

/* ---------- 시작 ---------- */
showTab((location.hash || '#home').slice(1));
window.addEventListener('hashchange', () => {
  const name = (location.hash || '#home').slice(1);
  if (name !== currentTab) showTab(name);
});
