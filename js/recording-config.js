(function (global) {
 const prices=global.WistiaPackages, money=prices.money
 // 2026-11-19 지훈: 상품은 하나 — 녹음 2시간 + 보컬 튜닝 + 전문 믹싱 + 마스터링, 정가 240,000원 (50분·1시간 30분·2시간 30분은 없앴다)
 const included=[
  ['recording','녹음 2시간','한 마디씩 끊어서 1:1 디렉팅으로 녹음해요',120000,'🎙️'],
  ['tuning','보컬 튜닝','틀어진 음정과 박자를 자연스럽게 보정해요',40000,'🎵'],
  ['recordingMix','전문 믹싱','목소리를 더욱 선명하고 풍성하게 만들어요',40000,'🎚️'],
  ['recordingMaster','마스터링','전체 음질과 음압을 최종적으로 다듬어요',40000,'🎧']
 ]
 const list=included.reduce((sum,item)=>sum+item[3],0)
 const baseMinutes=120,duetFee=40000
 // 2026-11-20 지훈: 축가 AR에서 녹음 메이킹 옵션은 없앤다
 // 2026-11-20 지훈: 3일 이내 작업 옵션은 없앤다 — 작업 기간은 녹음일 기준 7일 이내 하나
 const keys=['firstUse','people','recordingMinutes']
 // 2026-11-18 지훈: 이벤트는 달이 바뀌면 그대로 다음 달 이벤트로 이어진다 — 글자 ‘N월’과 말일은 오늘(한국 시간) 기준으로 자동
 // 2026-11-19 지훈: 이벤트는 ‘N월 최저가 보상 이벤트’ −40,000원 (마스터링 무료 이벤트는 끝)
 const monthly=(date=prices.today())=>!prices.december(date)
 const eventAmount=40000
 const eventMonth=(date=prices.today())=>Number(date.slice(5,7))+'월'
 const eventUntil=(date=prices.today())=>{const y=Number(date.slice(0,4)),m=Number(date.slice(5,7));return m+'월 '+new Date(Date.UTC(y,m,0)).getUTCDate()+'일까지'}
 const eventLabel=(date=prices.today())=>eventMonth(date)+' 최저가 보상 이벤트'
 function preset(tier,duo=false){
  return {people:tier==='D'||duo?'1':'0',recordingMinutes:String(baseMinutes),firstUse:'1'}
 }
 function selection(params,duo=false){
  const tier=params.get('package'), v=preset(['A','B','C','D'].includes(tier)?tier:null,duo)
  for(const key of keys){const val=params.get(key);if(key==='recordingMinutes'?val==='120':['0','1'].includes(val))v[key]=val}
  return v
 }
 // 2026-11-20 지훈: 프로포즈 필름 — 녹음 1시간 + 촬영 1시간(+영상 편집), 옵션 없음, 정가 280,000(축가 240,000 − 1시간 40,000 + 필름 80,000)
 const proposalIncluded=[['recording','1인 1곡 녹음 1시간'],['filming','촬영 1시간'],['tuning','보컬 튜닝 · 전문 믹싱 · 마스터링'],['film','필름 편집']]
 const proposalList=300000
 // 듀엣 영상은 녹음 2시간, 촬영 1시간, 차량 이동 1시간을 포함한다
 const duetFilmIncluded=[['recording','2인 1곡 녹음 2시간'],['filming','촬영 1시간'],['travel','차량 이동 1시간'],['tuning','보컬 튜닝 · 전문 믹싱 · 마스터링'],['film','필름 편집 · 피부 보정']]
 const entranceIncluded=[['recording','녹음 1시간 (1인 · 1곡 · 1절)'],['tuning','보컬 튜닝 · 전문 믹싱 · 마스터링']]
 function proposalQuote(v,date,film=false,entrance=false){
  const discounts=[{key:'first',label:'첫 이용 할인',amount:prices.firstAmount(date)}]
  if(monthly(date))discounts.push({key:'monthly',label:eventLabel(date),amount:eventAmount})
  const benefit=prices.dateDiscount(v.bookingDate,date)
  const advance=benefit?.key==='advance1'?benefit:null
  if(benefit)discounts.push(benefit)
  // 2026-12-01 지훈: 비포 애프터 SNS 업로드 동의(얼굴 모자이크 처리)하면 −20,000 — 문의양식 확인 단계 체크, 셀프 축가·프로포즈 모두
  if(v.beforeAfter==='1')discounts.push({key:'beforeAfter',label:'비포애프터 업로드 할인',amount:20000})
  const discount=discounts.reduce((sum,d)=>sum+d.amount,0)
  // 2026-11-26 지훈: 프로포즈 이용 시간은 2시간 — 녹음 1시간 + 촬영 1시간, 녹음 시간 추가는 없다
  const minutes=film?120:60,options=[]
  if(entrance){const total=entranceList-discount;return {v,minutes:60,recordingMinutes:60,filmingMinutes:0,making:false,bookingMinutes:60,offer:true,advance,list:entranceList,base:entranceList,options,optionTotal:0,discounts,discount,total,delivery:'녹음일 기준 7일 이내',proposal:true,entrance:true,included:entranceIncluded,package:{key:'entrance',name:'셀프 입장곡 녹음',title:'1인 · 1곡 · 1절 · 녹음 1시간 + 튜닝·믹싱·마스터링'}}}
  const optionTotal=options.reduce((sum,o)=>sum+o.price,0)
  const listPrice=film?duetFilmList:proposalList
  return {v,minutes,recordingMinutes:minutes,filmingMinutes:60,making:false,bookingMinutes:film?(global.WistiaBooking?.duetFilmMinutes??240):minutes+60,offer:true,advance,list:listPrice,base:listPrice,options,optionTotal,discounts,discount,total:listPrice+optionTotal-discount,delivery:'녹음일 기준 7일 이내',proposal:true,film,included:film?duetFilmIncluded:proposalIncluded,package:film?{key:'duetfilm',name:'듀엣 축가·식전 영상',title:'녹음 2시간 + 촬영 1시간 + 차량 이동 1시간 + 튜닝·믹싱·마스터링 + 필름 편집'}:{key:'proposal',name:'프로포즈 필름',title:'녹음 1시간 + 촬영 1시간 + 튜닝·믹싱·마스터링 + 필름 편집'}}
 }
 function quote(v,date=prices.today()){
  if(v.product==='proposal')return proposalQuote(v,date)
  if(v.product==='duetfilm')return proposalQuote(v,date,true)
  if(v.product==='entrance')return proposalQuote(v,date,false,true)
  // 2026-11-26 지훈: 녹음 2시간 고정(3타임), 녹음 1시간 추가는 없다
  const minutes=baseMinutes, duet=v.people==='1'
  const selected=[]
  if(duet)selected.push({key:'duet',label:'2인 (듀엣곡)',price:duetFee})
  const discounts=[]
  // 2026-11-16 지훈: 첫 이용 할인은 문의 맨 위 스위치가 켜졌을 때만 (기본 켜짐)
  if(v.firstUse!=='0')discounts.push({key:'first',label:'첫 이용 할인',amount:prices.firstAmount(date)})
  if(monthly(date))discounts.push({key:'monthly',label:eventLabel(date),amount:eventAmount})
  const benefit=prices.dateDiscount(v.bookingDate,date)
  const advance=benefit?.key==='advance1'?benefit:null
  if(benefit)discounts.push(benefit)
  // 2026-12-01 지훈: 비포 애프터 SNS 업로드 동의(얼굴 모자이크 처리)하면 −20,000 — 문의양식 확인 단계 체크, 셀프 축가·프로포즈 모두
  if(v.beforeAfter==='1')discounts.push({key:'beforeAfter',label:'비포애프터 업로드 할인',amount:20000})
  const optionTotal=selected.reduce((sum,o)=>sum+o.price,0),discount=discounts.reduce((sum,d)=>sum+d.amount,0)
  return {v,minutes,recordingMinutes:minutes,filmingMinutes:0,making:false,bookingMinutes:minutes,offer:true,advance,list,base:list,options:selected,optionTotal,discounts,discount,total:list+optionTotal-discount,delivery:'녹음일 기준 7일 이내',package:{key:'custom',name:'축가 녹음',title:'녹음 2시간 + 보컬 튜닝 + 전문 믹싱 + 마스터링'}}
 }
 // 기본 구성 그대로(1인, 첫 이용) 받는 가격
 const startPrice=(date=prices.today())=>list-prices.firstAmount(date)-(monthly(date)?eventAmount:0)
 const radio=(key,value,current,copy)=>'<label><input type="radio" name="'+key+'" value="'+value+'"'+(current===value?' checked':'')+'>'+copy+'</label>'
 const field=(number,title,body)=>'<fieldset><legend><i>'+number+'</i> '+title+'</legend>'+body+'</fieldset>'
 // 2026-11-20 지훈: 문의 1단계(구성)는 없앤다 — 숨긴 값만 두고, 인원(1인/2인)은 날짜 선택 위에서 고른다, 녹음 시간 추가 선택도 없음
 const hiddenMinutes='<input type="radio" name="recordingMinutes" value="120" checked hidden>'
 function editor(v){
  return '<div class="recording-config" hidden><input type="hidden" name="firstUse" value="1">'+hiddenMinutes+'<div class="rc-receipt-slot" data-rc-summary></div></div>'
 }
 // 2026-12-02 지훈: 탭에 금액 대신 듀엣에만 +4만원 표시
 // 2026-11-30 지훈: 문의양식 인원 칸을 상세페이지와 같은 솔로 | 듀엣 탭으로 (시안 3) — 값은 그대로 people 0/1
 function peoplePicker(v){
  const tab=(value,label,price)=>'<label><input type="radio" name="people" value="'+value+'"'+(v.people===value?' checked':'')+'><b>'+label+'</b><small>'+price+'</small></label>'
  return '<div class="recording-config wf-people-pick wf-people-tabs"><fieldset><legend>축가 종류</legend><div class="rc-pair">'+tab('0','솔로','1인')+tab('1','듀엣','2인 · +4만원')+'</div></fieldset></div>'
 }
 function inquiryHref(v){return "/event/"+(v.people==="1"?"duo":"solo")+"?"+query(v)}
 // 2026-11-30 지훈: 상세 가격 카드 시안 A — 위 탭(솔로 | 듀엣)으로 카드가 바뀌고, 아래 문의양식 버튼도 고른 쪽(1인/2인)으로 간다
 const priceInclusions=(duo,hours=2)=>'<ul class="rc-e-incl">'+(duo?'<li><i aria-hidden="true">👥</i>2인 1곡</li>':'')+'<li><i aria-hidden="true">🎙️</i>녹음 '+hours+'시간</li><li><i aria-hidden="true">🎚️</i>음정·박자 보정</li><li><i aria-hidden="true">🎛️</i>전문 믹싱</li><li><i aria-hidden="true">💿</i>마스터링</li></ul>'
// 2026-12-01 지훈: 상세 가격 칸 시안 3 — 왼쪽 가격, 오른쪽 할인 목록(PC), 폰은 위아래. 아래 구성 4칸
const priceCard=(duo,on)=>{const d=dealData(false,duo)
  return '<div class="rc-price-card rc-price-e rc-price-3" data-rc-card="'+(duo?'duo':'solo')+'"'+(on?'':' hidden')+'><div class="rc-e-main"><b>'+(duo?'듀엣':'솔로')+' 올인원 패키지</b><del class="rc-shortcut-original">'+money(d.full)+'</del><strong class="rc-e-price">'+d.price.toLocaleString('ko-KR')+'<span class="rc-shortcut-unit">원</span></strong><small class="rc-e-cap">최대 할인가</small></div>'+priceInclusions(duo)+deals(duo)+'</div>'} // 모바일에서 포함 항목은 할인 목록 위에 표시
const dealIcons={first:'🎁',advance1:'📅',decRecording:'🗓️',beforeAfter:'🎬'}
// 2026-12-12 지훈: 듀엣 식전 영상 정가 400,000 = 녹음 2시간 12만 + 튠·믹싱·마스터 12만 + 촬영 1시간 6만 + 필름 편집 1시간 6만 + 인원 추가 4만 — 할인은 셀프 축가와 같음
const duetFilmList=400000
// 2026-12-13 지훈: 셀프 입장곡 녹음(신부·부모님 감사·신랑 입장곡, 1인 1절) 정가 160,000 = 녹음 1시간 6만 + 보컬 튜닝(1절) 2만 + 전문 믹싱 4만 + 마스터링 4만, 할인은 셀프 축가와 같음
const entranceList=160000
function dealData(proposal=false,duo=false,film=false,entrance=false){
  const full=entrance?entranceList:film?duetFilmList:proposal?proposalList:list+(duo?duetFee:0)
  const offers=prices.discountOffers
  const amount=key=>offers.find(o=>o.key===key)?.discount||0
  const best=amount('first')+amount('beforeAfter')+Math.max(amount('decRecording'),amount('advance1'))
  return {full,offers:offers.map(o=>({...o,icon:dealIcons[o.key],short:o.key==='advance1'?o.detail:''})),best,price:full-best}
}
function giftOffers(offers,summary=''){
  const count=['','한','두','세','네','다섯','여섯'][offers.length]||String(offers.length)
  const notes={advance1:'예약일 기준 한 달 이후 방문 시 적용'}
  const title='위스티아의 '+count+' 가지 선물'
  const number=i=>String(i+1).padStart(2,'0')
  const cards=offers.map((o,i)=>'<article class="gift-offer"><span class="gift-index">'+number(i)+'</span><h3 data-svg-title="off">'+o.label+'</h3><strong>−'+o.discount.toLocaleString('ko-KR')+'<span>원</span></strong>'+(o.key==='advance1'?'<p class="privacy-note">'+o.detail+'</p>':o.key==='beforeAfter'?'<p class="privacy-note">얼굴 모자이크 처리 꼼꼼하게 해드려요!</p>':'')+'</article>').join('')
  const conditions=offers.map((o,i)=>'<p>'+number(i)+' · '+(o.note||notes[o.key]||o.detail)+'</p>').join('')
  return '<section class="gift-pricing" aria-label="'+title+'"><header class="gift-title"><h2 data-svg-title="off">'+title+'</h2></header><div class="gift-ribbon" aria-hidden="true"><i></i></div><div class="gift-list">'+cards+'</div><div class="gift-notes" aria-label="할인 적용 안내">'+conditions+(offers.some(o=>o.key==='decRecording')?'<p>방문 할인과 사전예약 할인은 중복 적용 불가</p>':'')+'<p>조건 충족 시 예약할 때 할인 적용</p></div>'+summary+'</section>'
}
function deals(duo,proposal=false,film=false,entrance=false){
  const d=dealData(proposal,duo,film,entrance)
  if(!d.offers.length)return ''
  return giftOffers(d.offers,'<div class="price-summary"><span>최대 '+(d.best/10000)+'만원 할인</span><strong>'+(d.price/10000)+'만원</strong></div>')
}
// 2026-12-01 지훈: 들어올 때·나갈 때 팝업 시안 C — 동그라미(최대 N만원) + 할인 목록 + 최대 할인가
function dealPopup(proposal=false){
  const d=dealData(proposal)
  if(!d.offers.length)return ''
  return '<div class="dp-circle"><span>최대</span><b>'+(d.best/10000)+'만원</b><span>할인</span></div><ul class="dp-list">'+d.offers.map((o,k)=>'<li><em class="rc-deal-num" aria-hidden="true">'+(k+1)+'</em><span><b class="deal-name"><i aria-hidden="true">'+o.icon+'</i> '+o.label+'</b>'+(o.short?' <small>('+o.short+')</small>':'')+'</span><b>−'+(o.discount/10000)+'만원</b></li>').join('')+'</ul><p class="dp-total"><span>최대 할인가</span><b>'+(d.price/10000)+'만원</b></p>'
}
function toneDeal(duo){
  const full=duo?340000:300000
  const {best,offers}=dealData()
  return {full,best,price:full-best,offers:offers.map(o=>['advance1','decRecording'].includes(o.key)?{...o,note:'1차 방문일 기준 · '+o.detail}:o)}
 }
 function toneQuote(duo,firstDate,firstUse,beforeAfter,reference=prices.today()){
  const {full}=toneDeal(duo)
  const discounts=[]
  if(firstUse)discounts.push({label:'첫 이용 할인',amount:prices.firstAmount()})
  const benefit=prices.dateDiscount(firstDate,reference)
  if(benefit)discounts.push(benefit)
  if(beforeAfter)discounts.push({label:'비포애프터 업로드 할인',amount:20000})
  const discount=discounts.reduce((sum,item)=>sum+item.amount,0)
  return {full,discount,discounts,total:full-discount}
 }
 function toneInquiryHref(duo){return '/event/solo?product=tone&people='+(duo?'1':'0')}
 function tonePriceCard(duo,on){
  const {full,price,best,offers}=toneDeal(duo)
  const gifts=giftOffers(offers,'<div class="price-summary"><span>최대 '+best/10000+'만원 할인</span><strong>'+price/10000+'만원</strong></div>')
  const visits='<div class="visit-plan"><div><b>1차 방문</b><strong>1시간 30분</strong><span>디렉팅 받고 연습하기</span></div><div><b>2차 방문</b><strong>1시간 30분</strong><span>한 달 안에 재방문</span></div></div>'
  return '<div class="rc-price-card rc-price-e rc-price-3" data-rc-card="'+(duo?'duo':'solo')+'"'+(on?'':' hidden')+'>'+
   '<div class="rc-e-main"><b>'+(duo?'듀엣':'솔로')+' 음치 패키지</b><del class="rc-shortcut-original">'+money(full)+'</del><strong class="rc-e-price">'+price.toLocaleString('ko-KR')+'<span class="rc-shortcut-unit">원</span></strong>'+
   '<small class="rc-e-cap">최대 할인가</small></div>'+priceInclusions(duo,3)+visits+gifts+'</div>'
 }
 function shortcuts(tone=false){
  const card=tone?tonePriceCard:priceCard
  const duo=/\/event\/duo/.test(global.location.pathname)||new URLSearchParams(global.location.search).get('people')==='1'
  const tab=(key,label,sub,on)=>'<button type="button" class="rc-tab" data-rc-tab="'+key+'" aria-pressed="'+on+'">'+label+'<small>'+sub+'</small></button>'
  return '<div class="rc-tabs" role="group" aria-label="인원 고르기">'+tab('solo','솔로','1인 · 1곡',!duo)+tab('duo','듀엣','2인 · 1곡',duo)+'</div><div class="ed-hero-types rc-shortcuts rc-shortcuts-one" id="heroBenefitsTitle" role="group" aria-label="축가 녹음 가격">'+card(false,!duo)+card(true,duo)+'</div>'
 }
 global.document.addEventListener('click',event=>{
  const button=event.target.closest?.('[data-rc-tab]');if(!button)return
  const duo=button.dataset.rcTab==='duo',box=button.closest('.ed-hero-actions')||global.document
  box.querySelectorAll('[data-rc-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
  box.querySelectorAll('[data-rc-card]').forEach(c=>{c.hidden=c.dataset.rcCard!==(duo?'duo':'solo')})
  if(box.closest?.("[data-tone-package]")){
   global.document.querySelectorAll('[data-tone-link]').forEach(link=>link.href=toneInquiryHref(duo))
   return
  }
  const href=inquiryHref({...preset('',duo),people:duo?'1':'0'}),dock=global.document.querySelector('.home-dock')
  if(dock){dock.dataset.dockHref=href;dock.querySelectorAll('[data-package-inquiry],[data-home-offer-link]').forEach(a=>{a.href=href})}
 })
 function proposalEditor(v,film=false,entrance=false){
  return '<div class="recording-config" hidden><input type="hidden" name="product" value="'+(entrance?'entrance':film?'duetfilm':'proposal')+'"><input type="hidden" name="firstUse" value="1"><input type="hidden" name="people" value="0">'+hiddenMinutes+'<div class="rc-receipt-slot" data-rc-summary></div></div>'
 }
 function summary(q){
  const line=(label,value,cls='')=>'<div class="rc-rcpt-line'+(cls?' '+cls:'')+'"><dt>'+label+'</dt><dd>'+value+'</dd></div>'
  return '<div class="rc-receipt"><p class="rc-rcpt-brand">WISTIA · '+(q.entrance?'셀프 입장곡 녹음 영수증':q.film?'듀엣 축가·식전 영상 영수증':q.proposal?'프로포즈 필름 영수증':'내 축가 영수증')+'</p><dl>'+
   (q.included||included).map(item=>line(item[1],'포함','is-included')).join('')+
   q.options.map(o=>Array.isArray(o)?{label:o[0],price:o[1]}:o).map(o=>line(o.label,'+'+money(o.price),'is-option')).join('')+
   line('정가','<s>'+money(q.list+q.optionTotal)+'</s>','is-list')+
   q.discounts.map(d=>line(d.key==='monthly'?'✨ '+d.label:d.label,'−'+(d.amount%10000===0?(d.amount/10000)+'만원':money(d.amount)),'is-discount')).join('')+
   '</dl><p class="rc-rcpt-total"><span>합계</span><strong data-rc-total>'+money(q.total)+'</strong></p></div>'
 }
 function firstVisit(){return prices.readCouponClaims().firstVisit!==false}
 function preferences(form){return Object.fromEntries(new FormData(form))}
 function query(v){
  const params=new URLSearchParams()
  for(const key of keys){
   params.set(key,v[key]??'0')
  }
  return params.toString()
 }
 // 2026-12-03 지훈: 할인 이름은 항상 한 줄 — 목록에서 가장 긴 이름이 칸에 들어가도록 그 목록 글씨만 필요한 만큼 줄임(최대 14.5px, 최소 10px)
function fitDealNames(){
  global.document.querySelectorAll('.rc-deals ul,.dp-list').forEach(list=>{
    const names=[...list.querySelectorAll('.deal-name')];if(!names.length||!list.offsetWidth)return
    list.style.removeProperty('--deal-fs');let ratio=1
    names.forEach(name=>{const room=name.parentElement.clientWidth,need=name.scrollWidth;if(need>room&&need)ratio=Math.min(ratio,room/need)})
    if(ratio<1)list.style.setProperty('--deal-fs',Math.max(10,Math.floor(14.5*ratio*10)/10)+'px')
    // 2026-12-07 지훈: 최소 글씨(10px)로도 안 들어가면(큰 글씨 설정 폰) 한 줄 고집하지 않고 줄바꿈 — 금액과 겹치지 않게
    list.classList.toggle('deal-wrap',names.some(name=>name.scrollWidth>name.parentElement.clientWidth+1))
  })
}
if(global.document&&typeof MutationObserver==='function'){let queued=false;const run=()=>{if(queued)return;queued=true;global.requestAnimationFrame(()=>{queued=false;fitDealNames()})};new MutationObserver(run).observe(global.document.documentElement,{childList:true,subtree:true});global.addEventListener('resize',run);global.document.addEventListener('click',()=>setTimeout(run,60))}
global.WistiaRecording={toneQuote,toneDeal,toneInquiryHref,duetFilmList,entranceList,deals,giftOffers,dealData,dealPopup,proposalEditor,peoplePicker,keys,list,included,monthly,eventMonth,eventUntil,eventLabel,eventAmount,startPrice,preset,selection,quote,editor,shortcuts,inquiryHref,summary,query,firstVisit,preferences}
})(window)
