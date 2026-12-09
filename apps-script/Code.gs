// 피클-클로드 우편함: 구글 문서 하나를 나·피클·Claude가 같이 쓰는 기록장
// 배포본은 DOC_ID·TOKEN을 실제 값으로 바꿔 넣는다(이 저장소에는 넣지 않음).
const DOC_ID = '__DOC_ID__';
const TOKEN = '__TOKEN__';
const MAIL_TAB = '인계 · 우편함';
const ARCHIVE_TAB = '보관';  // 있으면 오래된 우편함 글을 이 탭으로 옮긴다
const KEEP = 10;              // 우편함에 남길 최근 글 수
const KEEP_HOURS = 48;        // 이보다 새 글은 KEEP을 넘어도 남긴다(안 읽은 지시가 밀려나지 않게)
const HEAD = /^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}) · (.+?)(?: → (.+))?$/;

function doc_() { return DocumentApp.openById(DOC_ID); }
function P_() { return DocumentApp.ParagraphHeading; }
function s_(v) { return v == null ? '' : String(v).trim(); }
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function guard_(fn) {
  try { return fn(); } catch (err) { return { ok: false, error: String((err && err.message) || err) }; }
}

// ---------- 탭 ----------
function titleOf_(t) { try { return s_(t.getTitle()) || '(제목 없음)'; } catch (e) { return '(제목 없음)'; } }
function childTabs_(t) { try { return t.getChildTabs() || []; } catch (e) { return []; } }
function topTabs_() { try { return doc_().getTabs() || []; } catch (e) { return []; } }

function tabs_() {
  const out = [];
  (function walk(list) {
    (list || []).forEach(function (t) {
      out.push({ id: String(t.getId()), title: titleOf_(t) });
      walk(childTabs_(t));
    });
  })(topTabs_());
  if (!out.length) out.push({ id: 'body', title: '문서 본문' });
  return out;
}

function findTab_(list, id) {
  for (let i = 0; i < (list || []).length; i++) {
    const t = list[i];
    if (String(t.getId()) === String(id)) return t;
    const k = findTab_(childTabs_(t), id);
    if (k) return k;
  }
  return null;
}

// 탭 id 또는 제목(공백 무시)으로 찾는다
function tabId_(v) {
  v = s_(v);
  const key = v.replace(/\s/g, '');
  const hit = tabs_().filter(function (t) { return t.id === v || t.title.replace(/\s/g, '') === key; })[0];
  return hit ? hit.id : v;
}

function body_(tabId) {
  if (!tabId || tabId === 'body') return doc_().getBody();
  const tab = findTab_(topTabs_(), tabId_(tabId));
  if (!tab) throw new Error('그 탭을 찾지 못했습니다.');
  return tab.asDocumentTab().getBody();
}

// 인계·우편함 탭(없으면 문서 본문) — PC Claude의 append가 들어오는 곳
function mailBody_() {
  const key = MAIL_TAB.replace(/\s/g, '');
  const list = topTabs_();
  for (let i = 0; i < list.length; i++) {
    if (titleOf_(list[i]).replace(/\s/g, '') === key) {
      try { return list[i].asDocumentTab().getBody(); } catch (e) {}
    }
  }
  return doc_().getBody();
}

function readText_() { return mailBody_().getText(); }

// ---------- 글 목록 ----------
function blocks_(body) {
  const T = DocumentApp.ElementType, out = [];
  for (let i = 0, n = body.getNumChildren(); i < n; i++) {
    const c = body.getChild(i), type = c.getType();
    let text = '';
    if (type === T.PARAGRAPH) text = c.asParagraph().getText();
    else if (type === T.LIST_ITEM) text = c.asListItem().getText();
    else if (type === T.TABLE) text = c.asTable().getText();
    out.push({ idx: i, text: text });
  }
  return out;
}

function entries_(body) {
  const out = [];
  let cur = null;
  blocks_(body).forEach(function (b) {
    const m = b.text.match(HEAD);
    if (m) {
      cur = { at: m[1], who: s_(m[2]), to: s_(m[3]), text: '' };
      out.push(cur);
    } else if (cur) {
      cur.text += (cur.text ? '\n' : '') + b.text;
    }
  });
  out.forEach(function (e) { e.text = e.text.replace(/\s+$/, ''); });
  return out;
}

function pub_(list) {
  return list.map(function (e, i) { return { i: i, at: e.at, who: e.who, to: e.to, text: e.text }; });
}

