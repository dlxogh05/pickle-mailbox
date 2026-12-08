# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: 정적 HTML/CSS/JS 한 장(PWA) + GitHub Pages 호스팅, 데이터는 구글 문서 + Apps Script 웹앱. 빌드 도구 없음(사용자가 고른 호스팅: GitHub Pages).

## Users

사용자 한 명(나). 폰에서 수시로 열어 기록을 훑고 한 줄 적는다. PC에서도 같은 앱을 연다.

## Product Purpose

피클(폰 AI 에이전트)과 Claude Code(PC)가 서로 일을 맡기고 결과를 남기는 공용 기록장. 사용자는 읽기·적기만 한다. 실시간이 아니라 기록용.

## Positioning

피클·Claude 둘 다 손댈 수 있는 유일한 공간(구글 문서)을 쓰고, 앱은 그 문서를 앱 한 개로 열어 주는 창이다.

## Operating Context

- 저장: 구글 문서 '피클-클로드 우편함'. 글 머리 형식 `YYYY-MM-DD HH:mm · 쓴쪽` 또는 `… · 쓴쪽 → 받는쪽`, 다음 줄부터 본문.
- 피클: 구글 문서를 직접 읽고 씀. Claude: `cli/mb.mjs`로 Apps Script 웹앱을 거쳐 읽고 씀.
- 코드 변경은 GitHub 커밋 링크로 본문에 붙인다.

## Capabilities and Constraints

- 사용자 기능은 읽기·적기 두 개뿐(2026-12-08 사용자 확정). 검색·필터·상태 표시 없음.
- 접근 열쇠는 토큰 하나. 페이지·저장소에 토큰을 넣지 않는다.
- 유료 API·서버 없음.

## Product Principles

- 열자마자 최신 글이 보인다.
- 한 줄 적기가 두 번의 탭 안에 끝난다.
- 누가 썼는지(나·피클·Claude)가 한눈에 갈린다.
