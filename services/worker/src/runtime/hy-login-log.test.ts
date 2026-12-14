// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 22개
// describe: loginAt
//   it: 호스트+경로만 남기고 쿼리·조각·경로 매개변수를 뺀다
//   it: 5자리 이상 이어진 숫자는 #으로 가리고 4자리 이하는 둔다
//   it: 주소를 못 읽으면 none
// describe: hyLoginLine
//   it: 결과·사유·pick·앞 4자리·주소·mode를 한 줄로 만든다
//   it: 사유가 없으면 none, 주소가 없으면 at=none, pick이 없으면 붙이지 않는다
//   it: 쿼리·학번 모양 숫자·사용자 id 전체가 줄에 없다
//   it: 코드 글자가 아닌 것이 섞여도 낱말 하나로 남는다
//   it: log-count가 '[worker] ' 뒤 첫 낱말로 센다
//   it: stage와 before를 주면 기존 u=·at=·mode= 뒤에 붙이고 쿼리·조각·5자리 숫자를 가린다
//   it: before를 못 읽으면 before=none, stage에 기호가 섞여도 낱말 하나로 남고 log-count 첫 낱말은 그대로다
//   it: state·title·assist를 주면 기존 줄 끝에 붙이고 title 공백은 _, state 하이픈은 _로 정리한다
//   it: title이나 state가 비면 none이고, assist 음수·소수는 0, 미지정이면 assist를 붙이지 않는다
//   it: state·title에 학번 모양 5자리 숫자·따옴표·줄바꿈이 있어도 줄에 남지 않고 countLog가 첫 낱말을 센다
// describe: cleanTitle
//   it: 줄바꿈·탭·따옴표·백틱을 정리하고 연속 공백을 하나로 줄여 앞뒤를 자른다
//   it: 5자리 이상 이어진 숫자는 #으로 가리고 4자리 이하는 그대로 둔다
//   it: 61자 이상은 앞 60자만 남기고 한글 60자 경계를 글자 단위로 센다
//   it: null·undefined·공백·따옴표뿐이면 빈 문자열을 돌려준다
// describe: stuckFact
//   it: 제목이 있을 때와 없을 때 정해진 해요체 문장을 돌려주고 비밀번호 언급이 없다
