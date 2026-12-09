'use strict';
const API = 'https://script.google.com/macros/s/AKfycbz3yP_nQa8j_ueLDzbArzBj0JTWPwoPk99QRE_NCblQyR4xi_eUNrRBTdUmlXUNo4IORg/exec';
const KEY = 'mb.k', CACHE = 'mb.cache', DRAFT = 'mb.draft', VIEW = 'mb.view', TO = 'mb.to';
const $ = (id) => document.getElementById(id);
const log = $('log'), text = $('text'), send = $('send'), notice = $('notice'), sync = $('sync'), refresh = $('refresh');
const views = $('views'), doc = $('doc'), composer = $('composer'), to = $('to');
let view = localStorage.getItem(VIEW) || 'mail';
let docTabs = [];
to.value = localStorage.getItem(TO) ?? 'Claude';
to.addEventListener('change', () => localStorage.setItem(TO, to.value));

// 주소 뒤 #k=열쇠 로 열면 한 번 저장하고 주소에서 지운다
const fromHash = new URLSearchParams(location.hash.slice(1)).get('k');
if (fromHash) { localStorage.setItem(KEY, fromHash); history.replaceState(null, '', location.pathname); }
let token = localStorage.getItem(KEY) || '';
let lastAt = 0;
let newestSeen = ''; // 직전 화면의 마지막 글 시각. 이보다 새 글은 도착 움직임을 준다

const MARK = { '나': '나', '피클': '피', 'Claude': 'C' };
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

function esc(s) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function linkify(s) {
  return esc(s).replace(/https?:\/\/[^\s<]+[^\s<.,)\]]/g, (u) => '<a href="' + u + '" target="_blank" rel="noopener">' + u + '</a>');
}
function dayLabel(ymd) {
  const d = new Date(ymd + 'T00:00:00');
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const diff = Math.round((today - d) / 86400000);
  if (diff === 0) return '오늘';
  if (diff === 1) return '어제';
  const y = d.getFullYear() !== today.getFullYear() ? d.getFullYear() + '년 ' : '';
  return y + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WEEK[d.getDay()] + ')';
}
function entryHtml(e, cls) {
  const who = e.who || '?';
  return '<article class="entry' + (cls ? ' ' + cls : '') + '" data-who="' + esc(who) + '">' +
    '<span class="who-mark" aria-hidden="true">' + esc(MARK[who] || who.slice(0, 1)) + '</span>' +
    '<div><div class="meta"><span class="who">' + esc(who) + '</span>' +
    (e.to ? '<span class="to" data-to="' + esc(e.to) + '">→ ' + esc(e.to) + '</span>' : '') +
    '<time class="time" datetime="' + esc(e.at.replace(' ', 'T')) + '">' + esc(e.at.slice(11)) + '</time></div>' +
    '<p class="text">' + linkify(e.text) + '</p></div></article>';
}
function render(entries, freshLast) {
  const nearBottom = innerHeight + scrollY >= document.body.scrollHeight - 120;
  if (!entries.length) { log.innerHTML = '<p class="empty">아직 글이 없어요.<br>아래에 첫 줄을 적어 보세요.</p>'; return; }
  let html = '', day = '';
  entries.forEach((e, i) => {
    const d = e.at.slice(0, 10);
    if (d !== day) { day = d; html += '<h2 class="day">' + dayLabel(d) + '</h2>'; }
    const isNew = newestSeen && e.at > newestSeen;
    html += entryHtml(e, (freshLast && i === entries.length - 1) || isNew ? 'fresh' : '');
  });
  const last = entries[entries.length - 1].at;
  const grew = newestSeen && last > newestSeen;
  newestSeen = last;
  log.innerHTML = html;
  if (view === 'mail' && (nearBottom || freshLast || grew || !lastAt)) scrollTo(0, document.body.scrollHeight);
}
// 우편함·보관을 뺀 탭은 읽기 전용 문서로 보여 준다
const HIDE = /우편함|보관/;
function short(title) { return title.replace(/^공통\s*/, ''); }
function renderViews(tabs) {
  docTabs = tabs.filter((t) => !HIDE.test(t.title));
  if (view !== 'mail' && !docTabs.some((t) => t.id === view)) view = 'mail';
  views.innerHTML = '<button type="button" data-view="mail">대화</button>' +
    docTabs.map((t) => '<button type="button" data-view="' + esc(t.id) + '">' + esc(short(t.title)) + '</button>').join('');
  showView();
}
function lineHtml(l) {
  const t = l.trim();
  if (!t) return '';
  const todo = t.match(/^\[( |x|X)\]\s*(.*)$/);
  if (todo) return '<p class="ln todo' + (todo[1] === ' ' ? '' : ' done') + '"><span class="box" aria-hidden="true"></span>' + linkify(todo[2]) + '</p>';
  const item = t.match(/^[-·•]\s+(.*)$/);
  if (item) return '<p class="ln item">' + linkify(item[1]) + '</p>';
  if (t.length < 40 && !/[.,:;)\]]$/.test(t) && !/https?:/.test(t)) return '<h3 class="ln head">' + linkify(t) + '</h3>';
  return '<p class="ln">' + linkify(t) + '</p>';
}
function showView() {
  views.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
  const tab = docTabs.find((t) => t.id === view);
  log.hidden = !!tab; composer.hidden = !!tab; doc.hidden = !tab;
  if (tab) { doc.innerHTML = (tab.text || '').split('\n').map(lineHtml).join('') || '<p class="empty">비어 있어요.</p>'; scrollTo(0, 0); }
  else scrollTo(0, document.body.scrollHeight);
}
views.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  view = b.dataset.view; localStorage.setItem(VIEW, view); showView();
});

