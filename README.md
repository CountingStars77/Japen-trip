# ♡ 일본 여행 ♡ · 2026.12.14–18

모바일 우선 정적 웹앱. 외부 라이브러리, API 키, 백엔드, 빌드 과정이 없습니다.

## 배포
1. GitHub에서 새 **공개** 저장소 `Japen-trip` 생성.
2. 압축을 풀고 이 폴더 안의 파일을 저장소 최상단에 업로드(폴더 자체가 아니라 내용물). `index.html`이 루트에 있어야 합니다.
3. Settings → Pages → Build and deployment → Source: Deploy from a branch → main / (root) → Save.
4. Pages에 표시되는 실제 사이트 주소를 열기. 예: `https://YOUR-ID.github.io/Japen-trip/`.
5. 아이폰 Safari에서 공유 → 홈 화면에 추가. 안드로이드 Chrome에서는 메뉴 → 홈 화면에 추가.

로컬 개발: VS Code Live Server 또는 `python -m http.server 8000` 실행 후 `http://localhost:8000`. 단순 파일 열기도 가능하지만 GPS·저장·서비스워커는 브라우저 및 보안 정책에 따라 제한됩니다.

## 파일
- index.html: 화면 구조
- style.css: 반응형 디자인
- app.js: 필터, GPS 거리 정렬, 지도 링크, 즐겨찾기, 방문 체크, 예산, 백업
- data.js: 앱이 사용하는 여행 데이터(105개 먹거리, 34개 장소, 5일 일정, 14개 교통 안내)
- trip-data.json: 동일 데이터의 편집용 JSON. 수정 시 data.js도 `window.TRIP_DATA = ...;` 형식으로 갱신해야 합니다.
- food-original.csv: 원본 CSV 보존
- manifest.webmanifest, suitcase-*.png, sw.js: 홈 화면 및 오프라인 캐시 지원. 최초 온라인 방문 필요. 업데이트 시 sw.js 캐시 이름 버전을 변경하세요.

## 사용 및 제한
- 앱의 구글맵 버튼은 일반 검색 URL, 길찾기는 Maps Directions URL입니다. 지도 데이터 자체나 리뷰를 앱에 임베드하지 않습니다. 네트워크 필요.
- GPS를 허용하면 거리순으로 정렬됩니다. 원본 CSV에는 개별 매장 위경도가 없어 기본값은 역·관광지의 **대략적인 지역 대표 좌표**입니다. 같은 지역 내 정확한 순위는 보장하지 않습니다. 각 카드의 상세에서 위경도를 직접 입력하면 해당 장소의 좌표로 계산합니다. 모든 거리는 직선거리입니다. GPS 위치는 외부로 전송하거나 영구 저장하지 않습니다.
- 추천 분류는 기존 대화의 라벨입니다. 실제 한국인/현지인 후기 비율이나 구글맵 평점은 재검증하지 않았습니다. 식당 운영·가격·웨이팅은 과거 정보와 추정치입니다.
- 5일차는 후쿠오카 기존 후보 재사용. 귀국편 시간과 텐진 숙소 주소는 미확정. 기타큐슈는 대안 일정입니다.
- 공항 12월 시간표, 사파리·유후인 버스 평일표는 확인했지만 모든 교통편의 실제 출발시간·운임·잔여좌석은 확인되지 않았습니다. 앱 내 공식 링크를 확인하세요.
- 저장/방문/경비는 각 브라우저 LocalStorage에 따로 저장. 기기 간 동기화는 없으며 JSON 백업·복원 가능. 브라우저 데이터 삭제 시 소실될 수 있습니다. 예산 110,000엔, 1엔당 9.5원은 수정 가능한 예시입니다.
- GitHub Pages 무료 공개 배포 시 일정 및 숙소 후보가 공개됩니다. 공개를 원하지 않는 정보는 업로드 전에 data.js와 trip-data.json 및 CSV에서 지우세요. 개인 예약번호는 넣지 않았습니다.

## 공식 확인 링크 (2026-12-10 확인)
- 오이타 공항: https://www.oitakotsu.co.jp/sp/airliner/period.php
- 카메노이버스: https://kamenoibus.com/scheduled_tt/ 및 https://kamenoibus.com/scheduled_howto/
- 사파리: https://africansafari.co.jp/information/
- 우미타마고: https://www.umitamago.jp/price-kr/ 및 https://www.umitamago.jp/show_schedule-kr/
- 지옥온천: https://beppu-jigoku.com/fee/index.html
- 유후인 고속버스: https://nishitetsu.jp/bus/highwaybus/rosen/yufuin/
- 후쿠오카 공항 셔틀: https://www.fukuoka-airport.jp/access/bus2.html
