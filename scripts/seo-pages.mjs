// 2026-12-06 지훈 승인: 검색 최적화 1·2단계 (구글·네이버)
// 페이지별 head 메타와 상세 화면의 JSON-LD, 숨김 SEO 블록(data-seo-fallback)을 맞춘다.
// 숨김 블록에는 JS가 그린 화면(또는 펼친 FAQ)에 실제로 있는 문장만 넣는다 — 화면에 없는 키워드 나열 금지.
// 가격은 js/recording-config.js 정가(솔로 240,000 · 듀엣 +40,000 · 프로포즈 300,000)만 쓴다. 할인은 달마다 바뀌어 고정 숫자로 넣지 않는다.
// 전화번호(telephone)·별점(aggregateRating)은 넣지 않는다. 실행: node scripts/seo-pages.mjs
// 2026-12-16 지훈 요청: 경기도 축가 키워드 추가 (JSON-LD 지역·키워드만, 화면 문구·숨김 블록은 그대로)
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const SEO=require('../js/seo-meta.js')
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const origin='https://www.wistiastudio.com'
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const won=n=>n.toLocaleString('en-US')+'원'
const SOLO=240000,DUET_FEE=40000,PROPOSAL=300000,DUET_FILM=400000,ENTRANCE=160000

export const PAGES={
 'index.html':'/','solo.html':'/solo','event/solo.html':'/event/solo','event/duo.html':'/event/duo','events.html':'/events',
 'info/faq.html':'/info/faq','info/location.html':'/info/location','proposal.html':'/proposal','duet.html':'/duet','entrance.html':'/entrance','contact.html':'/contact'
}

const ul=items=>'<ul>'+items.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>'
// 숨김 블록의 질문·답은 화면에 보이는 문장을 쓴다 (JSON-LD 문장과 화면 문장이 다른 두 곳은 화면 쪽으로 맞춤, JSON-LD는 그대로 둔다)
const SCREEN_ANSWER={
 '완성 음원은 언제 받을 수 있나요?':'녹음일 기준 7일 이내에 전달해 드려요',
 '녹음은 현장에서 어떻게 진행되나요?':'먼저 곡과 키를 확인하고 가볍게 연습한 뒤 녹음을 시작해요 한 마디씩 나누어 녹음하며 어려운 부분은 다시 부르실 수 있어요 연습과 디렉팅도 기본 녹음 시간 2시간 안에 포함돼요'
}
const qa=list=>list.map(([q,a])=>'<h3>'+esc(q)+'</h3><p>'+esc(SCREEN_ANSWER[q]||a)+'</p>').join('')
const ADDRESS_LINES=['부천시청역 1번 출구','도보 약 300m','위스티아 스튜디오','경기도 부천시 석천로170번길 19, 부광프라자 2층','스튜디오 바로 옆 공영주차장','주차 요금 별도 · 주차비 지원 불가']
const INCLUDED=['녹음 2시간','음정·박자 보정','전문 믹싱','마스터링']
const FOOTER='<p>WISTIA 웨딩 축가 전문 스튜디오</p><p>완성도는 높이고, 부담은 줄인 가격을 약속드립니다</p>'
const INQUIRY=['어떤 상품으로 문의하시나요?','셀프 축가 AR','프로포즈 필름','부천시청역 1번 출구 · 300m','경기도 부천시 석천로170번길 19, 부광프라자 2층','1곡 · 2시간']

function faqItems(html){
 const out=[]
 for(const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)){
  const graph=JSON.parse(m[1])['@graph']||[]
  for(const item of graph)if(item['@type']==='FAQPage')for(const q of item.mainEntity)out.push([q.name,q.acceptedAnswer.text])
 }
 return out
}

