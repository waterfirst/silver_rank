# SilverRank · 실버랭크
덜 걷고 덜 서는 당일 나들이를 고르는 모바일 웹 시제품.

## 실행과 배포
- `index.html`을 브라우저에서 바로 열거나 GitHub Pages에서 실행한다.
- 저장소 루트에 `index.html`과 `README.md`를 둔다. Settings → Pages → Deploy from a branch → main → /(root).
- 공개 주소는 Pages 설정에서 실제 배포 성공 후 확인한다. 프로젝트 기본 주소 예: https://waterfirst.github.io/silver_rank/

## 시연
맑음에서 비로 바꾸면 조건 순위가 달라진다. 코스를 눌러 개념도, 큰 글씨, 다음 단계, 기기 음성 기능을 체험한다. 4호선 예시 코스에서 가는 편/오는 편 히트맵과 칸별 보기를 비교한다. 계절 자료 없음과 실시간 API 미연동도 표시한다.

## 상태와 출품 체크
현재 점수·비용·혼잡도·경로 화면은 시연용. 공식 장소 링크와 API 문서 링크만 실제이며, 좌석·요금·무계단은 확인하거나 보장하지 않는다. 개인정보를 수집하지 않는다.
1. [GenRank 개발 트랙](https://www.genrank.com/ko-kr/contest) 등록 후 [정식 API](https://www.genrank.com/data/api)로 질문별 실제 후보와 측정 주를 연동한다. 비밀값은 서버나 CI Secret에만 둔다. GitHub Pages HTML 및 브라우저 JavaScript에는 절대로 넣지 않는다.
2. 실제 후보와 접근 정보가 순위를 바꾼 사례 1건을 검증한다. 교통·날씨 실시간을 붙이면 갱신시각과 미지원 상태를 검증한다.
3. 공개 Pages URL과 공개 코드의 정확한 커밋 URL, 공개 시연 영상 URL, 작품명·설명을 [접수 화면](https://www.genrank.com/ko-kr/contest/entry)에 제출한다. GenRank.com 출처를 화면에 표시한다. 공식 마감은 2027-01-11 23:59 KST.
