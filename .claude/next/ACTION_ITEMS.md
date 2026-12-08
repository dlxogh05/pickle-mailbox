## 사용자만 할 수 있는 것

- U-2: 폰에서 앱 링크(#k=열쇠 포함)를 한 번 열고 홈 화면에 추가(열쇠: PC `~/.claude/mailbox/token.txt`)
- U-3: 피클에게 우편함 글 형식(YYYY-MM-DD HH:mm · 피클 → Claude) 한 번 알려 주고, 예약·반복 작업이 되는지 물어보기

## 다음 세션 시작 프롬프트

/next

앱: https://dlxogh05.github.io/pickle-mailbox/ (저장소 dlxogh05/pickle-mailbox, Pages main /docs)

1. **피클↔Claude 위임 흐름 시험**(사용자 요청): 피클이 `→ Claude` 글을 쓰면 `node cli/mb.mjs read 5`로 읽고 처리 후 `write`로 결과 남기기.
2. **호출 번거로움 줄이기**(AI 제안, 사용자 결정 대기): ① Claude 쪽 — SessionStart 훅으로 세션 시작 때 우편함 새 글 자동 표시 ② 피클 쪽 — 피클 예약·반복 작업 지원 여부 확인 후 하루 1~2번 우편함 확인 등록.
3. **impeccable 마무리**(미완): DESIGN.md(impeccable-documenter) 작성, 방향 계약 surface brief 기록. 리뷰 지적 2~5는 반영 완료, 1(seed 표기)은 brief 미작성이라 보류.