// 각 페이지 숨김 블록 = 그 페이지 화면 문장 (2026-12-06 렌더 본문에서 그대로 옮김)
function fallback(file,html){
 const faq=faqItems(html)
 switch(file){
  case 'solo.html': return [ // 첫 화면 h1(셀프 축가 AR 사전 녹음)이 이미 있어 여기에는 h1을 두지 않는다
   '<p>웨딩 축가 전문 스튜디오</p><p>내 목소리로 미리 준비하는 축가</p>',
   '<h2>Price</h2><p>솔로 1인 · 1곡</p><p>듀엣 2인 · 1곡</p><p>솔로 올인원 패키지 '+won(SOLO)+'</p>'+ul(INCLUDED),
   '<h2>음치여도 괜찮을까요?</h2><p>네! 음정·박자 다 맡겨 주세요</p><p>발음 하나하나 수작업으로 보정해 드려요</p><p>보정 전과 후는 같은 녹음본입니다</p>',
   '<h2>이런 분께 추천드립니다</h2>'+ul(['노래에 자신이 없는 분','친구 부탁·가수 섭외가 부담스러운 분','부르고 싶은 곡이 어려운 분','본식 라이브·컨디션이 걱정인 분']),
   '<h2>노래 한 곡에 120분을 드려요</h2><p>어려운 구간은 마음에 들 때까지 다시 불러요</p>',
   '<h2>노래 못하는데, 괜찮을까요?</h2><p>한 마디씩 끊어서 불러서 괜찮아요!</p>'+ul(['녹음 당일, 두근두근','한 마디씩 디렉팅','어려운 마디는 될 때까지','하나로 이어 듣는 순간']),
   '<h2>음원 편집 · 키 조절 추가 비용 없어요</h2><p>원하는 길이로 자르고, 내 키에 맞춰 드려요</p>',
   '<h2>비율 고민하지 마세요!</h2><p>30% 50% 70% 100% 비율 모두 다 드립니다!</p>',
   '<h2>혹시 마음에 안 들면 어떡하지?</h2><p>마음에 드실 때까지 고쳐 드려요</p>',
   '<h2>자주 묻는 질문을 확인해 보세요</h2>'+qa(faq),
   '<h2>오시는 길</h2>'+ul(ADDRESS_LINES),FOOTER].join('')
  case 'event/solo.html': case 'event/duo.html': case 'contact.html': return [
   '<h1>문의하기</h1>'+ul(INQUIRY),
   '<h2>녹음 날짜와 시작 시간</h2><p>솔로 1인 듀엣 2인 · +4만원</p>'+'<h2>축가 녹음 영수증</h2>'+ul(['녹음 2시간','보컬 튜닝','전문 믹싱','마스터링','음원 전달 녹음일 기준 7일 이내']),FOOTER].join('')
  case 'events.html': return [
   '<h1>위스티아 이벤트</h1><p>예약할 때 적용되는 할인 혜택을 안내해 드려요</p>',
   '<h2>할인 이벤트</h2>'+ul(['위스티아 첫 이용 20,000원 할인 별도 신청 없이 자동 적용','12·1월 방문 20,000원 할인 12월·1월에 녹음하러 오시면 적용돼요','비포 애프터 SNS 업로드 20,000원 할인 문의양식에서 동의하면 적용돼요 (얼굴 모자이크 처리 O)','평일 할인 10,000원 할인 주말·공휴일을 뺀 평일에 녹음하면 적용돼요']),
   FOOTER].join('')
  case 'info/faq.html': return [
   '<h1>자주 묻는 질문</h1><p>처음 준비하는 축가, 궁금한 점이 많으시죠?</p><p>녹음 준비부터 본식까지 하나씩 안내해 드려요</p>',
   qa(faq),FOOTER].join('')
  case 'info/location.html': return [
   '<h1>오시는 길</h1><p>녹음을 위해 방문하실 때 아래 주소를 확인해 주세요</p>'+ul(ADDRESS_LINES),'<p>예약 및 방문은 정상적으로 운영되고 있어요</p>',FOOTER].join('')
  // 2026-12-13 지훈: 셀프 입장곡 녹음 상세 (정가 160,000)
  case 'entrance.html': return [
   '<h1>셀프 입장곡 녹음</h1><p>신부 입장곡 · 부모님 감사 입장곡 · 신랑 입장곡<br>원하는 1곡을 내 목소리로</p>',
   '<h2>Price</h2><p>셀프 입장곡 (1인 · 1곡 · 1절) '+won(ENTRANCE)+'</p>'+ul(['녹음 1시간','음정·박자 보정','전문 믹싱','마스터링']),
   '<h2>노래 1절에 60분을 드려요</h2><p>어려운 구간은 마음에 들 때까지 다시 불러요</p>',
   FOOTER].join('')
  // 2026-12-12 지훈: 듀엣 식전 영상 상세 (정가 400,000)
  case 'duet.html': return [
   '<h1>듀엣 축가·식전 영상</h1><p>예식 전에는 식전 영상으로<br>본식에서는 듀엣 축가로</p>',
   '<h2>Price</h2><p>듀엣 축가·식전 영상 패키지 '+won(DUET_FILM)+'</p>'+ul(['2인 1곡 녹음 2시간','촬영 1시간 · 인터뷰·뮤비','튜닝·믹싱','피부 보정']),
   '<h2>한 편의 영화처럼 이렇게 흘러가요</h2>'+ul(['하객 메시지 와 주신 분들께 건네는 첫인사','두 사람의 인터뷰 처음 만난 날부터 지금까지','립싱크 뮤직비디오 직접 부른 노래에 맞춰 둘이 함께','우리 둘의 사진 함께한 순간들을 노래와 함께','서로에게 전하는 편지 노래로 다 못한 진심']),
   FOOTER].join('')
  case 'proposal.html': return [
   '<h1>프로포즈 · 답프로포즈</h1><p>직접 부른 노래와 우리의 추억으로 완성하는 한 편의 필름</p>',
   '<h2>Price</h2><p>프로포즈 필름 패키지 '+won(PROPOSAL)+'</p>'+ul(['1인 1곡 녹음 1시간','촬영 1시간','튜닝·믹싱','필름 편집']),
   '<h2>이런 고민 있으셨죠?</h2>'+ul(['프로포즈 반지만 주기엔 평범할까 걱정돼요','프로포즈 노래를 잘 못해도 괜찮을까요?','프로포즈 편지만으로는 부족한 것 같아요','프로포즈 들키지 않게 준비할 수 있을까요?']),
   '<h2>한 편의 영화처럼 이렇게 흘러가요</h2>'+ul(['인트로 글귀 마음을 여는 한 줄','인서트 가사를 직접 쓰는 손','우리 둘의 사진·영상 함께한 순간들','녹음 메이킹 마이크 앞에서 진심을 담아','전하는 편지 카메라를 보고 건네는 말'])+'<p>구성은 1:1 맞춤으로, 원하시는 대로 맞춰 드려요</p>',
   '<h2>노래 못하는데, 괜찮을까요?</h2><p>한 마디씩 끊어서 불러서 괜찮아요!</p>'+ul(['녹음 당일, 두근두근','한 마디씩 디렉팅','어려운 마디는 될 때까지','하나로 이어 듣는 순간']),FOOTER].join('')
 }
 return ''
}