// 첫 글 머리 줄 앞에 있는 줄(탭 안내문 등)
function prefix_(body) {
  const out = [], bs = blocks_(body);
  for (let i = 0; i < bs.length; i++) {
    if (bs[i].text.match(HEAD)) break;
    out.push(bs[i].text);
  }
  while (out.length && !s_(out[out.length - 1])) out.pop();
  return out;
}

// ---------- 쓰기 ----------
function head_(at, who, to) {
  return at + ' · ' + (s_(who) || '나') + (s_(to) ? ' → ' + s_(to) : '');
}

function appendTo_(body, who, to, text) {
  const at = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm');
  body.appendParagraph(head_(at, who, to)).setHeading(P_().HEADING2);
  String(text).replace(/\r\n/g, '\n').replace(/\s+$/, '').split('\n').forEach(function (line) {
    body.appendParagraph(line || ' ').setHeading(P_().NORMAL);
  });
}

function append(who, text, k, to) {
  if (k !== TOKEN) throw new Error('bad token');
  text = String(text || '').trim();
  if (!text) throw new Error('empty');
  appendTo_(mailBody_(), who, to, text);
  archive_();
  return 'ok';
}

// 우편함 글이 KEEP개를 넘으면 KEEP_HOURS보다 오래된 앞쪽 글을 보관 탭 끝으로 옮긴다. 보관 탭이 없으면 그대로 둔다.
function archive_() {
  const arch = tabs_().filter(function (t) { return t.title.replace(/\s/g, '') === ARCHIVE_TAB; })[0];
  if (!arch) return 0;
  const body = mailBody_();
  const ents = entries_(body);
  const extra = ents.length - KEEP;
  if (extra <= 0) return 0;
  const cutoff = Utilities.formatDate(new Date(Date.now() - KEEP_HOURS * 3600000), 'Asia/Seoul', 'yyyy-MM-dd HH:mm');
  let n = 0;
  while (n < extra && ents[n].at < cutoff) n++;
  if (!n) return 0;
  const ab = body_(arch.id);
  ents.slice(0, n).forEach(function (e) { appendTo2_(ab, e); });
  writeEntries_(body, ents.slice(n));
  return n;
}
function appendTo2_(body, e) {
  body.appendParagraph(head_(e.at, e.who, e.to)).setHeading(P_().HEADING2);
  String(e.text || '').split('\n').forEach(function (l) { body.appendParagraph(l || ' ').setHeading(P_().NORMAL); });
}

// 탭 본문을 문단 목록으로 다시 쓴다. 섹션의 마지막 단락은 지울 수 없어 남겨 두고 재사용한다.
function writeLines_(body, lines) {
  const T = DocumentApp.ElementType;
  if (!lines.length) lines = [{ t: '', head: false }];
  while (body.getNumChildren() > 2) body.getChild(body.getNumChildren() - 2).removeFromParent();
  const firstEl = body.getChild(0);
  if (firstEl.getType() !== T.PARAGRAPH) throw new Error('이 탭은 문단으로 된 글만 편집할 수 있습니다.');
  const useLast = body.getNumChildren() > 1 && body.getChild(body.getNumChildren() - 1).getType() === T.PARAGRAPH;
  const lastEl = useLast ? body.getChild(body.getNumChildren() - 1) : null;
  const mid = useLast ? lines.slice(1, lines.length - 1) : lines.slice(1);
  put_(firstEl.asParagraph(), lines[0]);
  let pos = 1;
  mid.forEach(function (l) {
    body.insertParagraph(pos++, l.t || ' ').setHeading(l.head ? P_().HEADING2 : P_().NORMAL);
  });
  if (lastEl) put_(lastEl.asParagraph(), lines.length > 1 ? lines[lines.length - 1] : { t: '', head: false });
}

function put_(p, line) {
  p.setHeading(line.head ? P_().HEADING2 : P_().NORMAL);
  p.setText(line.t || ' ');
}

function writeEntries_(body, ents) {
  const lines = [];
  prefix_(body).forEach(function (t) { lines.push({ t: t, head: false }); });
  ents.forEach(function (e) {
    lines.push({ t: head_(e.at, e.who, e.to), head: true });
    String(e.text || '').split('\n').forEach(function (l) { lines.push({ t: l, head: false }); });
  });
  writeLines_(body, lines);
}

function updateEntry_(body, index, who, to, text) {
  const ents = entries_(body);
  const e = ents[Number(index)];
  if (!e) throw new Error('수정할 글을 찾지 못했습니다.');
  e.who = s_(who) || '나';
  e.to = s_(to);
  e.text = String(text == null ? '' : text).replace(/\r\n/g, '\n').replace(/\s+$/, '');
  writeEntries_(body, ents);
}

