## 사용자만 할 수 있는 것

- U-2: 폰에서 앱 링크(#k=열쇠 포함)를 한 번 열고 홈 화면에 추가(열쇠: PC `~/.claude/mailbox/token.txt`)
- U-3: 피클에게 우편함 글 형식(YYYY-MM-DD HH:mm · 피클 → Claude) 한 번 알려 주고, 예약·반복 작업이 되는지 물어보기

## 다음 세션 시작 프롬프트

## 다음 세션 시작 프롬프트

/next

**[2026-12-09] 브리핑(피클-우편함) v8** — 서버 v8 배포(피클 v7 위에 덧붙임: 모든 POST 열쇠 확인, GET all=1 탭 본문, op set_tab/archive, 우편함 10개 유지·48시간 지난 글은 '보관' 탭으로). 앱: 대화·할 일·메모·스레드 소스 보기, 받는쪽 선택(bd3c26b, Pages 배포). CLI mb.mjs: inbox·done·tabs·tab·set·archive. 전역 SessionStart 훅 mailbox-inject.mjs 추가.
남은 일:
  1. 피클이 '보관' 탭 만들었는지 확인(없으면 보관 이동 꺼짐) — node cli/mb.mjs tabs
  2. 폰에서 앱 새로 고침 후 화면 확인(사용자)
  3. 하네스 정리(사용자 결정 대기): CLAUDE.md 강조어·"다시 확인"류 규칙 제거, 단계 규칙→목표·완료 기준, 대화마다 붙는 훅 축소. /clear 후 Opus high 권장
  4. (선택) Cohere Transcribe 2 vs whisper-large-v3 강의 10분 비교 → lecture 스킬 교체 여부
  5. (사용자) Monid 가입·키 발급 시 마케팅 트렌드 수집에 연결
