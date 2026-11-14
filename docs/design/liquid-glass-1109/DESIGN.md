---
name: Labre (iOS 26 Liquid Glass 시안 v3)
description: 대학생 개인 AI 비서. 유리는 조작 층에만, 읽는 것은 하얗고 불투명하게.
colors:
  bg: "#FFFFFF"
  grouped: "#F4F4F7"
  card: "#FFFFFF"
  ink: "#111114"
  ink-2: "#4E4E55"
  ink-3: "#67676E"
  bubble-in: "#F1F1F4"
  accent: "#0F7B5F"
  accent-ink: "#0B6A51"
  accent-soft: "#E4F3EC"
  urgent: "#B0300C"
  warn: "#7E5300"
  warn-soft: "#FFF1CF"
  danger: "#C4161C"
  glass-solid: "#EEEEF2"
  dark-bg: "#000000"
  dark-card: "#1C1C1E"
  dark-ink: "#F5F5F7"
  dark-ink-2: "#CACAD1"
  dark-ink-3: "#A2A2AA"
  dark-bubble-in: "#232327"
  dark-bubble-out: "#17795D"
  dark-accent: "#3CCB9C"
  dark-on-accent: "#00160E"
  dark-urgent: "#FF8A6E"
  dark-glass-solid: "#2A2A2E"
typography:
  large-title:
    fontFamily: "SF Pro, Apple SD Gothic Neo, system-ui"
    fontSize: "34px"
    fontWeight: 700
    lineHeight: "41px"
    letterSpacing: "-0.024em"
  title:
    fontFamily: "SF Pro, Apple SD Gothic Neo, system-ui"
    fontSize: "27px"
    fontWeight: 700
    lineHeight: "34px"
  card-title:
    fontFamily: "SF Pro, Apple SD Gothic Neo, system-ui"
    fontSize: "21px"
    fontWeight: 700
    lineHeight: "28px"
  body:
    fontFamily: "SF Pro, Apple SD Gothic Neo, system-ui"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: "27px"
    letterSpacing: "-0.012em"
  row-title:
    fontFamily: "SF Pro, Apple SD Gothic Neo, system-ui"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: "24px"
  secondary:
    fontFamily: "SF Pro, Apple SD Gothic Neo, system-ui"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "23px"
  meta:
    fontFamily: "SF Pro, Apple SD Gothic Neo, system-ui"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: "20px"
  caption:
    fontFamily: "SF Pro, Apple SD Gothic Neo, system-ui"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: "20px"
  tab-label:
    fontFamily: "SF Pro, Apple SD Gothic Neo, system-ui"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: "15px"
  status-line:
    fontFamily: "SF Pro, Apple SD Gothic Neo, system-ui"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: "24px"
  dateline:
    fontFamily: "SF Pro, Apple SD Gothic Neo, system-ui"
    fontSize: "25px"
    fontWeight: 700
    lineHeight: "32px"
    letterSpacing: "0"
rounded:
  chip: "7px"
  bubble: "22px"
  bubble-tail: "8px"
  task-card: "22px"
  group: "26px"
  approval: "28px"
  sheet: "38px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  xxl: "24px"
  page-x: "16px"
  touch: "44px"
components:
  bubble-out:
    backgroundColor: "{colors.accent}"
    textColor: "#FFFFFF"
    rounded: "{rounded.bubble}"
    padding: "11px 15px"
  bubble-in:
    backgroundColor: "{colors.bubble-in}"
    textColor: "{colors.ink}"
    rounded: "{rounded.bubble}"
    padding: "11px 15px"
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "#FFFFFF"
    rounded: "{rounded.pill}"
    height: "50px"
  button-secondary:
    backgroundColor: "rgba(118,118,128,.11)"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "50px"
  chip-urgent:
    backgroundColor: "{colors.urgent}"
    textColor: "#FFFFFF"
    rounded: "{rounded.chip}"
    height: "24px"
  chip-neutral:
    backgroundColor: "rgba(118,118,128,.11)"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.chip}"
    height: "24px"
  approval-card:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.approval}"
    padding: "18px"
  glass-circle:
    rounded: "{rounded.pill}"
    size: "44px"
  tab-bar:
    rounded: "{rounded.pill}"
    height: "62px"
