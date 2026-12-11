'use strict';
const D=window.TRIP_DATA, $=s=>document.querySelector(s), fmt=n=>Number(n).toLocaleString('ko-KR'), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key='kyushu-trip-v1';const defaults={favorites:[],visited:[],checks:[],coords:{},expenses:[],budget:110000,rate:9.5};let stored={};try{stored=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch(e){};let state={...defaults,...stored};let storageOK=true;function persist(){try{localStorage.setItem(key,JSON.stringify(state))}catch(e){storageOK=false;toast('저장 공간을 사용할 수 없어요. 현재 세션에만 유지됩니다.')}}
let tab='plan', day=1, planOpen=false, filters={area:'',type:'',meal:'',tag:'',q:'',openOnly:false},loc=null, locText='위치 미사용',locPending=false, expenseDay='all', savedType='favorites';let timer;
const tabNames={plan:'일정',food:'맛집',places:'관광',transport:'교통',budget:'경비',saved:'저장'};
const map=q=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q), dir=(q,mode='walking',origin='')=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(q)+'&travelmode='+mode+(origin?'&origin='+encodeURIComponent(origin):'');
const a=(url,label,cls='btn')=>`<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
const btn=(act,label,cls='btn',extra='')=>`<button type="button" data-action="${act}" class="${cls}" ${extra}>${label}</button>`;
function toast(s){const t=$('#toast');t.textContent=s;t.hidden=false;clearTimeout(timer);timer=setTimeout(()=>t.hidden=true,2800)}
function activeDay(f){return day===0||f.days.includes(day)||(day===5&&f.reuse5)}
function selected(arr,id){return arr.includes(id)}
function updateSavedCount(){ $('#savedCount').textContent=state.favorites.length; }
function renderDays(){ $('#daybar').innerHTML=[{day:0,date:'전체'},...D.plans].map(p=>`<button data-day="${p.day}" class="${day===p.day?'active':''}" aria-pressed="${day===p.day}">${p.day?p.day+'일차':'전체'}<small>${esc(p.date)}</small></button>`).join('');$('#daybar').hidden=['plan','budget','saved'].includes(tab); }
function head(t,p){return `<div class="section-head"><h2>${esc(t)}</h2><p>${esc(p)}</p></div>`}
function detail(k,v){return `<div><b>${esc(k)}</b>${esc(v||'미확인')}</div>`}
function toggleButtons(p){return `<div class="actions">${btn('visit',selected(state.visited,p.id)?'✓ 방문 완료':'방문 체크','btn '+(selected(state.visited,p.id)?'selected':''),`data-id="${p.id}" aria-pressed="${selected(state.visited,p.id)}"`)}${a(p.url||map(p.query),'구글맵·리뷰')}${a(dir(p.query),'길찾기','btn primary')}</div>`}
function heart(p){return btn('favorite',selected(state.favorites,p.id)?'♥':'♡','iconbtn '+(selected(state.favorites,p.id)?'selected':''),`data-id="${p.id}" aria-label="${esc(p.name)} 즐겨찾기" aria-pressed="${selected(state.favorites,p.id)}"`)}
function hav(a,b){const r=Math.PI/180;const dl=(b[0]-a[0])*r, dg=(b[1]-a[1])*r;const v=Math.sin(dl/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dg/2)**2;return 6371*2*Math.asin(Math.sqrt(Math.min(1,v)))}
function dist(p){let xy=state.coords[p.id]||p.anchor;return loc&&xy?hav(loc,xy):Infinity}
const mealTimes = [
  ['아침', 5 * 60, 11 * 60],
  ['점심', 11 * 60, 15 * 60],
  ['저녁', 17 * 60, 22 * 60],
  ['야식', 22 * 60, 29 * 60],
];
const japanClock = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Tokyo', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const week = ['일', '월', '화', '수', '목', '금', '토'];
const menuTranslations = {
  '계란 산도': '달걀 샌드위치', 산도: '샌드위치', 카이센동: '해산물 덮밥',
  텐동: '튀김 덮밥', 류큐덮밥: '양념 생선회 덮밥', 토리텐: '닭고기 튀김',
  가라아게: '일본식 닭튀김', 단고지루: '밀가루 반죽 채소국', 소바: '메밀국수',
  아부라소바: '국물 없는 비빔면', '돈코츠 라멘': '돼지뼈 육수 라멘',
  야키라멘: '볶음 라멘', 야키토리: '닭꼬치 구이', 츠쿠네: '닭고기 완자 꼬치',
  오차즈케: '차를 부은 밥', 야키니쿠: '일본식 고기구이', 분고규: '오이타산 소고기',
  '미소 모츠나베': '된장 곱창전골', 모츠나베: '곱창전골', 미즈타키: '닭고기 전골',
  고마사바: '참깨 소스 고등어회', 츠케멘: '육수에 찍어 먹는 면',
  도테나베: '된장 전골', 도테야키: '된장 소고기 힘줄 조림',
  오뎅: '어묵탕', 교자: '군만두', 오므라이스: '오믈렛 볶음밥',
  타코야끼: '문어빵', 오코노미야끼: '일본식 부침개', 이모켄피: '설탕 입힌 고구마튀김',
  대학고구마: '고구마 맛탕', 도라야키: '팥소 팬케이크', 모찌: '찹쌀떡',
  케제쿠헨: '독일식', 스시: '초밥', 사시미: '생선회',
};
const menuTerms = new RegExp(Object.keys(menuTranslations).sort((a,b)=>b.length-a.length).join('|'), 'g');
function koreanMenu(menu) {
  return (menu || '메뉴 확인 필요').replace(menuTerms, term => menuTranslations[term]);
}

function foodType(p) {
  return /간식|카페|디저트|산도|고구마튀김|타코야끼|마트|시장|베이커리|기념품|포장/.test(p.category) &&
    !/식사|점심|저녁/.test(p.category) ? '간식' : '밥';
}

function foodHours(p) {
  return [...p.hours.matchAll(/(\d{1,2}):(\d{2})\s*[~–-]\s*(\d{1,2}):(\d{2})/g)].map(match => {
    const start = Number(match[1]) * 60 + Number(match[2]);
    let end = Number(match[3]) * 60 + Number(match[4]);
    if (end < start) end += 1440;
    return [start, end];
  });
}

function foodMeals(p) {
  const explicit = mealTimes.filter(([name]) => p.category.includes(name)).map(([name]) => name);
  if (explicit.length) return explicit;
  return mealTimes.filter(([, start, end]) => foodHours(p).some(([opens, closes]) =>
    Math.min(end, closes) - Math.max(start, opens) >= 30 ||
    Math.min(end, closes + 1440) - Math.max(start, opens + 1440) >= 30
  )).map(([name]) => name);
}

function japanNow(date = new Date()) {
  const parts = Object.fromEntries(japanClock.formatToParts(date).map(({type,value}) => [type,value]));
  return {minute: Number(parts.hour) * 60 + Number(parts.minute), weekday: week.indexOf(parts.weekday)};
}

function foodIsOpen(p, {minute, weekday}) {
  const closed = [...(p.note || '').matchAll(/([일월화수목금토])요일 휴무/gu)].map(match => match[1]);
  if (p.name === '신신 라멘 파르코점') closed.length = 0;
  return foodHours(p).some(([opens, closes]) =>
    (!closed.includes(week[weekday]) && minute >= opens && minute < closes) ||
    (!closed.includes(week[(weekday + 6) % 7]) && minute + 1440 >= opens && minute + 1440 < closes)
  );
}

function foodCard(p){let d=dist(p),exact=!!state.coords[p.id];return `<article class="card food-card" data-food-id="${esc(p.id)}"><div class="card-head"><div><h3>${esc(p.name)}</h3><div class="area">${esc(p.area)} · ${esc(p.jp)}</div></div>${heart(p)}</div><p class="food-kind">${foodType(p)} · ${foodMeals(p).join(" · ") || "식사 시간 미확인"}</p><div><span class="badge dim">${esc(p.tags)}</span>${day===5&&p.reuse5?'<span class="badge warm">기존 후보 재사용</span>':''}${Number.isFinite(d)?`<span class="badge warm">${exact?'입력 좌표':'지역 기준 약'} ${d<1?Math.round(d*1000)+'m':d.toFixed(1)+'km'}</span>`:''}</div><div class="food-menu"><span>추천 메뉴</span><strong>${esc(koreanMenu(p.menu))}</strong></div><div class="details">${detail('예상 가격 (엔)',p.price)}${detail('영업시간 (기존 정보)',p.hours)}${detail('웨이팅 (예상)',p.wait)}${detail('일차',p.days.join(' · '))}</div>${p.note?`<p class="muted">${esc(p.note)}</p>`:''}${p.reservation?a(p.reservation,'공식 예약 안내','source'):''}<details><summary>정보 상태 · 좌표 직접 입력</summary><p class="muted spaced">${esc(p.status)}. 기본 거리는 매장 좌표가 아닌 지역 대표점입니다.</p><div class="filter-grid"><label class="field">위도<input inputmode="decimal" type="number" step="any" min="-90" max="90" id="lat-${p.id}" value="${exact?state.coords[p.id][0]:''}" placeholder="33.59"></label><label class="field">경도<input inputmode="decimal" type="number" step="any" min="-180" max="180" id="lng-${p.id}" value="${exact?state.coords[p.id][1]:''}" placeholder="130.40"></label></div>${btn('coord','좌표 저장','btn',`data-id="${p.id}"`)} ${exact?btn('coord-clear','초기화','btn',`data-id="${p.id}"`):''}</details>${toggleButtons(p)}</article>`}
function placeCard(p){return `<article class="card"><div class="card-head"><div><h3>${esc(p.name)}</h3><div class="area">${esc(p.category)} · ${p.days.map(x=>x+'일차').join(' / ')}</div></div>${heart(p)}</div><div class="details">${detail('운영시간',p.hours)}${detail('입장료·비용',p.price)}</div><p>${esc(p.note)}</p>${p.name==='우미타마고 수족관'?a('https://www.umitamago.jp/price-kr/','공식 요금표','source'):''}${p.source?a(p.source,'공식·참고 안내','source'):'<small>공식 정보 미확인</small>'}${toggleButtons(p)}</article>`}
const planDestinations = {
  1: '오이타공항 → 벳푸 지옥온천 → 간나와 온천거리',
  2: '아프리칸 사파리 → 우미타마고 수족관 → 유후인',
  3: '긴린코 호수 → 유노츠보 거리 → 후쿠오카 텐진',
  4: '오호리공원 → 하카타 포트타워 → 라라포트·캐널시티',
  5: '텐진 쇼핑 → 후쿠오카공항 → 귀국',
};

const planOrder = [...D.plans];
const planImages = [
  '김이 피어오르는 벳푸의 온천',
  '오이타 사파리의 기린',
  '유후인 긴린코 호수',
  '후쿠오카 하카타 포트타워',
  '해 질 무렵 텐진 거리',
];

function plan() {
  const cards = planOrder.map((p, index) => {
    const expanded = planOpen && p.day === day;
    return `<button type="button" class="plan-card" data-action="open-plan" data-day="${p.day}" aria-expanded="${expanded}" aria-controls="plan-detail"
      style="--layer:${planOrder.length - index}" ${index ? 'inert aria-hidden="true"' : ''}>
      <img class="plan-card-image" src="./plan-images/day-${p.day}.webp" alt="${esc(planImages[p.day - 1])}" draggable="false">
      <span class="plan-card-meta">${p.day}일차 <span>${esc(p.date)}</span></span>
      <strong>${esc(p.title)}</strong>
      <span class="plan-card-route">${esc(planDestinations[p.day] || p.summary)}</span>
    </button>`;
  }).join('');
  const plans = D.plans.filter(p => planOpen && p.day === day);
  return '<h2 id="plan-heading">여행 일정</h2>' +
    `<div class="plan-deck" role="group" aria-labelledby="plan-heading">${cards}</div>` +
    `<section id="plan-detail" ${plans.length ? '' : 'hidden'}>` +
    (plans.length ? '<div class="note">시간은 일본 현지 기준이며 일정은 계획안입니다. 공항 에어라이너 12월표와 사파리 41번·복귀 5번·유후인 36번 공식 평일표를 반영했습니다. 다른 교통편은 실제 출발 시각을 확인하세요.</div>' : '') +
    plans.map(p=>`<div class="section-head spaced"><h3 id="plan-detail-heading" tabindex="-1">${p.day}일차 · ${esc(p.date)} | ${esc(p.title)}</h3><p>${esc(p.summary)}</p></div><div class="timeline">${p.items.map((it,i)=>{let id=`d${p.day}-${i}`;return `<article class="timeline-item"><div class="time">${esc(it[0])}</div><div><h3>${esc(it[1])}</h3><p>${esc(it[2])}</p><div class="actions">${a(map(it[3]),'위치 확인','btn')}${btn('check',state.checks.includes(id)?'✓ 완료':'일정 체크','btn '+(state.checks.includes(id)?'selected':''),`data-id="${id}" aria-pressed="${state.checks.includes(id)}"`)}</div></div></article>`}).join('')}</div><div class="actions spaced">${btn('day-food','이날 맛집 보기','btn primary',`data-day="${p.day}"`)}${btn('day-transport','교통편 보기','btn',`data-day="${p.day}"`)}</div>${''}`).join('') + '</section>';
}
function opt(v,label,sel){return `<option value="${esc(v)}" ${v===sel?'selected':''}>${esc(label)}</option>`}

function filterOptions() {
  const areas = [...new Set(D.food.filter(activeDay).map(p => p.area))].sort((a,b) => a.localeCompare(b,'ko'));
  if (!areas.includes(filters.area)) filters.area = '';
  const options = (values, selected) => values.map(value => opt(value,value,selected)).join('');
  return `<div class="panel">
    <label class="field">메뉴·가게 검색<input id="foodSearch" type="search" value="${esc(filters.q)}" placeholder="산도, 타코야끼, 고구마, 스테이크, 토리몬"></label><div class="filter-grid food-filters">
      <label class="field">지역<select id="areaFilter">${opt('','전체 지역',filters.area)}${options(areas,filters.area)}</select></label>
      <label class="field">종류<select id="typeFilter">${opt('','전체 종류',filters.type)}${options(['밥','간식'],filters.type)}</select></label>
      <label class="field">테마<select id="tagFilter">${opt('','전체 테마',filters.tag)}${options(['한국인 추천','현지인픽','대중픽','지역특색','커피','디저트','베이커리','숙소 포장','포장 간식','한국 반입용 간식','예약 추천','가성비','포장마차'],filters.tag)}</select></label><label class="field">먹는 시간<select id="mealFilter">${opt('','전체 시간',filters.meal)}${options(mealTimes.map(([name]) => name),filters.meal)}</select></label>
    </div>
    <label class="food-open"><input type="checkbox" id="foodOpenFilter" ${filters.openOnly ? 'checked' : ''}> 일본 현지 기준 지금 영업하는 곳만</label>
    <p class="muted">등록된 영업시간 기준이에요. 영업시간이 불분명한 곳은 제외됩니다.</p>
    <details class="spaced"><summary>거리 보기</summary>
      <div class="filter-footer">${btn('locate',locPending?'위치 확인 중…':'◎ 현재 위치','btn',locPending?'disabled':'')}
      <label class="field">기준 지역<select id="manualLocation">${opt('','기준 지역 선택','')}${options(Object.keys(D.anchors),'')}</select></label></div>
      <p class="muted">${esc(locText)} · 매장 좌표 미입력 시 지역 대표점 기준</p>
    </details>
  </div>`;
}

function results() {
  const now = japanNow();
  const favorite = p => Number(state.favorites.includes(p.id));
  const places = D.food.filter(p => activeDay(p) &&
    (!filters.area || p.area === filters.area) &&
    (!filters.type || foodType(p) === filters.type) &&
    (!filters.meal || foodMeals(p).includes(filters.meal)) &&
    (!filters.tag || (filters.tag==='지역특색'? /지역특색|향토/.test(p.tags): filters.tag==='현지인픽'? /현지인|현지식/.test(p.tags): filters.tag==='대중픽'? /대중픽|고평점/.test(p.tags): filters.tag==='예약 추천'? /예약 권장|예약 추천/.test(p.tags+' '+p.wait): [p.tags,p.category,p.menu].join(' ').includes(filters.tag))) &&
    (!filters.q || filters.q.trim().toLowerCase().split(/\s+/).every(q=>[p.name,p.jp,p.menu,p.area,p.category,p.tags,p.note].join(' ').toLowerCase().includes(q))) &&
    (!filters.openOnly || foodIsOpen(p,now)));
  places.sort((a,b) => favorite(b) - favorite(a) || (loc ? dist(a) - dist(b) || 0 : 0));
  const empty = filters.openOnly ? '지금 영업하는 곳이 없어요. 다른 조건을 선택하거나 영업 중 필터를 꺼 보세요.' : '조건에 맞는 맛집이 없어요.';
  return `<div class="result-line"><strong>${places.length}곳</strong></div><div class="cards">${places.length ? places.map(foodCard).join('') : `<p class="empty">${empty}</p>`}</div>`;
}

function food() {
  return '<h2 class="section-head">맛집</h2>' + filterOptions() + `<div id="results">${results()}</div>`;
}
function places(){return head('관광지 & 쇼핑','입장료 · 영업시간 · 지도 · 방문 기록')+`<div class="note">시설별 임시 휴무·요금은 공식 페이지를 확인하세요. 쇼핑 장소는 계획 후보입니다.</div><div class="cards">${D.places.filter(activeDay).map(placeCard).join('')}</div>`}
function transport(){return head('교통편 & 시간표','승차장 · 하차장 · 노선 · 공식 확인 링크')+`<div class="note">실제 시각은 공항 2026년 12월표 및 카메노이버스 2026년 3월 개정 평일표에 근거합니다. 그 외에는 소요시간 또는 계획안입니다. 실시간 운행·좌석은 공식 사이트에서 확인하세요.</div><div class="cards">${D.transport.filter(p=>day===0||p.day===day).map(p=>`<article class="card"><div><span class="badge">${p.day}일차</span><h3>${esc(p.title)}</h3></div><div class="menu">${esc(p.route)}</div><div class="details">${detail('승차 위치',p.board)}${detail('하차 위치',p.alight)}</div><div class="panel" style="margin:0;background:#f5f8f4;box-shadow:none"><small>시각 / 소요</small><p><strong>${esc(p.time)}</strong></p></div><p class="muted">${esc(p.note)}</p><div class="actions">${a(map(p.board),'승차장')}${a(map(p.alight),'하차장')}${a(dir(p.alight,'transit',p.board),'대중교통','btn primary')}</div>${a(p.source,'공식 안내·시간표','source')}${p.pdf?a(p.pdf,'12월 공항 PDF 시간표','source'):''}</article>`).join('')}</div>`}
function saved(){let list=savedType==='favorites'?state.favorites:state.visited, all=[...D.food,...D.places].filter(x=>list.includes(x.id));return head('나의 여행 목록','이 기기의 즐겨찾기와 방문 완료 기록')+`<div class="chips">${btn('saved-type','♡ 즐겨찾기 ('+state.favorites.length+')','chip '+(savedType==='favorites'?'active':''),'data-value="favorites"')}${btn('saved-type','✓ 방문 완료 ('+state.visited.length+')','chip '+(savedType==='visited'?'active':''),'data-value="visited"')}</div><div class="cards">${all.length?all.map(p=>p.id.startsWith('f')?foodCard(p):placeCard(p)).join(''):'<div class="empty">아직 저장한 장소가 없습니다. 맛집 또는 관광 탭에서 추가하세요.</div>'}</div><div class="panel spaced"><h3>기기 간 기록 옮기기</h3><p class="muted spaced">즐겨찾기·방문·경비는 자동 동기화되지 않습니다. JSON 백업으로 이동할 수 있습니다.</p><div class="actions spaced">${btn('backup','기록 백업') }<label class="btn">백업 불러오기<input id="restore" type="file" accept="application/json,.json" hidden style="display:none"></label></div></div>`}
const cats=['식비','간식·카페','교통','입장료','쇼핑','숙박','기타'];
function budget(){let total=state.expenses.reduce((s,x)=>s+x.amount,0),remain=state.budget-total, pct=state.budget?Math.min(100,total/state.budget*100):0;let list=state.expenses.filter(x=>expenseDay==='all'||x.day===Number(expenseDay));return head('여행 경비','2인 합산 기준 · 엔화 입력 · 원화는 사용자 설정 환율')+`<div class="panel budget-hero"><div class="split"><div><small class="muted">총 지출</small><div class="big-number">¥${fmt(total)}</div><small class="muted">약 ${fmt(Math.round(total*state.rate))}원</small></div><div><small class="muted">남은 예산</small><div class="big-number">¥${fmt(remain)}</div><small class="muted">예산 ¥${fmt(state.budget)}</small></div></div><div class="bar"><div style="width:${pct}%"></div></div><small class="muted">${state.budget?Math.round(total/state.budget*100)+'% 사용':'예산을 설정하세요'}</small></div><form id="budgetSettings" class="panel"><h3>예산 설정</h3><div class="filter-grid"><label class="field">총 예산 (엔)<input name="budget" type="number" min="0" max="100000000" step="1" required value="${state.budget}"></label><label class="field">1엔당 원화 (수동 환율)<input name="rate" type="number" min="0.01" max="1000" step="0.01" required value="${state.rate}"></label></div><button class="btn primary" type="submit">설정 저장</button><p class="muted spaced">초깃값 110,000엔·9.5원은 예시입니다. 실제 예산·환율로 수정하세요.</p></form><form id="expenseForm" class="panel"><h3>지출 추가</h3><div class="filter-grid"><label class="field">일차<select name="day">${D.plans.map(p=>opt(String(p.day),p.day+'일차 '+p.date,String(day||1))).join('')}</select></label><label class="field">분류<select name="category">${cats.map(x=>opt(x,x,'식비')).join('')}</select></label><label class="field">금액 (엔)<input name="amount" type="number" min="1" max="100000000" step="1" required placeholder="1600"></label></div><label class="field">내용<input name="name" required maxlength="100" placeholder="예: 카페 하르모"></label><button class="btn primary spaced" type="submit">지출 등록</button></form><div class="panel"><h3>날짜별 지출</h3>${D.plans.map(p=>`<div class="expense"><div>${p.day}일차 · ${esc(p.date)}</div><strong>¥${fmt(state.expenses.filter(e=>e.day===p.day).reduce((s,e)=>s+e.amount,0))}</strong></div>`).join('')}<h3 class="spaced">분류별 합계</h3>${cats.map(c=>`<div class="expense"><div>${c}</div><strong>¥${fmt(state.expenses.filter(e=>e.category===c).reduce((s,e)=>s+e.amount,0))}</strong></div>`).join('')}</div><div class="panel"><h3>지출 기록</h3><label class="field spaced">날짜<select id="expenseDay">${opt('all','전체',expenseDay)}${D.plans.map(p=>opt(String(p.day),p.day+'일차',expenseDay)).join('')}</select></label>${list.length?list.slice().reverse().map(e=>`<div class="expense"><div><strong>${esc(e.name)}</strong><div class="muted">${e.day}일차 · ${esc(e.category)}</div></div><strong>¥${fmt(e.amount)}</strong>${btn('delete-expense','삭제','btn danger',`data-id="${esc(e.id)}"`)}</div>`).join(''):'<div class="empty">기록된 지출이 없습니다.</div>'}<div class="actions">${btn('expense-export','지출 CSV 다운로드')}${btn('backup','전체 기록 백업')}</div></div>`}
function render(){updateSavedCount();renderDays();document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-current',b.dataset.tab===tab?'page':'false')});$('#view').innerHTML=({plan,food,places,transport,budget,saved})[tab]();if(!storageOK)$('#view').insertAdjacentHTML('afterbegin','<div class="note">브라우저 저장소 사용 불가: 새로고침하면 기록이 사라질 수 있습니다.</div>')}
function navigate(t,d){tab=t;if(d!==undefined)day=Number(d);render();window.scrollTo({top:0,behavior:'auto'})}
function refreshFood(){if(tab==='food'&&$('#results'))$('#results').innerHTML=results()}
function flip(k,id){let list=state[k];state[k]=list.includes(id)?list.filter(x=>x!==id):[...list,id];persist();render()}
function locate(){if(!navigator.geolocation){toast('위치 접근이 지원되지 않습니다. 기준 지역을 선택하세요.');return}locPending=true;render();navigator.geolocation.getCurrentPosition(p=>{loc=[p.coords.latitude,p.coords.longitude];locText=`GPS 위치 사용 (정확도 약 ${Math.round(p.coords.accuracy)}m)`;locPending=false;render();toast('가까운 지역순으로 정렬했어요.')},e=>{locPending=false;locText='GPS 접근 실패 · 기준 지역 선택 가능';render();toast('위치 권한 또는 HTTPS 연결을 확인하세요.')},{enableHighAccuracy:true,timeout:12000,maximumAge:60000})}
function download(data,name,type){let u=URL.createObjectURL(new Blob([data],{type})), el=document.createElement('a');el.href=u;el.download=name;document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function backup(){download(JSON.stringify(state,null,2),'kyushu-backup.json','application/json')}
function restore(obj){let ids=new Set([...D.food,...D.places].map(p=>p.id)), clean={...defaults};for(let k of ['favorites','visited'])if(Array.isArray(obj[k]))clean[k]=[...new Set(obj[k].filter(x=>ids.has(x)))];if(Array.isArray(obj.checks))clean.checks=obj.checks.filter(x=>typeof x==='string'&&/^d[1-5]-\d+$/.test(x));if(obj.coords&&typeof obj.coords==='object')for(let [id,c] of Object.entries(obj.coords))if(ids.has(id)&&Array.isArray(c)&&c.length===2&&c.every(Number.isFinite)&&Math.abs(c[0])<=90&&Math.abs(c[1])<=180)clean.coords[id]=c;if(Array.isArray(obj.expenses))clean.expenses=obj.expenses.filter(e=>e&&Number.isInteger(e.amount)&&e.amount>0&&e.amount<=1e8&&Number.isInteger(e.day)&&e.day>=1&&e.day<=5&&cats.includes(e.category)&&typeof e.name==='string'&&typeof e.id==='string');if(Number.isInteger(obj.budget)&&obj.budget>=0&&obj.budget<=1e8)clean.budget=obj.budget;if(Number.isFinite(obj.rate)&&obj.rate>0&&obj.rate<=1000)clean.rate=obj.rate;state=clean;persist();render();toast('백업을 불러왔어요.')}
function rotatePlan(previous, restoreFocus) {
  if (previous) planOrder.unshift(planOrder.pop());
  else planOrder.push(planOrder.shift());
  planOpen = false;
  render();
  if (restoreFocus) $('.plan-card:first-child').focus({preventScroll: true});
}

let drag = null;
let sliding = false;

document.addEventListener('pointerdown', event => {
  const card = event.target.closest('.plan-card:not([inert])');
  if (!card || !event.isPrimary || event.button !== 0 || sliding) return;
  drag = {card, id: event.pointerId, x: event.clientX, y: event.clientY, horizontal: false};
});

document.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (!drag.horizontal) {
    if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
      drag = null;
      return;
    }
    if (Math.abs(dx) < 10 || Math.abs(dx) <= Math.abs(dy)) return;
    drag.horizontal = true;
    drag.card.setPointerCapture(event.pointerId);
  }
  drag.card.style.transform = `translateX(${dx}px) rotate(${dx / 24}deg)`;
});

function finishPlanDrag(event) {
  if (drag?.id !== event.pointerId) return;
  const {card, x, horizontal} = drag;
  drag = null;
  if (!horizontal) return;
  const dx = event.clientX - x;
  const advance = event.type === 'pointerup' && Math.abs(dx) >= Math.min(70, card.offsetWidth / 4);
  sliding = true;
  const animation = card.animate(
    [{transform: card.style.transform}, advance
      ? {transform: `translateX(${Math.sign(dx) * (card.offsetWidth + 30)}px) rotate(${Math.sign(dx) * 14}deg)`, opacity: 0}
      : {transform: 'none'}],
    {duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 180, easing: 'ease-out', fill: 'forwards'}
  );
  animation.finished.then(() => {
    if (advance && card.isConnected) rotatePlan(false);
  }).finally(() => {
    card.style.transform = '';
    animation.cancel();
    sliding = false;
  });
}

document.addEventListener('keydown', event => {
  if (sliding || !event.target.matches('.plan-card:first-child')) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  rotatePlan(event.key === 'ArrowLeft', true);
});

document.addEventListener('pointerup', finishPlanDrag);
document.addEventListener('pointercancel', finishPlanDrag);
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='homeSaved'){navigate('saved');return}if(b.dataset.tab){navigate(b.dataset.tab);return}if(b.dataset.day!==undefined&&!b.dataset.action){day=Number(b.dataset.day);render();return}let id=b.dataset.id,v=b.dataset.value;switch(b.dataset.action){
case 'open-plan': {
  if (sliding) break;
  day = Number(b.dataset.day);
  planOpen = b.getAttribute('aria-expanded') !== 'true';
  render();
  if (planOpen) {
    const heading = $('#plan-detail-heading');
    heading.focus({preventScroll: true});
    heading.scrollIntoView({block: 'start'});
  } else {
    $(`.plan-card[data-day="${day}"]`).focus({preventScroll: true});
  }
  break;
}case'favorite':flip('favorites',id);break;case'visit':flip('visited',id);break;case'check':flip('checks',id);break;case'day-food':navigate('food',b.dataset.day);break;case'day-transport':navigate('transport',b.dataset.day);break;case'locate':locate();break;case'saved-type':savedType=v;render();break;case'coord':{let a=$('#lat-'+id),o=$('#lng-'+id);if(!a.value||!o.value||!a.checkValidity()||!o.checkValidity()){toast('유효한 위도와 경도를 입력하세요.');break}state.coords[id]=[Number(a.value),Number(o.value)];persist();render();toast('좌표 저장 완료');break}case'coord-clear':delete state.coords[id];persist();render();break;case'delete-expense':if(confirm('이 지출을 삭제할까요?')){state.expenses=state.expenses.filter(e=>e.id!==id);persist();render()}break;case'backup':backup();break;case'expense-export':{const cell=s=>'"'+String(s).replace(/"/g,'""')+'"';download('\uFEFF'+[['일차','분류','내용','엔'],...state.expenses.map(e=>[e.day,e.category,e.name,e.amount])].map(r=>r.map(cell).join(',')).join('\r\n'),'kyushu-expenses.csv','text/csv;charset=utf-8');break}}});
document.addEventListener('input',e=>{if(e.target.id==='foodSearch'){filters.q=e.target.value;refreshFood();}});
document.addEventListener('change',async e=>{
  const foodFilter = {areaFilter:'area',typeFilter:'type',mealFilter:'meal',tagFilter:'tag'}[e.target.id];
  if (foodFilter) {
    filters[foodFilter] = e.target.value;
    refreshFood();
  }
  if (e.target.id === 'foodOpenFilter') {
    filters.openOnly = e.target.checked;
    refreshFood();
  }
  if(e.target.id==='manualLocation'&&e.target.value){loc=D.anchors[e.target.value];locText='수동 기준 지역: '+e.target.value;render()}if(e.target.id==='expenseDay'){expenseDay=e.target.value;render()}if(e.target.id==='restore'&&e.target.files[0]){try{let obj=JSON.parse(await e.target.files[0].text());if(!obj||typeof obj!=='object'||!Array.isArray(obj.favorites)||!Array.isArray(obj.expenses))throw Error();if(confirm('현재 기록을 이 백업으로 교체할까요?'))restore(obj)}catch(err){toast('올바른 백업 JSON 파일이 아닙니다.')}}});
document.addEventListener('submit',e=>{if(!['budgetSettings','expenseForm'].includes(e.target.id))return;e.preventDefault();let f=new FormData(e.target);if(e.target.id==='budgetSettings'){state.budget=Number(f.get('budget'));state.rate=Number(f.get('rate'))}else{state.expenses.push({id:globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36),day:Number(f.get('day')),category:f.get('category'),name:f.get('name').trim()||'기타 지출',amount:Number(f.get('amount'))})}persist();render();toast('저장했어요.')});
render();if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
