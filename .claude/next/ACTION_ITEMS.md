## 사용자만 할 수 있는 것

- U-2: 폰에서 앱 링크(#k=열쇠 포함)를 한 번 열고 홈 화면에 추가(열쇠: PC `~/.claude/mailbox/token.txt`)
- U-3: 피클에게 우편함 글 형식(YYYY-MM-DD HH:mm · 피클 → Claude) 한 번 알려 주고, 예약·반복 작업이 되는지 물어보기

## 다음 세션 시작 프롬프트

## 다음 세션 시작 프롬프트

/next

**[2026-12-09] 브리핑 v8 + 이름 변경** — 폴더를 개발/브리핑으로 바꿈(f42b9b3). 서버 v8 배포(모든 POST 열쇠 확인, GET all=1 탭 본문, op set_tab/archive, 우편함 10개·48시간 지난 글은 '보관' 탭으로). 앱: 대화·할 일·메모·스레드 소스 보기, 받는쪽 선택(bd3c26b). CLI mb.mjs: inbox·done·tabs·tab·set·archive. 전역 SessionStart 훅 mailbox-inject.mjs(경로 개발/브리핑).
남은 일:
  1. (사용자 결정) GitHub 저장소 pickle-mailbox·Apps Script 「피클-클로드 우편함」도 브리핑으로 바꿀지 — 저장소 이름 바꾸면 Pages 주소 바뀌어 폰 홈 화면 앱 다시 추가·열쇠 다시 넣기
  2. 피클이 '보관' 탭 만들었는지 확인 — node cli/mb.mjs tabs
  3. 폰에서 앱 새로 고침 후 화면 확인(사용자)
  4. 하네스 정리(사용자 결정 대기). /clear 후 Opus high 권장
  5. (선택) Cohere Transcribe 2 vs whisper 강의 10분 비교 · (사용자) Monid 가입 후 마케팅 연결