---

## v3 변경 기록 (2026-11-10, 캔버스 댓글 → 결정)

캔버스: [아티팩트 주소 가림] (캔버스 그림은 v2 그대로 두고, v3는 이 문서가 기준이다. 앱 적용 카드는 맨 아래 "앱 적용" 절)

| 날짜 | 위치 | 사용자 말(원문) | v3 결정 |
|---|---|---|---|
| 11/10 | 입력 중과 + 메뉴 › "강의 녹음" | [주인 지시 원문 가림] | 탭 바를 4칸(대화·이번 주·녹음·설정)으로. + 메뉴는 없애고 + 는 파일 첨부를 바로 연다. 가정: "네비게이션 바" = 화면 아래 떠 있는 탭 바(그 화면에서 + 메뉴 바로 밑에 보이는 막대) |
| 11/10 | 작업 진행과 승인(다크) › "허용 범위" 1회·이번 작업·기간·항상 | [주인 지시 원문 가림] | 허용 범위 고르기 줄을 없앤다. 승인 버튼은 "항상"으로 보낸다. 예외(바꾸지 않음): AI가 쓴 과제 제출 카드는 CLAUDE.md 규칙 4·DECISIONS Q-23대로 확인 두 개 + 1회만 |
| 11/10 | 금고 › "Face ID로 열림 · 5분 뒤 잠겨요" | [주인 지시 원문 가림] | 그 칩을 지운다. 같은 종류(학생이 할 일이 없는 기계 상태 안내: 잠금 방식, 자동 잠금 시간)는 어느 화면에도 두지 않는다. 설정의 금고 행 보조 문구도 "학교 계정 n개"만 |
| 11/10 | 마감 상세 › "11월 10일 (화) 23:59" | [주인 지시 원문 가림] | 원인: 25pt 굵은 날짜 줄에 고정폭 숫자(tabular-nums)와 음수 자간(-0.02em)이 같이 걸려 숫자 사이만 벌어진다. 날짜 큰 줄은 자간 0, 비례 숫자(dateline). 고정폭 숫자는 세로 정렬이 필요한 열에만. 앱 적용 때 확대 캡처로 눈으로 확인한다 |
| 11/09 | 작업 진행과 승인 › 상태 안내 말풍선 | [주인 지시 원문 가림] | 17/24로(v2 반영, 유지). 그때 같이 바꾼 것(승인 대기 중 작업 카드의 라이브 뷰·중지 버튼 숨김, 반쯤 가려진 질문 말풍선 뺌)은 11/10 [주인 지시 원문 가림]로 받아들여진 것으로 본다 |
| 11/09 | 대화 마감 답 › 마감 묶음 | [주인 지시 원문 가림] | 오른쪽 열의 시각과 D-day를 한 줄로(v2 반영, 유지) |
| 11/09 | (대화) 기억 탭 | [주인 지시 원문 가림] | 탭에서 빼고 설정 안 최소 화면(v2 반영, 유지) |
| 11/09 | (대화) 날짜 칸 | [주인 지시 원문 가림] | 사용자가 나중에 정한다. 이번 주 화면의 날짜 띠(월 9 · 화 10 …)는 앱에 아직 넣지 않는다. 마감 상세 날짜 줄의 자간만 11/10 댓글대로 고친다 |
| - | 남은 검수 질문 | 승인 카드가 떠 있는 동안 탭 바를 내릴지 | 답 없음. v2대로 내린다(바꾸기 쉬운 결정) |

# Design System: Labre (iOS 26 Liquid Glass 시안 v3)

