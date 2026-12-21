# 실버랭크 기상청 연결
공식 [API허브](https://apihub.kma.go.kr/apiList.do?seqApi=10)의 getUltraSrtNcst, getUltraSrtFcst, getVilageFcst를 호출한다. GitHub Pages에는 API 키를 두지 않는다. Worker는 기본적으로 계정에 배포되어 있지 않으며, 공용 URL이 확인되기 전 화면에 값을 만들지 않는다.

1. Cloudflare Workers의 비밀 환경 변수 `KMA_APIHUB_KEY`에 API허브 인증키를 등록한다. 채팅에 전달된 키 대신 재발급한 것을 권장한다. 환경 변수 값은 Git에 커밋하지 않는다.
2. `weather/`를 Worker로 배포한다. Cloudflare 콘솔 또는 해당 폴더에서 `npx wrangler secret put KMA_APIHUB_KEY`, `npx wrangler deploy`를 사용한다. 앱 이름과 계정·요금제는 운영자가 선택한다.
3. 정상 응답을 확인하고 공개 `weather-config.json`에 `{"origin":"https://배포한-워커-호스트"}`를 넣는다. 기상청으로 보내는 정보는 기상 격자와 시각이다. 위치를 허용하지 않은 경우 국립중앙박물관 주변만 표시한다. Worker 관측 로그는 기본 비활성화. 실제 공개 운영에는 호출 한도에 맞는 서버 측 속도 제한을 먼저 적용한다.
4. 모바일 브라우저에서 위치 거부, 허용, 오래된 값(2시간 경과), 온도 0도, 비/눈, 여러 시각의 예보를 확인한다. 위도·경도나 인증키를 기상 JSON에 저장하지 않는다. 식당·코스 정보를 현재 영업 여부나 접근성 보장으로 표시하지 않는다.