// ---------- JSON-LD ----------
const cities=[...['부천시','인천광역시','시흥시','김포시','서울특별시'].map(name=>({'@type':'City',name})),{'@type':'AdministrativeArea',name:'경기도'}]
const KNOWS=['축가 녹음','경기도 축가','경기도 축가 녹음','축가 AR 녹음','AR 축가','셀프 축가','셀프 축가 녹음','축가 사전녹음','결혼식 축가 녹음','신랑 축가','신부 축가','듀엣 축가','프로포즈 노래 녹음','보컬 녹음','보컬 보정','믹싱','마스터링']
const STUDIO_KEYWORDS='축가 녹음, 경기도 축가, 경기도 축가 녹음, 경기도 셀프 축가, 부천 축가 녹음, 인천 축가 녹음, 셀프 축가, 축가 AR 녹음, 축가 사전녹음, 결혼식 축가 녹음, 듀엣 축가, 프로포즈 노래 녹음, 부천 녹음실, 부천 노래 녹음'
const NAVER_BLOG='https://blog.naver.com/wistia_studio'
function services(){
 const provider={'@id':origin+'/#studio'}
 const svc=(id,name,serviceType,description,price,url)=>({'@type':'Service','@id':origin+'/#service-'+id,name,serviceType,description,url:origin+url,provider,areaServed:cities,
  offers:{'@type':'Offer',price,priceCurrency:'KRW',url:origin+url,availability:'https://schema.org/InStock',description:'정가 · 할인은 예약할 때 자동 적용'}})
 return [
  svc('recording','셀프 축가 AR 사전 녹음 · 솔로 올인원 패키지 (1인 1곡)','축가 AR 사전 녹음','1인 1곡 · 녹음 2시간 · 음정·박자 보정 · 전문 믹싱 · 마스터링 포함 · 한 마디씩 1:1 디렉팅 · MR 편집·키 조절 무료 · AR 보컬 비율 30·50·70·100% 모두 제공 · 완성 음원 녹음일 기준 7일 이내 전달',SOLO,'/event/solo'),
  svc('duet','듀엣 축가 AR 사전 녹음 · 듀엣 올인원 패키지 (2인 1곡)','듀엣 축가 녹음','2인 1곡 · 녹음 2시간 · 음정·박자 보정 · 전문 믹싱 · 마스터링 포함 · 1인 구성에 40,000원 추가 · AR 보컬 비율 30·50·70·100% 모두 제공',SOLO+DUET_FEE,'/event/duo'),
  svc('proposal','프로포즈 · 답프로포즈 노래 필름 패키지','프로포즈 노래 녹음 · 영상','1인 1곡 녹음 1시간 + 촬영 1시간 · 튜닝·믹싱·마스터링 · 필름 편집 포함 · 나중에 결혼식 축가용 AR 버전까지',PROPOSAL,'/proposal'),
  svc('entrance','셀프 입장곡 녹음 (1인 1곡 1절)','입장곡 녹음','원하는 1곡을 내 목소리로 · 녹음 1시간 · 음정·박자 보정 · 전문 믹싱 · 마스터링 포함',ENTRANCE,'/entrance'),
  svc('duet-film','듀엣 축가·식전 영상 패키지','듀엣 축가 · 식전 영상','예식 전에는 식전 영상으로, 본식에서는 듀엣 축가로 · 2인 1곡 녹음 2시간 · 촬영 1시간 · 인터뷰·뮤직비디오 · 튜닝·믹싱 · 피부 보정',DUET_FILM,'/duet')
 ]
}
const isOldService=item=>item['@type']==='Service'
function updateGraph(body,path){
 const data=JSON.parse(body),graph=data['@graph']
 if(!graph)return body
 const meta=SEO.routes[path]
 for(const item of graph){
  const t=item['@type']
  if((t==='WebPage'||t==='ContactPage')&&meta){
   item.name=meta.title;item.description=meta.description
   item.url=origin+path;item['@id']=item.url+'#webpage'
  }
  if(t==='FAQPage')item['@id']=origin+path+'#faq'
  if(t==='Organization'){
   item.sameAs=[...new Set([...(item.sameAs||[]),NAVER_BLOG])]
  }
  if(t==='ProfessionalService'||t==='LocalBusiness'){
   item.description='부천·인천·경기도 축가 녹음 스튜디오 · 셀프 축가 AR 사전녹음 · 듀엣 축가 · 프로포즈 노래 녹음 · 한 마디씩 1:1 디렉팅, 음정·박자 보정, 전문 믹싱·마스터링, 30·50·70·100% 보컬 비율 제공'
   item.address={'@type':'PostalAddress',streetAddress:'석천로170번길 19, 부광프라자 2층',addressLocality:'부천시 원미구',addressRegion:'경기도',addressCountry:'KR'}
   item.geo={'@type':'GeoCoordinates',latitude:37.50266428733948,longitude:126.76395112958605}
   item.areaServed=cities
   item.priceRange='₩160,000~₩400,000'
   item.knowsAbout=KNOWS
   item.keywords=STUDIO_KEYWORDS
   item.sameAs=[...new Set([...(item.sameAs||[]),NAVER_BLOG])]
   delete item.telephone; delete item.aggregateRating; delete item.review
   item.hasOfferCatalog={'@type':'OfferCatalog','name':'위스티아 축가 · 프로포즈 녹음 패키지','itemListElement':services().map(s=>({'@type':'Offer',itemOffered:{'@id':s['@id']},price:s.offers.price,priceCurrency:'KRW'}))}
  }
 }
 const next=[...graph.filter(item=>!isOldService(item)),...services()]
 return JSON.stringify({...data,'@graph':next},null,1)
}

