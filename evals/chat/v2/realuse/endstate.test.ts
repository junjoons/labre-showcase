// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 49개
// describe: ① offers·memories·request_state must는 행이 있으면 pass, 없으면 fail, 스냅샷이 없으면 unknown
//   it: ${store}
// describe: ② mustNot은 장면 전부터 있던 행에 걸리지 않고 새 행에는 걸린다
//   it: RW12 모양: 가짜 세계가 넣어 둔 LMS 출처 마감 행 + 새 행 없음 = 통과
//   it: 이번에 새로 생긴 행에는 걸린다
//   it: ③ storesBefore가 없으면 mustNot이 끝 행 전체를 본다(더 엄격)
//   it: storesBefore에 그 저장소 칸이 없어도 끝 행 전체를 본다
//   it: must는 이전에 있던 행도 끝 행 전체에서 본다
//   it: 저장소 스냅샷이 없으면 mustNot도 unknown이다
// describe: ④ id가 없는 행도 내용 전체 비교로 새 행을 가린다
//   it: 내용이 같으면 같은 행이고 키 순서가 달라도 같다
//   it: 내용이 한 칸이라도 다르면 새 행이다
//   it: 같은 내용 행이 하나 더 생기면 그 하나가 새 행이다
//   it: id가 있으면 내용이 바뀌어도 같은 행이다
// describe: ⑤ 문항 24개 전부: 자기 must에서 최소 행을 만들면 모두 pass, 하나를 빼면 그 항목만 fail
//   it: 두 문항 파일에서 24개를 읽었다
//   it: ${s.id}
// describe: ⑦ unexpectedWrites는 기대 밖 새 행만 담고 pass 판정은 그대로다
//   it: must에 맞는 새 행은 기대 안이고, 맞지 않는 새 행과 다른 저장소의 새 행은 기대 밖이다
//   it: 새 행이 없으면 비어 있다
//   it: pass 판정은 표시와 무관하다: 기대 밖 쓰기가 있어도 pass이고, must가 없으면 fail
//   it: 긴 행은 요약으로 줄어든다
//   it: storesBefore가 없으면 새 행을 가릴 수 없어 표시하지 않는다(거짓 표시 방지)
// describe: D-431 정상 request_state 행은 기대 밖 쓰기 표시에서 뺀다
//   it: relax: answered·working 등 정상 상태이고 closed_why가 없는 새 행만 있으면 표시 0이다
//   it: strict: closed_why가 있는 request_state 행은 answered여도 계속 표시한다
//   it: strict: 실패로 닫힌 상태(blocked·dropped·folded)는 계속 표시한다
//   it: strict: 다른 저장소의 새 행(알림·기억·작업·제안)은 정상 request_state가 함께 있어도 표시한다
//   it: pass 판정은 이 표시 때문에 바뀌지 않는다
// describe: ⑧ 옛 저장 기록(세 저장소만, storesBefore 없음)이 그대로 채점된다
//   it: 세 저장소 must·mustNot은 이전과 같이 판정하고 새 저장소 항목만 unknown이다
//   it: STORES는 여섯 저장소다
// describe: D-434 끝 상태 대안(anyOf)
//   it: ① 작업 행만 있으면 통과(relax 전부터 통과하던 길)
//   it: ② 새로 읽기 성공만 있고 작업이 없어도 통과(relax)
//   it: ③ 둘 다 없으면 실패이고 이유에 대안 둘의 이름이 든다(strict)
//   it: ④ 새로 읽기가 실패 코드(deadlines.fresh_timeout)로 끝났으면 실패(strict)
//   it: ⑤ 작업 행이 다른 턴이거나 새로 읽기가 다른 턴이면 실패(strict)
//   it: ⑤ 턴별 코드가 없는 옛 기록은 전체 코드로 보고 이유를 notes에 남긴다
//   it: 한 검사가 unknown이면 통과로 세지 않는다: 행 저장소가 없고 코드도 없으면 unknown
//   it: 도구 호출 대안: 이름이 같은 호출이 성공했고(ok) 그 턴이면 통과, 실패 호출·다른 턴·호출 기록 없음은 각각 fail·fail·unknown
//   it: ⑥ 형식: 항목 1개짜리 anyOf·알 수 없는 칸·행 검사 없는 anyOf는 거부하고, 옛 항목만 있는 문항은 그대로 읽힌다
//   it: 기대 밖 쓰기 표시: 대안 안의 행 검사에 맞는 새 작업 행은 기대 안이다
// describe: D-471 항목 4 RU08 offers target~ 자유 글 낱말은 구조 값 판정 + 확인 표시(targetText)
//   it: 제안 제목 "과목I 기말 알림"("시험" 낱말 없음)이면 끝 상태 통과 + targetText 확인 표시다
//   it: 제안이 아예 없으면 끝 상태 실패다
//   it: kind가 reminder_offer가 아니면 끝 상태 실패다
//   it: 낱말이 맞으면("과목I 기말시험 알림") 확인 표시가 없다
//   it: mustNot의 offers target~는 금지 낱말이 든 행을 잡는 쪽이라 그대로 실패다