function setSync(t, calm) {
  sync.textContent = t;
}
function hhmm(ts) { const d = new Date(ts); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }

async function load(freshLast) {
  if (!token) return showSetup();
  refresh.classList.add('spin');
  try {
    const r = await fetch(API + '?format=json&all=1&k=' + encodeURIComponent(token), { cache: 'no-store' });
    const j = await r.json();
    if (!j.ok) {
      if (j.error === 'forbidden') { localStorage.removeItem(KEY); token = ''; return showSetup('열쇠가 맞지 않아요. 다시 넣어 주세요.'); }
      throw new Error(j.error);
    }
    localStorage.setItem(CACHE, JSON.stringify({ at: Date.now(), entries: j.entries, tabs: j.tabs || [] }));
    render(j.entries, freshLast);
    renderViews(j.tabs || []);
    lastAt = Date.now();
    setSync(hhmm(lastAt) + ' 확인');
    if (notice.classList.contains('calm')) say('');
  } catch (err) {
    const c = JSON.parse(localStorage.getItem(CACHE) || 'null');
    if (c && !lastAt) { render(c.entries); renderViews(c.tabs || []); setSync(hhmm(c.at) + ' 기록'); }
    say('연결이 안 돼서 ' + (c ? hhmm(c.at) + '에 받은 기록을 보여 줘요.' : '기록을 못 불러왔어요.') + ' 새로 고침을 눌러 보세요.', true);
  } finally {
    refresh.classList.remove('spin');
  }
}
function say(msg, calm) {
  notice.textContent = msg;
  notice.classList.toggle('calm', !!calm);
}

async function submit(ev) {
  ev.preventDefault();
  const v = text.value.trim();
  if (!v || send.disabled) return;
  send.disabled = true;
  say('');
  const now = new Date();
  const at = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0') + ' ' + hhmm(now);
  const empty = log.querySelector('.empty'); if (empty) log.innerHTML = '';
  log.insertAdjacentHTML('beforeend', entryHtml({ at, who: '나', to: to.value, text: v }, 'fresh pending'));
  if (at > newestSeen) newestSeen = at;
  scrollTo(0, document.body.scrollHeight);
  text.value = ''; grow(); localStorage.removeItem(DRAFT);
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ k: token, who: '나', to: to.value, text: v }) });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error);
    await load(false);
  } catch (err) {
    log.querySelector('.entry.pending')?.remove();
    text.value = v; grow(); localStorage.setItem(DRAFT, v);
    say('못 보냈어요. 적은 글은 그대로 있으니 다시 눌러 주세요.');
  } finally {
    send.disabled = !text.value.trim();
  }
}

function grow() {
  text.style.height = 'auto';
  text.style.height = text.scrollHeight + 2 + 'px';
  send.disabled = !text.value.trim();
}
text.addEventListener('input', () => { grow(); localStorage.setItem(DRAFT, text.value); });
text.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('composer').requestSubmit(); });
$('composer').addEventListener('submit', submit);
refresh.addEventListener('click', () => load(false));
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - lastAt > 30000) load(false); });
new ResizeObserver(([e]) => document.documentElement.style.setProperty('--composer-h', e.target.offsetHeight + 'px')).observe($('composer'));
new ResizeObserver(([e]) => document.documentElement.style.setProperty('--bar-h', e.target.offsetHeight + 'px')).observe(document.querySelector('.bar'));

function showSetup(msg) {
  $('setup').hidden = false;
  $('setup-notice').textContent = msg || '';
  $('key').focus();
}
$('setup-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = $('key').value.trim();
  if (!v) return;
  token = v; localStorage.setItem(KEY, v);
  $('setup').hidden = true;
  load(false);
});

text.value = localStorage.getItem(DRAFT) || '';
grow();
// 마지막으로 받은 기록을 먼저 보여 주고 새 기록으로 바꾼다
const cached = JSON.parse(localStorage.getItem(CACHE) || 'null');
if (token && cached) { render(cached.entries); renderViews(cached.tabs || []); setSync(hhmm(cached.at) + ' 기록'); }
load(false).then(() => log.removeAttribute('aria-busy'));
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