## Overview
대화방 하나가 집인 대학생 비서. iOS 26 Liquid Glass를 HIG대로 따른다: 유리는 손이 닿는 조작·내비게이션 층(떠 있는 4칸 탭 바, 원형 버튼, 제목 칩, 입력창, 시트)에만 있고, 읽는 것(말풍선, 마감 묶음, 작업 카드, 승인 카드, 목록)은 하얗고 불투명하다. 고유 장치는 택배 배송 조회처럼 시각이 찍힌 작업 단계 기록과, 시각·D-day를 늘 오른쪽 고정 열에 두는 마감 묶음이다. 시안 출처: Design 캔버스 아티팩트(v2 그림) + 이 문서(v3 결정).

## Colors
### Primary
- Labre 초록 #0F7B5F (다크 #3CCB9C): 한 화면의 주요 행동 하나(보내기, 승인, 내가 할게, LMS에서 영상 보기). 예외: 보낸 말풍선(정체성 색), 선택된 탭 글자(#0B6A51, 시스템 tint).
### Neutral
- 바탕 #FFFFFF, 목록 화면 #F4F4F7, 받은 말풍선 #F1F1F4. 글자 #111114 / #4E4E55 / #67676E (흰 바탕 18.9 / 8.3 / 5.6:1).
- 다크: #000 바탕, #1C1C1E 카드, #232327 받은 말풍선, 글자 #F5F5F7 / #CACAD1 / #A2A2AA.
- 명암 높이기: 보조 글자 한 단계 진하게, 구분선·유리 테두리 진하게(라이트·다크 각각 한 벌).
### Named Rules
- **초록은 하나.** 한 화면에 색 있는 행동은 하나뿐.
- **긴급도는 고정 단계.** D-0·D-1만 진한 채움 칩(#B0300C, 흰 글자 6.4:1), D-2 이상은 회색 칩. 흑백에서도 구분된다.
- **유리에는 고유 색이 없다.** 유리 면은 뒤 콘텐츠를 받는다. 투명도 줄이기에서는 #EEEEF2 / #2A2A2E 불투명.

## Typography
SF Pro + Apple SD Gothic Neo 한 가족. 본문 19(이전 18에서 사용자 요청으로 한 단계 위), 목록 제목 18/600, 메타·시각 15, 최소 14. 탭 라벨 12/600. Dynamic Type을 따른다.
### Hierarchy
큰 제목 34 → 제목 27 → 날짜 큰 줄 25/700 → 카드 제목 21 → 본문 19 → 목록 제목 18 → 상태 안내 17 → 보조 16 → 메타 15 → 캡션 14.
### Named Rules
- **시각은 오른쪽 열.** 마감 시각과 D-day는 행의 오른쪽 고정 폭 열에, `tabular-nums`로.
- **날짜 줄은 자간 0 (v3).** 날짜·시각이 문장이나 큰 줄에 섞이면 자간 0, 비례 숫자. `tabular-nums`는 세로로 맞춰야 하는 열(이번 주 오른쪽 시각 열, 단계 기록 시각 열, 녹음 타이머)에만 쓴다. 음수 자간은 숫자가 없는 큰 제목에만.

## Layout
4 단위 간격(4·8·12·16·20·24). 화면 좌우 16. 목록은 inset grouped(모서리 26), 같은 묶음 안 8, 묶음 사이 20. 대화는 아래부터 쌓이고, 위쪽은 스크롤 가장자리 효과(흰색 페이드+약한 흐림)로 칩 아래 대비를 지킨다. 탭 바는 좌우 20, 아래 22에 떠 있다. 승인 대기 중에는 탭 바를 내리고 승인 카드가 입력창 바로 위에 선다.

## Elevation & Depth
- 유리: 반투명 채움 + blur 14 / saturate 1.8 + 위쪽 1px 하이라이트 + 0.5px 테두리 + 부드러운 그림자(0 8 24 / 12%). 앱에서는 GlassView(expo-glass-effect)가 그리고, 쓸 수 없거나 투명도 줄이기면 불투명 대체.
- 승인 카드: 불투명 + 0 12 32 그림자. 콘텐츠 층에는 그림자를 쓰지 않는다.
### Named Rules
- **유리 위에 유리 없음.** 시트 안 버튼은 일반 버튼, 승인 카드는 불투명.

## Shapes
동심 모서리: 말풍선 22(꼬리 쪽 8), 작업 카드 22, 목록 묶음 26, 승인 카드 28, 시트 38(가장자리 8 띄움), 원형 44/50, 캡슐 = 높이÷2, 칩 7.

## Components
### Buttons
대화 안 상태 안내 말풍선(작업 카드 바로 위 한 문장)은 본문보다 한 단계 작은 17/24. 주요 행동은 초록 캡슐 50, 보조는 회색 채움 캡슐 50. 위쪽 조작은 44 원형 유리, 입력창 + 는 캡슐 안 왼쪽 34 단추(D-159).
### Chips
D-day 칩 24 높이(긴급은 채움, 나머지 회색), 출처 칩(LMS·학사) 회색. 대화 안 마감 묶음에서는 시각과 D-day 칩을 오른쪽 열에 한 줄로 나란히 둔다(줄바꿈 금지, 두 줄로 쌓지 않는다). 할 일이 없는 기계 상태를 알리는 칩(잠금 방식, 자동 잠금 시간 등)은 두지 않는다(v3).
### Cards / Containers
작업 진행 카드(받은 말풍선 색, 단계 기록 + 라이브 뷰·중지. 승인 카드가 떠 있는 동안은 카드 버튼을 숨기고 위쪽 “작업 중” 칩과 승인 카드의 취소가 그 역할을 맡는다), 승인 카드(무엇을/어디에/어떤 값으로, 취소·승인. v3: 허용 범위 고르기 없음, 승인은 “항상”으로 보낸다. AI가 쓴 과제 제출 카드만 확인 두 개 + 1회).
### Inputs / Fields
입력창 = 좌우 여백 20의 가로로 긴 50 높이 캡슐 유리 하나(D-159, 피클 레퍼런스). 안 왼쪽 +(누르면 파일 첨부를 바로 연다. 메뉴 없음), 안 오른쪽 아래 보내기 원. 빈 칸·한 줄은 늘 50이고 줄이 늘 때만 한 줄씩 커진다(최대 6줄). 대화는 입력창·탭 바 뒤로 화면 끝까지 이어지고 맨 아래만 옅게 흐려진다. 글이 있으면 초록 보내기. 시안의 마이크(받아쓰기)는 기능이 생길 때까지 앱에 넣지 않고, 빈 칸이면 보내기를 흐리게 둔다. 강의 녹음은 탭 바의 “녹음” 칸(v3).
### Navigation
떠 있는 알약 탭 바 4칸(대화·이번 주·녹음·설정, v3), 글자 없이 20pt 아이콘만(칸 이름은 화면 낭독, D-159), 선택 칸은 진한 알약 + 초록 채운 아이콘. 스크롤 시 줄어듦. 녹음 칸은 강의 녹음 화면(녹음 전에는 시작 버튼, 녹음 중이면 타이머·표시·끝). 금고·알림 루틴·“Labre가 기억하는 것”은 설정 안 하위 화면(뒤로 가기, 탭 바는 설정 선택 그대로). 기억 화면은 기억 문장, 근거(학생이 한 말 인용과 날짜), 지우기만 둔다. 버전 되돌리기·편집은 두지 않는다.
### 작업 단계 기록 (Signature)
행 = 시각(46, 고정폭) · 점(18) · 내용. 완료 점 회색, 현재 점은 진한 잉크 + 링과 굵은 글자(초록은 주요 행동에만), 다음 단계는 빈 점과 흐린 글자. 읽음은 보낸 말풍선 왼쪽 아래(카카오톡 위치). 대화 작업 카드와 라이브 뷰 시트에서 같은 모양.

## Do's and Don'ts
### Do:
- 유리는 탭 바·원형 버튼·칩·입력창·시트에만.
- 마감은 과목별 묶음, 첫 줄 요약, 없는 과목은 각주.
- 투명도 줄이기·명암 높이기·동작 줄이기를 모든 유리 요소에서 확인.
- 날짜 줄·작은 글자 간격은 캡처를 확대해 눈으로 확인(v3).
### Don't:
- 말풍선, 카드, 목록 행, 설정 패널을 유리로 만들지 않는다.
- 색을 장식에 쓰지 않는다. 빠른 질문 칩을 두지 않는다.
- 같은 정보를 두 번 쓰지 않는다(D-1 칩 옆에 "내일"을 또 쓰지 않음).
- 할 일이 없는 상태 안내 칩·문구를 두지 않는다(v3, 금고 "Face ID로 열림 · 5분 뒤 잠겨요").
- 사용자가 나중에 정한다고 한 것(이번 주 날짜 띠)을 미리 앱에 넣지 않는다.

Not canonized: 시안의 가짜 웹 화면(라이브 뷰 안 학사 사이트)은 예시 콘텐츠일 뿐 시스템 규칙이 아니다. 시안의 기능은 지금 앱 기능을 지우지 않는다(설정의 구독·AI 데이터 공유·연결 해제 등은 시안에 없어도 그대로 두고 묶음 순서만 시안을 따른다).

## 앱 적용 (덩어리 7, 앱 레인 카드)
순서와 의존(앱 레인 안에서는 차례로 돈다). 모든 카드는 시뮬레이터 캡처 6벌(라이트·다크·명암 높이기·투명도 줄이기·동작 줄이기·가장 큰 글자, `scripts/qa/lg-shots.sh`)과 qa-flows PASS가 없으면 pass가 아니다. 실기기 확인은 사용자가 나중에 정한다.

| 카드 | 내용 | 의존 |
|---|---|---|
| D-88 | 바탕: v3 색·글자 토큰(날짜 줄 자간 0), 유리 부품과 불투명 대체, 손쉬운 사용 설정 훅, 공용 스위치·세그먼트·시트, 캡처 도구 | 없음 |
| D-89 | 탭 바 4칸(대화·이번 주·녹음·설정), 기억·알림 루틴·금고를 설정 하위로, 녹음 탭 대기 화면, 대화 헤더 버튼·녹음 알약 정리 | D-88 |
| D-90 | 대화 화면: 유리 제목 칩·가장자리 페이드, 입력창 유리(+ = 파일 첨부), 말풍선·상태 안내 17 | D-89 |
| D-91 | 작업 단계 기록·작업 중 칩, 승인 카드 입력창 위(탭 바 내림, 허용 범위 고르기 삭제), 라이브 뷰 진행 기록 (risk high) | D-90 |
| D-92 | 이번 주·마감 상세: 오른쪽 열 한 줄, 날짜 줄 자간 고침(확대 캡처 전후), 날짜 띠는 넣지 않음 | D-89 |
| D-93 | 설정과 하위 화면: 묶음 순서, 기억 최소 화면, 알림 루틴, 금고는 상태 칩 없이 공용 부품만 | D-89 |
| D-94 | 마무리 점검: 모든 유리 요소 손쉬운 사용 확인, 전 화면 큰 글자, 사용자 검수용 몽타주 | D-91·D-92·D-93 |

앱 적용 때 정한 것(사용자 댓글이 아닌 구현 판단): 시안의 받아쓰기 마이크는 기능이 없어 넣지 않는다. 금고 화면 코드(보안 경계)는 고치지 않고 공용 부품으로만 모양을 바꾼다. 시트는 시스템 formSheet로 바꾸지 않고 모양만 맞춘다. 승인 = "항상"이지만 지금 워커는 앱이 쓴 scope로 허가를 넓히지 않아 실제로는 매번 다시 묻는다(서버 쪽 적용은 이 카드들 밖).

적용 끝(D-94, 7/7): 모든 유리 요소(탭 바, 제목 칩, 작업 중 칩, 입력창 +·캡슐·보내기, 헤더 원형 버튼, 시트 넷)를 투명도 줄이기·명암 높이기·동작 줄이기·가장 큰 글자에서 다시 확인했다. 캡처는 `.qa/lg-sweep-<장면>-{light,dark,contrast,transparency,motion,large}.jpg` 43장면 258장, 모드별 몽타주는 `.qa/lg-sweep-mont/<모드>-aa..af.jpg`(8칸). 사용자 실기기 확인은 나중.
