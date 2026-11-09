---
name: Labre (iOS 26 Liquid Glass 시안)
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

# Design System: Labre (iOS 26 Liquid Glass 시안)

## Overview
대화방 하나가 집인 대학생 비서. iOS 26 Liquid Glass를 HIG대로 따른다: 유리는 손이 닿는 조작·내비게이션 층(떠 있는 3칸 탭 바, 원형 버튼, 제목 칩, 입력창, 시트)에만 있고, 읽는 것(말풍선, 마감 묶음, 작업 카드, 승인 카드, 목록)은 하얗고 불투명하다. 고유 장치는 택배 배송 조회처럼 시각이 찍힌 작업 단계 기록과, 시각·D-day를 늘 오른쪽 고정 열에 두는 마감 묶음이다. 시안 출처: 작업 폴더 `gen/common.py`, `gen/screens.py` (Design 캔버스 아티팩트). 앱 코드에는 아직 적용하지 않았다.

## Colors
### Primary
- Labre 초록 #0F7B5F (다크 #3CCB9C): 한 화면의 주요 행동 하나(보내기, 제출 승인, 내가 할게, LMS에서 영상 보기). 예외: 보낸 말풍선(정체성 색), 선택된 탭 글자(#0B6A51, 시스템 tint).
### Neutral
- 바탕 #FFFFFF, 목록 화면 #F4F4F7, 받은 말풍선 #F1F1F4. 글자 #111114 / #4E4E55 / #67676E (흰 바탕 18.9 / 8.3 / 5.6:1).
- 다크: #000 바탕, #1C1C1E 카드, #232327 받은 말풍선, 글자 #F5F5F7 / #CACAD1 / #A2A2AA.
### Named Rules
- **초록은 하나.** 한 화면에 색 있는 행동은 하나뿐.
- **긴급도는 고정 단계.** D-0·D-1만 진한 채움 칩(#B0300C, 흰 글자 6.4:1), D-2 이상은 회색 칩. 흑백에서도 구분된다.
- **유리에는 고유 색이 없다.** 유리 면은 뒤 콘텐츠를 받는다. 투명도 줄이기에서는 #EEEEF2 / #2A2A2E 불투명.

## Typography
SF Pro + Apple SD Gothic Neo 한 가족. 본문 19(이전 18에서 사용자 요청으로 한 단계 위), 목록 제목 18/600, 메타·시각 15 고정폭 숫자, 최소 14. 탭 라벨 12/600. Dynamic Type을 따른다.
### Hierarchy
큰 제목 34 → 제목 27 → 카드 제목 21 → 본문 19 → 목록 제목 18 → 보조 16 → 메타 15 → 캡션 14.
### Named Rules
- **시각은 오른쪽 열.** 마감 시각과 D-day는 행의 오른쪽 고정 폭 열에, `tabular-nums`로.

## Layout
4 단위 간격(4·8·12·16·20·24). 화면 좌우 16. 목록은 inset grouped(모서리 26), 같은 묶음 안 8, 묶음 사이 20. 대화는 아래부터 쌓이고, 위쪽은 스크롤 가장자리 효과(흰색 페이드+약한 흐림)로 칩 아래 대비를 지킨다. 탭 바는 좌우 20, 아래 22에 떠 있다. 승인 대기 중에는 탭 바를 내리고 승인 카드가 입력창 바로 위에 선다.

## Elevation & Depth
- 유리: 반투명 채움 + blur 14 / saturate 1.8 + 위쪽 1px 하이라이트 + 0.5px 테두리 + 부드러운 그림자(0 8 24 / 12%).
- 승인 카드: 불투명 + 0 12 32 그림자. 콘텐츠 층에는 그림자를 쓰지 않는다.
### Named Rules
- **유리 위에 유리 없음.** 시트 안 버튼은 일반 버튼, 승인 카드는 불투명.

## Shapes
동심 모서리: 말풍선 22(꼬리 쪽 8), 작업 카드 22, 목록 묶음 26, 승인 카드 28, 시트 38(가장자리 8 띄움), 원형 44/50, 캡슐 = 높이÷2, 칩 7.

## Components
### Buttons
대화 안 상태 안내 말풍선(작업 카드 바로 위 한 문장)은 본문보다 한 단계 작은 17/24. 주요 행동은 초록 캡슐 50, 보조는 회색 채움 캡슐 50. 위쪽 조작은 44 원형 유리, 입력창 + 는 50 원형 유리.
### Chips
D-day 칩 24 높이(긴급은 채움, 나머지 회색), 출처 칩(LMS·학사) 회색. 대화 안 마감 묶음에서는 시각과 D-day 칩을 오른쪽 열에 한 줄로 나란히 둔다(줄바꿈 금지, 두 줄로 쌓지 않는다).
### Cards / Containers
작업 진행 카드(받은 말풍선 색, 단계 기록 + 라이브 뷰·중지. 승인 카드가 떠 있는 동안은 카드 버튼을 숨기고 위쪽 “작업 중” 칩과 승인 카드의 취소가 그 역할을 맡는다), 승인 카드(무엇을/어디에/어떤 값으로, 허용 범위 1회·이번 작업·기간·항상, 취소·제출 승인).
### Inputs / Fields
입력창 = 왼쪽 50 원형 유리 + 오른쪽 50 높이 캡슐 유리. 비면 마이크, 글이 있으면 초록 보내기. 강의 녹음은 + 메뉴.
### Navigation
떠 있는 알약 탭 바 3칸(대화·이번 주·설정), 선택 칸은 진한 알약 + 초록 글자. 스크롤 시 줄어듦. 금고·알림 루틴·“Labre가 기억하는 것”은 설정 안 하위 화면(뒤로 가기, 탭 바는 설정 선택 그대로). 기억 화면은 기억 문장, 근거(학생이 한 말 인용과 날짜), 지우기만 둔다. 버전 되돌리기·편집은 두지 않는다.
### 작업 단계 기록 (Signature)
행 = 시각(46, 고정폭) · 점(18) · 내용. 완료 점 회색, 현재 점은 진한 잉크 + 링과 굵은 글자(초록은 주요 행동에만), 다음 단계는 빈 점과 흐린 글자. 읽음은 보낸 말풍선 왼쪽 아래(카카오톡 위치). 대화 작업 카드와 라이브 뷰 시트에서 같은 모양.

## Do's and Don'ts
### Do:
- 유리는 탭 바·원형 버튼·칩·입력창·시트에만.
- 마감은 과목별 묶음, 첫 줄 요약, 없는 과목은 각주.
- 투명도 줄이기·명암 높이기·동작 줄이기를 모든 유리 요소에서 확인.
### Don't:
- 말풍선, 카드, 목록 행, 설정 패널을 유리로 만들지 않는다.
- 색을 장식에 쓰지 않는다. 빠른 질문 칩을 두지 않는다.
- 같은 정보를 두 번 쓰지 않는다(D-1 칩 옆에 "내일"을 또 쓰지 않음).

Not canonized: 시안의 가짜 웹 화면(라이브 뷰 안 학사 사이트)은 예시 콘텐츠일 뿐 시스템 규칙이 아니다.