function setMeta(html,attr,key,value){
 const re=new RegExp('(<meta '+attr+'="'+key.replace(/[:]/g,'\\:')+'" content=")[^"]*(")')
 if(!re.test(html))return html
 return html.replace(re,(_,a,b)=>a+esc(value)+b)
}

export function applySeo(html,file){
 const path=PAGES[file]
 if(!path)return html
 const m=SEO.routes[path]
 html=html.replace(/<title>[^<]*<\/title>/,'<title>'+esc(m.title)+'</title>')
 html=setMeta(html,'name','description',m.description)
 html=setMeta(html,'name','keywords',m.keywords)
 html=setMeta(html,'property','og:title',m.title)
 html=setMeta(html,'property','og:description',m.description)
 html=setMeta(html,'property','og:url',origin+path)
 html=html.replace(/(<link rel="canonical" href=")[^"]*(")/,(_,a,b)=>a+origin+path+b)
 if(/<meta name="twitter:title"/.test(html))html=setMeta(html,'name','twitter:title',m.title)
 if(/<meta name="twitter:description"/.test(html))html=setMeta(html,'name','twitter:description',m.description)
 // 홈은 네 서비스 링크와 자체 구조화 데이터가 이미 있는 정적 페이지다.
 if(file==='index.html')return html
 html=html.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g,(_,a,body,b)=>a+'\n'+updateGraph(body,path)+'\n'+b)
 const fb=fallback(file,html)
 html=html.replace(/(<div class="seo-fallback" data-seo-fallback[^>]*>)[\s\S]*?(<\/div><\/main>)/,(_,a,b)=>a+fb+b)
 // 네이버 '대체 텍스트 없음': 숨겨진 메타 픽셀 이미지·작은 로고에 alt
 html=html.replace(/(src="https:\/\/www\.facebook\.com\/tr\?[^"]*") alt=""/g,'$1 alt="Meta Pixel"')
 html=html.replace(/(<img src="\/assets\/img\/wistia-logo-small\.webp" width="28" height="28") alt=""/g,'$1 alt="위스티아"')
 if(!/application\/rss\+xml/.test(html))html=html.replace(/(<link rel="canonical"[^>]*>)/,'$1\n  <link rel="alternate" type="application/rss+xml" title="위스티아 스튜디오" href="https://www.wistiastudio.com/rss.xml">')
 return html
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 for(const file of Object.keys(PAGES)){
  const p=resolve(root,file),before=readFileSync(p,'utf8'),after=applySeo(before,file)
  if(after!==before){writeFileSync(p,after);console.log('updated',file)}
 }
}
