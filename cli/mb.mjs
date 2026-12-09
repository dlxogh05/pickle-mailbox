// 피클-클로드 브리핑 CLI (Claude Code용)
// 설정: ~/.claude/mailbox/url.txt, token.txt (저장소에 두지 않음), seen.txt(어디까지 읽었나)
//   read [N]            우편함 최근 N개
//   inbox               Claude 앞 안 읽은 글(나·피클이 쓴 글 중 받는쪽이 Claude거나 비어 있는 것)
//   done                지금까지 글을 읽음으로 표시
//   write TEXT [WHO] [TO]   우편함에 적기(기본 쓴쪽 Claude)
//   tabs                탭 목록  ·  tab NAME   탭 본문
//   set NAME [FILE]     탭 본문 통째로 바꾸기(FILE 없으면 stdin). 우편함은 못 바꿈
//   archive             오래된 우편함 글을 '보관' 탭으로 옮기기
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
const D = process.env.MAILBOX_DIR || join(homedir(), '.claude', 'mailbox');
const U = readFileSync(join(D, 'url.txt'), 'utf8').trim();
const K = readFileSync(join(D, 'token.txt'), 'utf8').trim();
const SEEN = join(D, 'seen.txt');
const [cmd, a, b, c] = process.argv.slice(2);

async function get(q = '') {
  const r = await (await fetch(U + '?format=json&k=' + K + q)).json();
  if (!r.ok) throw new Error(r.error);
  return r;
}
async function post(body) {
  const j = await (await fetch(U, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ k: K, ...body }) })).json();
  if (!j.ok) throw new Error(j.error);
  return j;
}
const show = (e) => '## ' + e.at + ' · ' + e.who + (e.to ? ' → ' + e.to : '') + '\n' + e.text + '\n';
const key = (e) => e.at + ' ' + e.who;
const seen = () => (existsSync(SEEN) ? readFileSync(SEEN, 'utf8').trim() : '');
export function unread(entries) {
  const s = seen();
  return entries.filter((e) => key(e) > s && e.who !== 'Claude' && (!e.to || e.to === 'Claude'));
}
const stdin = async () => { let s = ''; for await (const ch of process.stdin) s += ch; return s; };

try {
  if (cmd === 'read') {
    const r = await get();
    for (const e of a ? r.entries.slice(-Number(a)) : r.entries) console.log(show(e));
  } else if (cmd === 'inbox') {
    const list = unread((await get()).entries);
    console.log(list.length ? list.map(show).join('\n') : '새 글 없음');
  } else if (cmd === 'done') {
    const es = (await get()).entries;
    if (es.length) writeFileSync(SEEN, key(es[es.length - 1]));
    console.log('ok');
  } else if (cmd === 'write' && a) {
    await post({ who: b || 'Claude', to: c || '', text: a });
    console.log('ok');
  } else if (cmd === 'tabs') {
    for (const t of (await get()).tabs) console.log(t.id + '\t' + t.title);
  } else if (cmd === 'tab' && a) {
    const t = (await get('&all=1')).tabs.find((t) => t.id === a || t.title.replace(/\s/g, '') === a.replace(/\s/g, ''));
    if (!t) throw new Error('no tab: ' + a);
    console.log(t.text);
  } else if (cmd === 'set' && a) {
    await post({ op: 'set_tab', tab: a, text: b ? readFileSync(b, 'utf8') : await stdin() });
    console.log('ok');
  } else if (cmd === 'archive') {
    console.log('moved', (await post({ op: 'archive' })).moved);
  } else {
    console.log('usage: read [N] | inbox | done | write TEXT [WHO] [TO] | tabs | tab NAME | set NAME [FILE] | archive');
    process.exit(1);
  }
} catch (err) {
  console.error(String(err.message || err));
  process.exit(1);
}
