// 피클-클로드 우편함: 구글 문서 하나를 나·피클·Claude가 같이 쓰는 기록장
// 배포본은 DOC_ID·TOKEN을 실제 값으로 바꿔 넣는다(이 저장소에는 넣지 않음).
const DOC_ID = '__DOC_ID__';
const TOKEN = '__TOKEN__';
const HEAD = /^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}) · (.+?)(?: → (.+))?$/;

function readText_() {
  return DocumentApp.openById(DOC_ID).getBody().getText();
}

// 글 머리 줄("시각 · 쓴쪽[ → 받는쪽]")로 끊어 글 목록을 만든다. 첫 머리 줄 앞의 글은 무시.
function entries_() {
  const out = [];
  let cur = null;
  readText_().split('\n').forEach(function (line) {
    const m = line.match(HEAD);
    if (m) {
      cur = { at: m[1], who: m[2].trim(), to: (m[3] || '').trim(), text: '' };
      out.push(cur);
    } else if (cur) {
      cur.text += (cur.text ? '\n' : '') + line;
    }
  });
  out.forEach(function (e) { e.text = e.text.replace(/\s+$/, ''); });
  return out;
}

function append(who, text, k, to) {
  if (k !== TOKEN) throw new Error('bad token');
  text = String(text || '').trim();
  if (!text) throw new Error('empty');
  const body = DocumentApp.openById(DOC_ID).getBody();
  const t = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm');
  const head = t + ' · ' + (who || '나') + (to ? ' → ' + to : '');
  body.appendParagraph(head).setHeading(DocumentApp.ParagraphHeading.HEADING2);
  text.split('\n').forEach(function (line) {
    body.appendParagraph(line).setHeading(DocumentApp.ParagraphHeading.NORMAL);
  });
  return 'ok';
}

function getText(k) {
  if (k !== TOKEN) throw new Error('bad token');
  return readText_();
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  const p = e.parameter || {};
  if (p.k !== TOKEN) return json_({ ok: false, error: 'forbidden' });
  if (p.format === 'text') return ContentService.createTextOutput(readText_());
  if (p.format === 'json') return json_({ ok: true, entries: entries_() });
  const tpl = HtmlService.createTemplateFromFile('page');
  tpl.k = TOKEN;
  tpl.text = readText_();
  return tpl.evaluate().setTitle('우편함').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

// 본문은 JSON 문자열(text/plain으로 보내도 됨): {k, who, to, text}
function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    append(d.who, d.text, d.k, d.to);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  }
}
