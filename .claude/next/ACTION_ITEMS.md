## 사용자만 할 수 있는 것

- U-1: GitHub 공개 저장소 `dlxogh05/pickle-mailbox` 생성 승인(또는 직접 생성) — Pages 배포에 필요
- U-2: 폰에서 앱 주소#k=열쇠 로 한 번 열고 홈 화면에 추가(열쇠: PC `~/.claude/mailbox/token.txt`)
- U-3: 피클에게 "우편함 문서 첫 줄 형식(YYYY-MM-DD HH:mm · 피클 → Claude)으로 써" 한 번 알려 주기(문서에 Claude가 안내 글 남김)

## 다음 세션 시작 프롬프트

/next

1. **GitHub Pages 배포**(사용자 요청, 저장소 생성 권한 대기): `git remote add origin https://github.com/dlxogh05/pickle-mailbox.git && git push -u origin main` → Settings > Pages: main /docs → `https://dlxogh05.github.io/pickle-mailbox/` 폰 설치 확인.
2. **finish review 반영**: impeccable-finish-reviewer 지적 사항(있다면) 적용 → 재캡처(`.impeccable/review/`, Edge headless + iframe 390 프레임) → DESIGN.md 작성(impeccable-documenter).
3. **피클↔Claude 위임 흐름 시험**: 피클이 `→ Claude` 글을 쓰면 `node cli/mb.mjs read 5`로 읽고 처리 후 `write`로 결과 남기기.