function deleteEntry_(body, index) {
  const ents = entries_(body);
  if (!ents[Number(index)]) throw new Error('지울 글을 찾지 못했습니다.');
  ents.splice(Number(index), 1);
  writeEntries_(body, ents);
}

function saveText_(body, text) {
  const lines = String(text == null ? '' : text).replace(/\r\n/g, '\n').replace(/\s+$/, '')
    .split('\n').map(function (l) { return { t: l, head: HEAD.test(l) }; });
  writeLines_(body, lines);
}

// ---------- 웹앱 화면용 ----------
function apiGet() {
  return guard_(function () {
    let title = '';
    try { title = doc_().getName(); } catch (e) {}
    return { ok: true, title: title, tabs: tabs_() };
  });
}

function apiTab(tabId) {
  return guard_(function () {
    const list = tabs_();
    const cur = list.filter(function (t) { return t.id === String(tabId); })[0] || list[0];
    const body = body_(cur.id);
    if ((cur.title || '').replace(/\s/g, '') === MAIL_TAB.replace(/\s/g, '')) {
      return { ok: true, kind: 'mail', id: cur.id, title: cur.title, entries: pub_(entries_(body)) };
    }
    return { ok: true, kind: 'doc', id: cur.id, title: cur.title, text: body.getText() };
  });
}

function apiAppend(o) {
  return guard_(function () {
    o = o || {};
    const text = String(o.text || '').trim();
    if (!text) throw new Error('내용을 입력해 주세요.');
    appendTo_(mailBody_(), o.who, o.to, text);
    archive_();
    return { ok: true };
  });
}

function apiUpdateEntry(tabId, index, o) {
  return guard_(function () {
    o = o || {};
    updateEntry_(body_(tabId), index, o.who, o.to, o.text);
    return { ok: true };
  });
}

function apiDeleteEntry(tabId, index) {
  return guard_(function () {
    deleteEntry_(body_(tabId), index);
    return { ok: true };
  });
}

function apiSaveText(tabId, text) {
  return guard_(function () {
    saveText_(body_(tabId), text);
    return { ok: true };
  });
}

// ---------- 웹앱 라우팅 (기존 주소·토큰 그대로) ----------
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.k !== TOKEN) return json_({ ok: false, error: 'forbidden' });
  if (p.format === 'text') return ContentService.createTextOutput(readText_());
  if (p.format === 'json') {
    const body = p.tab ? body_(p.tab) : mailBody_();
    const tabs = tabs_();
    // all=1 이면 탭마다 본문도 싣는다(Claude CLI·PWA가 한 번에 읽도록)
    if (p.all) tabs.forEach(function (t) { t.text = body_(t.id).getText(); });
    return json_({ ok: true, tabs: tabs, entries: pub_(entries_(body)) });
  }
  const tpl = HtmlService.createTemplateFromFile('page');
  tpl.k = TOKEN;
  return tpl.evaluate().setTitle('우편함').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

// 본문은 JSON: {k, who, to, text} 또는 {k, op:'update'|'delete', index, who, to, text}
//   {k, op:'set_tab', tab(id·제목), text} 탭 본문 통째로 바꾸기(우편함 제외) · {k, op:'archive'} 보관만
function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.k !== TOKEN) throw new Error('bad token');
    if (d.op === 'set_tab') {
      if (tabId_(d.tab) === tabId_(MAIL_TAB)) throw new Error('우편함은 글 단위로만 씁니다.');
      saveText_(body_(d.tab), d.text);
      return json_({ ok: true });
    }
    if (d.op === 'archive') return json_({ ok: true, moved: archive_() });
    if (d.op === 'append_tab') return json_(appendTab_(d)); if (d.op === 'update') {
      updateEntry_(mailBody_(), d.index, d.who, d.to, d.text);
      return json_({ ok: true });
    }
    if (d.op === 'delete') {
      deleteEntry_(mailBody_(), d.index);
      return json_({ ok: true });
    }
    append(d.who, d.text, d.k, d.to);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  }
}

// 소스 담기: 지정 탭 맨 아래에 한 줄 추가 (dedupKey가 이미 있으면 건너뜀)
function appendTab_(d) {
  if (d.k !== TOKEN) throw new Error('bad token');
  const line = String(d.line == null ? '' : d.line).trim();
  if (!line) throw new Error('empty');
  const b = body_(d.tabId);
  const key = s_(d.dedupKey);
  if (key && b.getText().indexOf(key) >= 0) return { ok: true, skipped: true };
  b.appendParagraph(line).setHeading(P_().NORMAL);
  return { ok: true, added: true };
}

function getText(k) {
  if (k !== TOKEN) throw new Error('bad token');
  return readText_();
}
