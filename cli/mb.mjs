// 피클-클로드 우편함 CLI (Claude Code용)
// 사용: node mb.mjs read [개수] | node mb.mjs write "내용" [쓴쪽=Claude] [받는쪽]
// 설정: ~/.claude/mailbox/url.txt, token.txt (저장소에 두지 않음)
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
const D = process.env.MAILBOX_DIR || join(homedir(), '.claude', 'mailbox');
const U = readFileSync(join(D, 'url.txt'), 'utf8').trim();
const K = readFileSync(join(D, 'token.txt'), 'utf8').trim();
const [cmd, a, b, c] = process.argv.slice(2);
if (cmd === 'read') {
  const r = await (await fetch(U + '?k=' + K + '&format=json')).json();
  if (!r.ok) { console.error(r.error); process.exit(1); }
  const list = a ? r.entries.slice(-Number(a)) : r.entries;
  for (const e of list) console.log('## ' + e.at + ' · ' + e.who + (e.to ? ' → ' + e.to : '') + '\n' + e.text + '\n');
} else if (cmd === 'write' && a) {
  const r = await fetch(U, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ k: K, who: b || 'Claude', to: c || '', text: a }) });
  const j = await r.json();
  console.log(j.ok ? 'ok' : j.error);
  if (!j.ok) process.exit(1);
} else {
  console.log('usage: node mb.mjs read [N] | node mb.mjs write TEXT [WHO] [TO]');
  process.exit(1);
}
