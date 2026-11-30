# Market Terminal 📈

지수·환율·원자재·관심 종목을 한눈에 보는 개인 마켓 터미널 (PWA). Life Hub·Money와 같은 Supabase 계정으로 로그인해요.

- **마켓 홈:** 코스피·코스닥·나스닥·S&P 500 + 다우·반도체·VIX·환율·금·유가·비트코인 타일, 한국·미국 장 상태
- **관심 종목 히트맵:** 오른 만큼 빨강, 내린 만큼 파랑. 관심 종목은 계정(user_metadata.market_watch)에 저장돼 모든 기기에서 같아요
- **종목 상세:** 1일·1주·1개월·6개월·1년·5년 선/캔들 차트, 거래량, 십자선, 52주 범위
- **검색:** 한글 이름(자주 쓰는 종목), 6자리 코드, 영문 이름·티커

시세는 Supabase Edge Function `ai`의 `mode: "market"`이 Yahoo Finance 차트에서 가져오는 **지연 시세(15~20분)** 예요. 정보용이며 매수·매도 추천이 아니에요.

배포: GitHub Pages (`main` 브랜치 루트). 파일을 바꾸면 `sw.js`의 `VERSION`과 `index.html`의 `?v=`를 올려 주세요.
