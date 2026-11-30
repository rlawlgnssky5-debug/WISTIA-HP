(function(global){
 'use strict'
 const recording=global.WistiaRecording
 // 2026-11-30 지훈: 문의양식 3단계 — ① 상품(솔로·듀엣 + 예식일) ② 날짜·시간 ③ 확인, 프로포즈는 고를 게 없어 ②부터
 const titles=['상품과 예식일','녹음 날짜와 시작 시간','마지막 확인 후 카톡 문의']
 const steps=['상품','날짜·시간','확인']
 const first=form=>isProposal(form)?1:0
 const LAST=steps.length-1,states=new WeakMap(),esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
 const money=value=>Number(value).toLocaleString('ko-KR')+'원'
 const hours=global.WistiaPackages.hoursText
 const scheduleLabel=()=>'녹음 시간'
 const icon=kind=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true" focusable="false">'+(kind==='calendar'?'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 11h18"/>':kind==='people'?'<circle cx="9" cy="7" r="3"/><path d="M3 21v-4a6 6 0 0 1 12 0v4m2-17a3 3 0 0 1 0 6m1 3a5 5 0 0 1 3 4v4"/>':'<path d="m5 12 4 4L19 6"/>')+'</svg>'
 const error=key=>'<p class="wf-error" id="wf-error-'+key+'" data-wf-error="'+key+'" role="alert" hidden></p>'
 function discountDates(){const today=global.WistiaPackages.today(),format=date=>Number(date.slice(5,7))+'월 '+Number(date.slice(8,10))+'일';return '<div class="wf-earlybird-legend" aria-label="녹음일 사전 예약 할인"><p class="earlybird-one"><strong>'+format(global.WistiaPackages.addMonths(today,1))+'부터</strong><span>10,000원 할인</span></p>'+(global.WistiaPackages.december()?'':'<p class="earlybird-two"><strong>'+format(global.WistiaPackages.addMonths(today,2))+'부터</strong><span>20,000원 할인</span></p>')+'</div>'}
 // 2026-11-30 지훈: 예식일 칸(시안 B) — 연·월·일 세 칸, 미정 없음(꼭 골라야 다음 단계), 1월 예식이면 금액에서 자동 할인
 function weddingField(){
  const year=Number(global.WistiaPackages.today().slice(0,4)),opt=(value,label)=>'<option value="'+value+'">'+label+'</option>'
  const select=(name,label,items)=>'<label class="wf-wed-sel"><span class="sr-only">예식 '+label+'</span><select name="'+name+'" aria-describedby="wf-error-weddingDate"><option value="">'+label+'</option>'+items.join('')+'</select></label>'
  return '<fieldset class="wf-wedding"><legend><span aria-hidden="true">💍</span> 예식일</legend><p class="wf-wedding-sub">결혼식 날짜를 알려주세요</p><div class="wf-wedding-row">'+
   select('weddingYear','연도',[0,1,2].map(i=>opt(year+i,(year+i)+'년')))+select('weddingMonth','월',Array.from({length:12},(_,i)=>opt(String(i+1).padStart(2,'0'),(i+1)+'월')))+select('weddingDay','일',Array.from({length:31},(_,i)=>opt(String(i+1).padStart(2,'0'),(i+1)+'일')))+
   '</div>'+error('weddingDate')+'</fieldset>'
 }
 function weddingDate(form){const y=form.elements.weddingYear?.value,m=form.elements.weddingMonth?.value,d=form.elements.weddingDay?.value;if(!y||!m||!d)return '';const date=y+'-'+m+'-'+d;return new Date(date+'T12:00:00Z').toISOString().slice(0,10)===date?date:'invalid'}
 function weddingMessage(form){if(isProposal(form))return '';const date=weddingDate(form);return !date?'예식일을 골라 주세요':date==='invalid'?'없는 날짜예요 예식일을 다시 확인해 주세요':date<global.WistiaPackages.today()?'오늘 이후의 예식일을 골라 주세요':''}
 function bookingDateField(){return global.WistiaContact.dateField('bookingDate','녹음 날짜').replace('<legend>② 녹음 날짜</legend>','<legend class="sr-only">녹음 날짜 선택</legend>').replace('name="bookingDateMode" value="date"','name="bookingDateMode" value="date" checked').replace('value="unknown" data-contact-date-mode="bookingDate" checked','value="unknown" data-contact-date-mode="bookingDate"').replace('data-contact-date-panel="bookingDate" hidden','data-contact-date-panel="bookingDate"').replace('tabindex="-1" disabled data-calendar-value','tabindex="-1" data-calendar-value').replace('data-calendar="bookingDate" role="dialog"','data-calendar="bookingDate" data-calendar-immediate="true" role="group"').replace('aria-label="녹음 날짜 달력" hidden','aria-label="녹음 날짜 달력"').replace(/<button type="button" class="calendar-close"[\s\S]*?<\/button>/,'')}
 // 2026-11-20 지훈: 프로포즈 필름 문의(?product=proposal)는 고를 옵션이 없어 바로 날짜부터 — 1단계는 숨긴 값만
 const isProposal=form=>form?.dataset.product==='proposal'
 // 2026-11-23 지훈: 문의양식 맨 위에서 셀프 축가 AR ↔ 프로포즈 필름 바로 고르기(시안 1 알약 탭) — 고른 날짜·시간은 그대로 가져간다
 const SWITCH_KEY='wistia_product_switch'
 function productSwitch(proposal){return '<p class="wf-product-sub">어떤 상품으로 문의하시나요?</p><div class="wf-product-seg" role="group" aria-label="문의 상품">'+[['solo','셀프 축가 AR'],['proposal','프로포즈 필름']].map(([key,label])=>{const on=(key==='proposal')===proposal;return '<button type="button" data-wf-product="'+key+'" aria-pressed="'+on+'"'+(on?' class="is-on"':'')+'>'+label+'</button>'}).join('')+'</div>'}
 function switchProduct(form,key){
  const date=form.querySelector('#contact-bookingDate')?.value||'',time=form.querySelector('#contact-time')?.value||''
  try{if(date)global.sessionStorage.setItem(SWITCH_KEY,JSON.stringify({date,time}))}catch{}
  const url=new URL(global.location.href);url.searchParams.delete('package');url.searchParams.delete('people');if(key==='proposal')url.searchParams.set('product','proposal');else url.searchParams.delete('product')
  global.history.replaceState({...global.history.state},'',url.pathname+url.search);global.dispatchEvent(new global.PopStateEvent('popstate'))
 }
 function carrySchedule(form){
  let carry=null;try{carry=JSON.parse(global.sessionStorage.getItem(SWITCH_KEY)||'null');global.sessionStorage.removeItem(SWITCH_KEY)}catch{}
  if(!carry?.date)return false
  const date=form.querySelector('#contact-bookingDate'),time=form.querySelector('#contact-time')
  if(!global.WistiaContact.calendar.selectableDate(carry.date,'bookingDate'))return false
  date.value=carry.date;time.value=carry.time||'';return true
 }
 function render(key){
  const proposal=new URLSearchParams(global.location.search).get('product')==='proposal'
  const selected=recording.selection(new URLSearchParams(global.location.search),key==='duo')
  const sections=[
   proposal?recording.proposalEditor(selected):recording.editor(selected)+recording.peoplePicker(selected)+weddingField(),
   '<div class="wf-schedule" data-wf-date-view>'+discountDates()+bookingDateField()+'<p class="wf-discount-banner" data-wf-advance-note aria-live="polite" hidden></p>'+error('bookingDate')+'<div class="wf-schedule wf-time-view" data-wf-time-view><div class="wf-schedule-heading"><p data-wf-selected-date tabindex="-1"></p><button type="button" data-wf-change-date>'+icon('calendar')+'날짜 다시 고르기</button></div>'+global.WistiaContact.timeField().replace('role="radiogroup"','role="group"').replace('<legend>방문 희망 시간</legend>','<legend>시작 시간 <small data-wf-duration>2시간 진행</small></legend><p class="wf-recording-range" data-wf-recording-range aria-live="polite"></p>')+error('timeStart')+'</div></div>',
   '<label class="wf-field wf-notes-field">특이사항 (선택)<textarea name="specialNotes" rows="3" maxlength="2000" placeholder="궁금한 사항이나 고민되는 부분을&#10;편하게 적어 주세요"></textarea></label><div class="wf-review" data-wf-review></div><p class="wf-payment">결제는 카카오톡에서 맞춤 상담 진행 후 진행돼요</p>'
  ]
  return '<section class="wistia-wizard"><h1>문의하기</h1>'+productSwitch(proposal)+'<form id="contactInquiryForm" data-wizard="true"'+(proposal?' data-product="proposal"':'')+' data-step-total="'+(proposal?steps.length-1:steps.length)+'" data-booking-calendar-opened="true" novalidate><p class="wf-step-label sr-only" data-wf-step-label aria-live="polite"></p><ol class="wf-progress wf-progress-three" aria-label="문의 단계" data-wf-progress-list>'+steps.map((title,i)=>proposal&&i===0?'':'<li data-wf-progress="'+i+'" data-wf-num="'+(proposal?i:i+1)+'"><button type="button" data-wf-goto="'+i+'" aria-label="'+(proposal?i:i+1)+'단계 '+title+'"><span>'+(proposal?i:i+1)+'</span><small>'+title+'</small></button></li>').join('')+'</ol>'+sections.map((body,i)=>'<section class="wf-step" data-wf-step="'+i+'"'+(i?' hidden':'')+'>'+('<h2 tabindex="-1"'+(i===0&&proposal?' class="rc-step-title"':'')+'>'+(proposal&&i===0?'프로포즈 필름 구성':titles[i])+'</h2>')+body+'</section>').join('')+'<div class="wf-nav"><p data-wf-next-hint aria-live="polite" hidden>다음단계 눌러주세요!</p><button type="button" data-wf-prev>이전</button><button type="button" data-wf-next>다음 단계</button><button type="submit" class="wf-submit" hidden>작성한 내용으로 문의하기</button></div><p data-wf-submit-status role="status" hidden></p></form></section>'
 }
 function values(form){const v=Object.fromEntries(new FormData(form));v.firstVisit=recording.firstVisit();delete v.eventDate;delete v.eventDateMode;delete v.paybackBlog;delete v.paybackReaction;delete v.weddingYear;delete v.weddingMonth;delete v.weddingDay;const wed=weddingDate(form);if(wed&&wed!=='invalid')v.weddingDate=wed;return v}
 function quote(form){const v=values(form),q=recording.quote(v);return {...q,v,options:q.options.map(o=>[o.label,o.price])}}
 function range(time,minutes=60){if(!time)return '미정';const start=Number(time.slice(0,2))*60+Number(time.slice(3)),clock=m=>(m>=1440?'다음 날 ':'')+String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');return clock(start)+'~'+clock(start+minutes)}
 function rows(form){const q=quote(form),v=q.v;return [['타입',q.package.name+' | '+q.package.title],['인원',q.proposal?'1곡':v.people==='1'?'2인(듀엣곡) · 1곡':'1인 · 1곡'],['소요 시간',hours(q.bookingMinutes)],['녹음 날짜',v.bookingDate||'미정'],[scheduleLabel(q),range(v.timeStart,q.bookingMinutes)],['추가 옵션',q.options.map(o=>o[0]+' '+'+'+money(o[1])).join('\n')||'없음'],['할인',(q.allDiscounts||q.discounts).map(d=>d.label+' −'+money(d.amount)).join('\n')||'없음'],['음원 전달',q.delivery],['총 금액',money(q.total)]]}
 // Display only: the Kakao text still comes from rows() unchanged
 // 2026-11-19 지훈: 3단계 확인 영수증 시안 3 — 📅 녹음 예약 / 📦 구성 / 💰 금액 아이콘 소제목으로 구분, 합계는 맨 아래
 function reviewHtml(form,q){
  const d=Object.fromEntries(rows(form))
  const line=(label,value,cls='')=>'<div class="rc-rcpt-line'+(cls?' '+cls:'')+'"><dt>'+esc(label)+'</dt><dd>'+value+'</dd></div>'
  const head=(icon,title)=>'<p class="wf-rcpt-head"><span aria-hidden="true">'+icon+'</span>'+title+'</p>'
  const unavailable=form.dataset.scheduleState==='unavailable'
  const included=(q.included||global.WistiaRecording.included||[]).map(item=>line(item[1],'포함','is-muted')).join('')
  return '<div class="rc-receipt wf-review-receipt" style="display:block !important;grid-template-columns:none !important;padding:18px 18px 16px !important;background:#fff !important;border:0 !important"><p class="rc-rcpt-brand">WISTIA · '+(q.proposal?'프로포즈 필름':'축가 녹음')+' 영수증</p>'+
   head('📅','녹음 예약')+'<dl>'+(q.v.weddingDate?line('예식일',esc(q.v.weddingDate),'is-key'):'')+line('날짜',esc(d['녹음 날짜']),'is-key')+line('시간',esc(d[scheduleLabel(q)]),'is-key')+(unavailable?line('일정 확인','상담 후 확정','is-key'):'')+'</dl>'+
   head('📦','구성')+'<dl>'+included+(q.proposal?'':line('인원',esc(d['인원']),'is-key'))+
   q.options.map(([label,price])=>line(label,'+'+money(price),'is-key')).join('')+
   line('음원 전달',esc(q.delivery),'is-muted')+'</dl>'+
   head('💰','금액')+'<dl>'+line('정가','<s>'+money(q.list+q.optionTotal)+'</s>','is-list')+
   (q.allDiscounts||q.discounts).map(x=>line(x.key==='monthly'?'✨ '+x.label:x.label,'−'+money(x.amount),'is-discount')).join('')+
   '</dl><p class="rc-rcpt-total"><span>합계</span><strong>'+money(q.total)+'</strong></p></div>'
 }
 function text(form){
  // 2026-11-19 지훈: 카카오 복사도 영수증 순서 — 📅 녹음 예약 → 📦 구성 → 💰 금액 → 📝 특이사항, 할인 이름은 영수증과 같게
  const v=values(form),q=recording.quote(v),notes=String(v.specialNotes||'').trim().replace(/\r\n?/g,'\n')
  const day=v.bookingDate?' ('+['일','월','화','수','목','금','토'][new Date(v.bookingDate+'T12:00:00Z').getUTCDay()]+')':''
  const added=q.options.map(o=>'- '+o.label+' +'+money(o.price))
  const included=(q.included||recording.included||[]).map(item=>item[1]).join(' · ')
  // One blank line after the title and exactly one between sections; no trailing spaces
  return [q.proposal?'💍 위스티아 | 프로포즈 필름 상담 신청':'🎙️ 위스티아 | 신규 상담 신청','',
   '📅 녹음 예약',...(form.dataset.scheduleState==='unavailable'?['• 일정 확인 : 자동 확인 불가 · 희망 일정 / 상담 후 확정']:[]),...(v.weddingDate?['• 예식일 : '+v.weddingDate]:[]),'• 날짜 : '+(v.bookingDate?v.bookingDate+day:'미정'),'• 시간 : '+range(v.timeStart,q.bookingMinutes).replace('~',' ~ '),'',
   '📦 구성','• '+included+' 포함',...(q.proposal?[...(added.length?['• 추가 옵션 :',...added]:['• 추가 옵션 : 없음']),'• 음원 전달 : '+q.delivery]:['• 인원 : '+(v.people==='1'?'2인':'1인')+' · 1곡',...(added.length?['• 추가 옵션 :',...added]:['• 추가 옵션 : 없음']),'• 음원 전달 : '+q.delivery]),'',
   '💰 금액','• 정가 : '+money(q.list+q.optionTotal),...(q.allDiscounts||q.discounts).map(d=>'• '+d.label+' : -'+money(d.amount)),'━━━━━━━━━━','• 최종 금액 : '+money(q.total),'',
   '📝 특이사항',...(notes?notes.split('\n').map(line=>'• '+line):['• 없음'])].join('\n')
 }
 // The one place price views are reported (GA4 view_price + pixel ViewPrice); trackers dedupe per product per page
 function trackPriceView(q){const payload={content_name:q.package.name+' · '+q.package.title,content_ids:[q.package.name.toLowerCase()],content_type:'product',value:q.total,currency:'KRW'};try{global.wistiaAnalytics?.trackViewPrice?.(payload)}catch{}try{global.wistiaMeta?.trackViewPrice?.(payload)}catch{}}
 // 2026-11-11 지훈: 금액이 바뀌면 숫자가 굴러가듯 올라가거나 내려가요 (2026-11-16 약 900ms로 늘림 — 너무 빨라 그냥 바뀌는 것처럼 보였다, 동작 줄이기 설정이면 바로 표시)
 function roll(state,key,el,total){
  const anim=state.rolls||(state.rolls={}),a=anim[key]||(anim[key]={})
  if(a.frame)global.cancelAnimationFrame?.(a.frame)
  const from=Number.isFinite(a.shown)?a.shown:total
  if(from===total||global.matchMedia?.('(prefers-reduced-motion: reduce)').matches||!global.requestAnimationFrame){a.shown=total;a.frame=0;el.textContent=money(total);el.classList.remove('wf-rolling');return}
  el.textContent=money(from);el.classList.add('wf-rolling')
  let began;const tick=now=>{if(!el.isConnected){a.frame=0;return}began??=now;const t=Math.min(1,(now-began)/900);a.shown=t===1?total:Math.round((from+(total-from)*(1-Math.pow(1-t,2)))/1000)*1000;el.textContent=money(a.shown);if(t<1)a.frame=global.requestAnimationFrame(tick);else{a.frame=0;el.classList.remove('wf-rolling')}};a.frame=global.requestAnimationFrame(tick)
 }
 // 2026-11-18 지훈: 다음 단계 버튼 위에 항상 ‘총 N원 할인 중’ (할인이 0원이면 숨김)
 function updateAmount(button,total,state,discount=0){
  if(state.priceTarget===total&&state.saveTarget===discount)return
  state.saveTarget=discount
  button.setAttribute('aria-label','다음 단계 · '+money(total)+(discount?' · 총 '+money(discount)+' 할인 중':''))
  let amount=button.querySelector('[data-wf-amount]');if(!amount){button.innerHTML='<small class="wf-next-save" data-wf-save aria-hidden="true" hidden></small><span class="wf-next-main" aria-hidden="true">다음 단계 · <span data-wf-amount></span></span>';amount=button.querySelector('[data-wf-amount]')}
  const save=button.querySelector('[data-wf-save]');if(save){save.hidden=!discount;save.textContent=discount?'총 '+money(discount)+' 할인 중':''}
  if(state.priceTarget===total)return
  state.priceTarget=total;roll(state,'next',amount,total)
 }
 function update(form,{save=true,track=true}={}){
  const state=states.get(form);if(!state)return
  const q=quote(form)
  form.querySelector('[data-rc-summary]').innerHTML=recording.summary(q)
  const totalEl=form.querySelector('[data-rc-total]');if(totalEl)roll(state,'summary',totalEl,q.total)
  form.querySelector('[data-wf-location-duration]').textContent='1곡 · '+hours(q.bookingMinutes)
  const advance=q.advance,note=form.querySelector('[data-wf-advance-note]')
  note.hidden=!advance;note.textContent=advance?money(advance.amount)+' 할인 적용돼요!':'';note.classList.toggle('is-applied',!!advance)
  const dateNow=q.v.bookingDate||'',timeNow=q.v.timeStart||''
  const dateTouch=state.lastDate!==undefined&&state.step===1&&(state.lastDate!==dateNow||state.lastTime!==timeNow)
  const freshAdvance=dateTouch&&state.lastAdvance===false&&!!advance
  if(freshAdvance)flashDiscount(form,advance.amount)
  state.lastAdvance=!!advance;state.lastDate=dateNow;state.lastTime=timeNow
  if(dateTouch&&state.lastDiscount!==undefined&&q.discount>state.lastDiscount&&!(q.v.firstVisit==='1'&&!state.lastFirst)&&!(q.v.yearEndCoupon==='1'&&!state.lastYearEnd)){global.WistiaPackages.celebrate(note)}
  state.lastDiscount=q.discount;state.lastFirst=q.v.firstVisit==='1';state.lastYearEnd=q.v.yearEndCoupon==='1'
  const discountList=form.querySelector('[data-wf-discounts]');if(discountList)discountList.innerHTML=(q.allDiscounts||q.discounts).map(d=>'<div><dt>'+esc(d.label)+'</dt><dd>−'+money(d.amount)+'</dd></div>').join('')
  form.dataset.bookingMinutes=String(q.bookingMinutes);updateAmount(form.querySelector('[data-wf-next]'),q.total,state,q.discount);if(track)trackPriceView(q)
  form.querySelector('[data-wf-review]').innerHTML=reviewHtml(form,q)
  form.dataset.wfCurrentStep=String(state.step);if(!form.dataset.wfTimeMode)timeMode(form,false);form.querySelectorAll('[data-wf-step]').forEach(s=>s.hidden=Number(s.dataset.wfStep)!==state.step)
  form.querySelector('[data-wf-step-label]').textContent=(state.step-first(form)+1)+' / '+(steps.length-first(form))+'단계';form.querySelectorAll('[data-wf-progress]').forEach(li=>{const i=Number(li.dataset.wfProgress),active=i===state.step,done=i<state.step;li.classList.toggle('is-current',active);li.classList.toggle('is-complete',done);const button=li.querySelector('button');button.querySelector('span').innerHTML=done?icon('check'):li.dataset.wfNum;state.maxStep=Math.max(state.maxStep||0,state.step);li.classList.toggle('is-reachable',i>state.step&&i<=state.maxStep);button.disabled=i>state.maxStep;if(active)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current')});form.querySelector('[data-wf-next]').hidden=state.step===LAST;form.querySelector('[type="submit"]').hidden=state.step!==LAST
  form.querySelector('[data-wf-recording-range]').textContent=q.v.timeStart?scheduleLabel(q)+' · '+range(q.v.timeStart,q.bookingMinutes):'시작 시간을 골라 주세요'
  syncSchedule(form);global.WistiaContact?.repaintCalendars?.(form);
  const time=form.querySelector('#contact-time');
  const ready=state.step===0?Boolean(form.querySelector('[name="recordingMinutes"]:checked')&&(form.querySelector('[name="people"]:checked')||isProposal(form))&&!weddingMessage(form)):state.step===1?Boolean(form.querySelector('#contact-bookingDate').value&&!form.querySelector('#contact-bookingDate').validationMessage&&time.value&&!time.selectedOptions[0]?.disabled&&form.dataset.scheduleState!=='loading'):false;
  const nextHint=form.querySelector('[data-wf-next-hint]');nextHint.hidden=!ready;/* 2026-11-16 지훈: 말풍선에 지금 받는 할인 합계(시안 2 코랄), 할인 없으면 원래 문구 */const hintAmount=(q.allDiscounts||q.discounts).reduce((sum,d)=>sum+d.amount,0),hintDiscount=hintAmount>0;nextHint.classList.toggle('is-discount',hintDiscount);nextHint.innerHTML=hintDiscount?'<b>'+money(hintAmount)+'</b> 할인 중':'다음단계 눌러주세요!';
  if(save)persistDraft(form)
  if(track)try{global.WistiaInquiryFunnel?.view(form)}catch{}
 }
 function persistDraft(form){const state=states.get(form);if(!state?.draftReady||!global.WistiaBookingDraft)return;global.WistiaBookingDraft.save(state.draftKey,{flow:'recording-v2',fields:{...values(form),...recording.preferences(form)},step:[0,1,4][state.step]+(state.step===1&&form.querySelector('#contact-time')?.value?1:0),view:state.step===1&&form.querySelector('#contact-time')?.value?'time':'date'})}
 function restoreDraft(form,state,onPeople){
  const draft=global.WistiaBookingDraft?.read(state.draftKey);if(!draft)return
  const legacy=draft.fields.recordingMinutes?{}:recording.preset(draft.fields.package,draft.fields.people==='1')
  const fields={...legacy,...draft.fields}
  for(const key of recording.keys)if(fields[key]===''||fields[key]===undefined)fields[key]=legacy[key]??recording.preset(null,state.draftKey==='duo')[key]
  const params=new URLSearchParams(global.location.search)
  let configurationChanged=false
  if(params.has('package')||recording.keys.some(key=>params.has(key))){
   const selected=recording.selection(params,state.draftKey==='duo')
   configurationChanged=recording.keys.some(key=>fields[key]!==selected[key])
   Object.assign(fields,selected)
  }
  for(const name of [...recording.keys,'specialNotes'])form.querySelectorAll('[name="'+name+'"]').forEach(input=>{
   if(input.type==='radio'){if(fields[name]!==undefined)input.checked=input.value===fields[name]}
   else input.value=fields[name]||''
  })
  const wed=draft.fields.weddingDate;if(/^\d{4}-\d{2}-\d{2}$/.test(wed||'')){const [y,m,d]=wed.split('-');[['weddingYear',y],['weddingMonth',m],['weddingDay',d]].forEach(([n,val])=>{const el=form.elements[n];if(el&&[...el.options].some(o=>o.value===val))el.value=val})}
  const date=form.querySelector('#contact-bookingDate'),time=form.querySelector('#contact-time');date.value=global.WistiaContact.calendar.selectableDate(draft.fields.bookingDate,'bookingDate')?draft.fields.bookingDate:'';time.value=date.value?draft.fields.timeStart:''
  state.step=configurationChanged?0:([0,1,1,1,2][draft.step]??0);if(state.step>1&&(!date.value||!time.value))state.step=1;if(state.step>0&&weddingMessage(form))state.step=0
  onPeople(form.elements.people.value==='1'?'duo':'solo')
 }
 function mark(form,key,message,number){const el=form.querySelector('[data-wf-error="'+key+'"]');el.textContent=message;el.hidden=!message;form.elements[key]?.setAttribute?.('aria-invalid',String(!!message));if(message)try{global.WistiaInquiryFunnel?.validation(form,key,number)}catch{}}
 function validate(form,step){
  if(step===0){if(isProposal(form))return true;const message=weddingMessage(form);mark(form,'weddingDate',message,1);return !message}
  const v=values(form);if(step===1){const date=form.querySelector('#contact-bookingDate'),valid=v.bookingDateMode==='date'&&global.WistiaContact.calendar.selectableDate(v.bookingDate,'bookingDate'),message=valid?(date.validationMessage||''):'녹음 날짜를 골라주세요';mark(form,'bookingDate',message,2);if(message)return false
  const time=form.querySelector('#contact-time'),timeMessage=!v.timeStart||time.selectedOptions[0]?.disabled||form.dataset.scheduleState==='loading'?'시작 시간을 골라주세요':'';mark(form,'timeStart',timeMessage,2);return !timeMessage}return true
 }
 // Short pop on the next-button price plus a '할인 적용!' tag when the 1개월 이후 discount starts
 function flashDiscount(form,amount){const button=form.querySelector('[data-wf-next]');if(!button)return;button.classList.remove('wf-price-pop');void button.offsetWidth;button.classList.add('wf-price-pop');button.querySelector('.wf-discount-flash')?.remove();const tag=global.document.createElement('span');tag.className='wf-discount-flash';tag.setAttribute('aria-hidden','true');tag.textContent=money(amount)+' 할인 적용!';button.appendChild(tag);clearTimeout(button._wfFlash);button._wfFlash=setTimeout(()=>{button.classList.remove('wf-price-pop');tag.remove()},1700)}
 // After a date is tapped the time card takes the calendar's place; leaving it shows the calendar again with the date still selected
 // Keep the panel height during that swap so the browser cannot clamp the current scroll position
 function timeMode(form,on){const view=form.querySelector('[data-wf-date-view]'),times=form.querySelector('[data-wf-time-view]');if(!view||!times)return;const heldHeight=view.offsetHeight;if(heldHeight>0)view.style.setProperty('min-height',Math.max(heldHeight,parseFloat(view.style.minHeight)||0)+'px','important');if(on)form.dataset.wfTimeMode='1';else delete form.dataset.wfTimeMode;const note=form.querySelector('[data-wf-weekday-note]');for(const child of view.children)if(child===note){if(on)child.style.removeProperty('display');else child.style.setProperty('display','none','important')}else if(child!==times){if(on)child.style.setProperty('display','none','important');else child.style.removeProperty('display')}if(on)times.style.removeProperty('display');else times.style.setProperty('display','none','important');const back=times.querySelector('[data-wf-change-date]');if(back){if(on)back.style.setProperty('display','inline-flex','important');else back.style.removeProperty('display')}const heading=times.querySelector('[data-wf-selected-date]');if(heading){if(on){heading.setAttribute('role','button');heading.setAttribute('aria-label',heading.textContent+' 날짜 다시 선택');heading.style.cursor='pointer'}else{heading.removeAttribute('role');heading.removeAttribute('aria-label');heading.style.removeProperty('cursor')}}}
 // Popup A: every wizard validation error shows as a centred card; 확인 closes it and restores focus without scrolling
 function popup(message,done){const doc=global.document;doc.querySelector('.wf-popup')?.remove();const wrap=doc.createElement('div');wrap.className='wf-popup';wrap.innerHTML='<div class="wf-popup-card" role="alertdialog" aria-modal="true" aria-labelledby="wf-popup-msg" aria-describedby="wf-popup-sub"><p class="wf-popup-msg" id="wf-popup-msg"></p><p class="wf-popup-sub" id="wf-popup-sub">확인한 뒤 선택을 이어가세요</p><button type="button" class="wf-popup-ok">확인</button></div>';wrap.querySelector('.wf-popup-msg').textContent=message
  const ok=wrap.querySelector('.wf-popup-ok'),close=()=>{wrap.remove();doc.documentElement.classList.remove('wf-popup-open');doc.removeEventListener('keydown',key,true);done?.()},key=e=>{if(e.key==='Escape'||e.key==='Enter'){e.preventDefault();close()}else if(e.key==='Tab'){e.preventDefault();ok.focus()}}
  ok.addEventListener('click',close);wrap.addEventListener('click',e=>{if(e.target===wrap)ok.focus()});doc.addEventListener('keydown',key,true);doc.documentElement.classList.add('wf-popup-open');doc.body.appendChild(wrap);ok.focus({preventScroll:true})}
 function scrollToStep(form){
  const label=form?.querySelector('[data-wf-progress-list]')||form?.querySelector('[data-wf-step-label]');if(!label)return false
  const header=global.document.querySelector('#siteHeader')
  const inset=Math.max(0,header?.getBoundingClientRect().bottom||0)+12
  if(label.getBoundingClientRect().top>=inset)return true
  global.scrollTo({top:global.scrollY+label.getBoundingClientRect().top-inset,behavior:'instant'})
  return true
 }
 function navigate(form,target){const state=states.get(form);if(target>state.step)for(let i=0;i<target;i++)if(!validate(form,i)){state.step=i;update(form);const err=i===1&&form.querySelector('[data-wf-error="bookingDate"]:not([hidden]),[data-wf-error="timeStart"]:not([hidden])');if(i===0){const w=form.querySelector('[data-wf-error="weddingDate"]');popup(w.textContent,()=>form.querySelector('[name="weddingYear"]')?.focus({preventScroll:true}));return}if(err){const time=err.dataset.wfError==='timeStart'&&!!form.querySelector('#contact-bookingDate')?.value;timeMode(form,time);popup(err.textContent,()=>{(time?form.querySelector('[data-wf-selected-date]'):form.querySelector('[data-wf-step="1"] h2')).focus({preventScroll:true})})}else form.querySelector('[data-wf-step="'+i+'"] h2').focus();return}state.step=Math.max(0,Math.min(LAST,target));update(form);form.querySelector('[data-wf-step="'+state.step+'"] h2').focus({preventScroll:true});scrollToStep(form)}
 function syncSchedule(form){const date=form.querySelector('#contact-bookingDate');form.dataset.wfScheduleView='date';const timeView=form.querySelector('[data-wf-time-view]');if(timeView)timeView.hidden=!date.value;form.querySelector('[data-wf-selected-date]').textContent=date.value?global.WistiaContact.calendar.displayDate(date.value):'녹음 날짜를 먼저 선택해 주세요'}
 // 2026-11-26 지훈: 시간 선택 시안 3 — 낮·오후·저녁 타임 카드(아이콘 + 이름 + 시간 + 상태), 수·일은 낮·오후만
 const SUN='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/></svg>',SUNSET='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M5 17a7 7 0 0 1 14 0M2.5 17h19M12 4v3M5.2 8.2l1.6 1.6M18.8 8.2l-1.6 1.6M7 21h10"/></svg>'
 const SLOTS=[['12:00','낮 타임','12:00 ~ 14:00',SUN],['15:00','오후 타임','15:00 ~ 17:00',SUNSET],['13:00','낮 타임','13:00 ~ 15:00',SUN],['16:00','오후 타임','16:00 ~ 18:00',SUNSET],['19:00','저녁 타임','19:00 ~ 21:00','<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/></svg>']]
 function syncTimes(form){
  const list=form.querySelector('[data-calendar-times]'),time=form.querySelector('#contact-time'),date=form.querySelector('#contact-bookingDate');if(!list||!time||!date)return
  const focused=list.contains(global.document.activeElement)?global.document.activeElement.dataset.wfTime:null
  const known=!date.disabled&&!!date.value,loading=form.dataset.scheduleState==='loading';list.hidden=!known||loading;list.closest('[data-time-scroll-wrap]').hidden=!known||loading;time.closest('label').hidden=true;time.disabled=!known
  const hint=form.querySelector('[data-time-date-hint]');hint.hidden=known&&!loading;hint.textContent=known?'가능한 시간을 불러오고 있어요':'녹음 날짜를 먼저 골라 주세요';form.querySelector('[data-time-help]').hidden=true;const q=quote(form);form.querySelector('[data-wf-duration]').textContent=hours(q.bookingMinutes)+' 진행'
  list.setAttribute('aria-busy',String(loading));const days=global.WistiaBooking?.dayStarts?.(date.value)||SLOTS.map(x=>x[0]);list.innerHTML=[...time.options].filter(o=>days.includes(o.value)).map(o=>{const slot=SLOTS.find(x=>x[0]===o.value)||[o.value,o.value,o.value,''],on=!o.disabled&&time.value===o.value,closed=!loading&&o.disabled;return '<button type="button" class="wf-slot'+(closed?' is-closed':'')+'" data-wf-time="'+o.value+'" aria-pressed="'+on+'"'+(loading||closed?' disabled':'')+' aria-label="'+slot[1]+' '+slot[2]+(closed?' 마감':'')+'"><i aria-hidden="true">'+slot[3]+'</i><span><strong>'+slot[1]+'</strong><small>'+slot[2]+'</small></span><em>'+(closed?'마감':on?'선택됨':'예약 가능')+'</em></button>'}).join('');update(form)
  if(focused)list.querySelector('[data-wf-time="'+focused+'"]:not(:disabled)')?.focus({preventScroll:true})
 }

 async function recheckDuration(form,state,increased){
  const time=form.querySelector('#contact-time'),date=form.querySelector('#contact-bookingDate'),picked=time.value,pickedDate=date.value,key=bookingKey(form)
  const check=Symbol();state.durationCheck=check
  await global.WistiaBooking.mount(form,key)
  if(!increased||!picked||!form.isConnected||state.durationCheck!==check||date.value!==pickedDate||time.value)return
  if(state.step>1){state.step=1;update(form)}
  timeMode(form,true)
  const message=picked+' 시작은 늘어난 예약 시간으로 이용하기 어려워요 다른 시간을 골라 주세요'
  mark(form,'timeStart',message)
  popup(message,()=>form.querySelector('[data-wf-selected-date]')?.focus({preventScroll:true}))
 }
 function offerFirstVisit(){}
 function mount(root,{benefits,onPeople,onSubmit}){
  const form=root.querySelector('[data-wizard]'),state={step:0,benefits:benefits||[],draftKey:isProposal(form)?'proposal':values(form).people==='1'?'duo':'solo',draftReady:false,onPeople};states.set(form,state)
  form.querySelector('[data-wf-step-label]').insertAdjacentHTML('beforebegin','<aside class="wf-location-bar" aria-label="녹음실 위치와 예약 소요 시간"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg><div><strong>부천시청역 1번 출구 · 도보 약 300m</strong><small>경기도 부천시 석천로170번길 19, 부광프라자 2층</small></div><span data-wf-location-duration>1곡 · 2시간</span></aside>')
  root.querySelector('.wf-product-seg')?.addEventListener('click',event=>{const button=event.target.closest('[data-wf-product]');if(button&&button.getAttribute('aria-pressed')!=='true')switchProduct(form,button.dataset.wfProduct)})
  restoreDraft(form,state,onPeople);if(carrySchedule(form)&&!weddingMessage(form))state.step=1;if(state.step<first(form))state.step=first(form);onPeople(form.elements.people.value==='1'?'duo':'solo');state.draftReady=true
  form.addEventListener('change',event=>{
   event.stopPropagation();const el=event.target
   if(el.name==='people')onPeople(el.value==='1'?'duo':'solo')
   if(['bookingDateMode','bookingDate','timeStart'].includes(el.name))global.WistiaContact.update(el)
   if(el.name==='bookingDate'){mark(form,'bookingDate','');mark(form,'timeStart','');timeMode(form,!!el.value&&!event.wistiaCouponSync)}
   if(el.name==='timeStart')mark(form,'timeStart','')
   if(/^wedding/.test(el.name)&&!weddingMessage(form))mark(form,'weddingDate','')
   const previousMinutes=Number(form.dataset.bookingMinutes)
   update(form,{save:!event.wistiaCouponSync})
   if(el.name==='recordingMinutes'){
    const minutes=Number(form.dataset.bookingMinutes)
    if(minutes!==previousMinutes)recheckDuration(form,state,minutes>previousMinutes)
   }
  })
  form.addEventListener('input',event=>{if(!recording.keys.includes(event.target.name))update(form,{save:!event.wistiaCouponSync})})
  // Tapping the picked date heading in the time view goes back to the calendar
  form.addEventListener('click',event=>{if(form.dataset.wfTimeMode&&event.target.closest('[data-wf-selected-date]')){timeMode(form,false);return}const day=event.target.closest('[data-calendar="bookingDate"] [data-date],[data-calendar="bookingDate"] [data-calendar-day]');if(day&&!day.disabled)global.setTimeout(()=>{const picked=day.dataset.date||day.dataset.calendarDay;if(!form.dataset.wfTimeMode&&picked&&form.querySelector('#contact-bookingDate')?.value===picked)timeMode(form,true)},0)})
  form.addEventListener('click',event=>{const button=event.target.closest('button');if(!button||button.disabled)return;if(button.hasAttribute('data-wf-change-date')){timeMode(form,false);return}if(button.dataset.wfTime){const time=form.querySelector('#contact-time');time.value=button.dataset.wfTime;time.dispatchEvent(new Event('change',{bubbles:true}));syncTimes(form)}if(button.hasAttribute('data-wf-goto')){const to=Number(button.dataset.wfGoto);if(to<first(form))return;if(to!==state.step&&to<=(state.maxStep||0)){if(state.step===1&&form.dataset.wfTimeMode&&to<1)timeMode(form,false);navigate(form,to)}}if(button.hasAttribute('data-wf-next'))navigate(form,state.step+1);if(button.hasAttribute('data-wf-prev')){if(state.step===1&&form.dataset.wfTimeMode){timeMode(form,false);return}if(isProposal(form)&&state.step<=1){global.history.pushState({...global.history.state,wistiaDepth:(global.history.state?.wistiaDepth||0)+1},'','/proposal');global.dispatchEvent(new global.PopStateEvent('popstate'));return}if(state.step<=first(form)){const url=new URL('/',global.location.href);url.search=global.location.search;url.searchParams.delete('package');for(const [key,value] of new URLSearchParams(recording.query(recording.preferences(form))))url.searchParams.set(key,value);global.history.pushState({...global.history.state,wistiaDepth:(global.history.state?.wistiaDepth||0)+1},'',url.pathname+url.search);global.dispatchEvent(new global.PopStateEvent('popstate'))}else{if(state.step===1&&form.dataset.wfTimeMode)timeMode(form,false);navigate(form,state.step-1)}}})
  form.addEventListener('submit',async event=>{event.preventDefault();event.stopPropagation();if(state.step!==LAST||form.dataset.copyPending)return;const button=form.querySelector('[type="submit"]');form.dataset.copyPending='true';button.disabled=true;try{await global.WistiaBooking.refresh();if(!form.isConnected)return;for(const step of [1])if(!validate(form,step)){state.step=step;update(form);const err=form.querySelector('[data-wf-error="bookingDate"]:not([hidden]),[data-wf-error="timeStart"]:not([hidden])');if(err){const time=err.dataset.wfError==='timeStart';popup(err.textContent,()=>{(time?form.querySelector('[data-wf-selected-date]'):form.querySelector('[data-wf-step="1"] h2')).focus({preventScroll:true})})}else form.querySelector('[data-wf-step="'+step+'"] h2').focus();return}await onSubmit(text(form))}finally{delete form.dataset.copyPending;button.disabled=false}})
  Promise.resolve(global.WistiaBooking.mount(form,bookingKey(form))).then(()=>{if(!form.isConnected)return;if(state.step>1&&!validate(form,1)){state.step=1;update(form)}});update(form)
 }
 function bookingKey(form){return 'ar-'+quote(form).bookingMinutes}
 global.addEventListener('wistia:price-date-change',()=>{
  global.document.querySelectorAll('form[data-wizard]').forEach(form=>update(form,{save:false,track:false}))
 })
 global.WistiaWizard={scrollToStep,currentStep:form=>(states.get(form)?.step??0)+1,render,mount,syncTimes,syncSchedule,text,quote,rows,range,bookingKey,offerFirstVisit}
})(window)
