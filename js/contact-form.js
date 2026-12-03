(function(global){
 const fields=[
  ['source','어디에서 보고 오셨나요?','인스타 / 스레드 / 광고 / 카페 / 블로그'],
  ['service','희망 서비스',''],
  ['eventDate','결혼식 날짜 (예식일)','예: 2026년 11월 15일 또는 미정'],
  ['bookingDate','녹음 방문일 (스튜디오 예약일)','희망 날짜 / 예약 가능 여부는 상담에서 확인'],
  ['time','방문 희망 시간','시작 시간을 고르시면 상품 시간만큼 함께 선택돼요']
 ]
 const sourceChoices=['인스타','스레드','메타 광고','카페','블로그','지인 추천']
 const discoveryChoices=['지인·가족 추천','웨딩플래너·웨딩홀 소개','네이버 검색','인스타그램·유튜브','블로그·카페 후기','기타']
 const snapshotKeys=new Set([...fields.map(field=>field[0]),'eventDateMode','bookingDateMode','timeStart','specialNotes','discovery'])
 const escape=value=>String(value||'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))
 function formatTimeRange(value,minutes=60){const match=/^(\d{2}):(00|30)$/.exec(value||'');if(!match)return '미정';const start=Number(match[1])*60+Number(match[2]),end=start+minutes;const label=clock=>(clock>=1440?'다음 날 ':'')+(Math.floor(clock/60)%24<12?'오전 ':'오후 ')+(Math.floor(clock/60)%12||12)+'시'+(clock%60?' '+clock%60+'분':'');return start>=13*60&&start<=23*60?label(start)+'~'+label(end)+' ('+(global.WistiaPackages?.hoursText(minutes)||(minutes/60)+'시간')+')':'미정'}
 const welcome='🤍 🇼 🇪 🇱 🇨 🇴 🇲 🇪 🤍'
 // 2026-12-01 지훈: 매일 2시간 고정 두 타임(13·16시)
 const timeOptions=[['13:00','낮 타임 13:00~15:00'],['16:00','오후 타임 16:00~18:00']].map(([value,label])=>'<option value="'+value+'">'+label+'</option>').join('')
 // Calendar display uses KST dates; form controls retain the existing ISO value.
 const weekdays=['일','월','화','수','목','금','토']
 const publicHolidays={has:date=>global.WistiaPackages?.isPublicHoliday(date)||false}
 function parseDate(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null
  const date=new Date(value+'T12:00:00Z')
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value?date:null
 }
 function calendarToday(){
  const parts=new Intl.DateTimeFormat('en',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date())
  const part=type=>parts.find(item=>item.type===type).value
  return part('year')+'-'+part('month')+'-'+part('day')
 }
 function displayDate(value){const date=parseDate(value);return date?date.getUTCFullYear()+'년 '+(date.getUTCMonth()+1)+'월 '+date.getUTCDate()+'일 ('+weekdays[date.getUTCDay()]+')':'날짜를 선택해 주세요'}
 function isoDate(date){return date.toISOString().slice(0,10)}
 function bookingHorizon(today=calendarToday()){const year=Number(today.slice(0,4));return {minYear:year,maxYear:year+1,last:String(year+1)+'-12-31'}}
 function selectableDate(value,key,today=calendarToday()){const date=parseDate(value);return !!date&&value>=today&&(key!=='bookingDate'||value<=bookingHorizon(today).last&&(global.WistiaBooking?.operatingDays||[0,3,4,5,6]).includes(date.getUTCDay()))}
 function selectableBookingDate(value,key){
  if(!selectableDate(value,key))return false
  if(key!=='bookingDate')return true
  const date=parseDate(value),from=isoDate(new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),1))),to=isoDate(new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0))),booking=global.WistiaBooking,blocks=booking?.calendarBlocks(from,to)
  // A failed lookup is unknown, not a sold-out date. Allow a wish-date inquiry
  // after failure while preserving every closure from the last successful read.
  return blocks==null?booking?.calendarRangeFailed?.(from,to)===true:!booking.dayClosed(value,booking.calendarKey(),blocks)
 }
 // 2026-12-03 지훈: 평일 할인 날(has-off)은 한 주의 붙어 있는 평일끼리 분홍 박스로 묶고, 박스 위 가운데에 작은 '평일 할인' (weekdayBoxes). 12월 방문 2만원은 달력 머리 분홍 띠로만 알림
 function dayOff(value){return global.WistiaPackages?.weekdayDiscount?.(value)?.amount||0}
 function weekdayBoxes(grid){
  grid.querySelectorAll('.wk-box').forEach(box=>box.remove())
  const cells=[...grid.querySelectorAll('.calendar-day.has-off')];grid.classList.toggle('has-wk-box',cells.length>0)
  if(!cells.length||!grid.offsetWidth)return
  const base=grid.getBoundingClientRect(),rows=new Map()
  cells.forEach(cell=>{const rect=cell.getBoundingClientRect(),key=Math.round(rect.top);if(!rows.has(key))rows.set(key,[]);rows.get(key).push(rect)})
  rows.forEach(list=>{
   list.sort((a,b)=>a.left-b.left)
   const runs=[];list.forEach(rect=>{const last=runs[runs.length-1];if(last&&rect.left-last[last.length-1].right<rect.width*.5)last.push(rect);else runs.push([rect])})
   runs.forEach(run=>{const left=run[0].left,right=run[run.length-1].right,box=document.createElement('div');box.className='wk-box';box.setAttribute('aria-hidden','true');box.style.cssText='left:'+(left-base.left-3)+'px;top:'+(run[0].top-base.top-3)+'px;width:'+(right-left+6)+'px;height:'+(run[0].height+6)+'px';box.innerHTML='<span>평일 할인</span>';grid.appendChild(box)})
  })
 }
 const wkObserver=typeof ResizeObserver==='function'?new ResizeObserver(entries=>entries.forEach(entry=>weekdayBoxes(entry.target))):null
 function calendarCells(year,month,key,selected='',today=calendarToday(),blocks=null,product='solo',failed=false,discounts=true){
  const first=new Date(Date.UTC(year,month,1)),count=new Date(Date.UTC(year,month+1,0)).getUTCDate()
  let cells='<span class="calendar-empty" aria-hidden="true"></span>'.repeat(first.getUTCDay())
  for(let day=1;day<=count;day++){
   const date=new Date(Date.UTC(year,month,day)),value=isoDate(date),weekdayClosed=key==='bookingDate'&&!(global.WistiaBooking?.operatingDays||[0,1,2,3,4,5,6]).includes(date.getUTCDay()),notionClosed=key==='bookingDate'&&value>=today&&!weekdayClosed&&blocks!==null&&global.WistiaBooking?.dayClosed(value,product,blocks),closed=weekdayClosed||notionClosed,past=value<today,unknown=key==='bookingDate'&&blocks===null&&!past&&!weekdayClosed,enabled=selectableDate(value,key,today)&&!closed&&(!unknown||failed)
   const off=discounts&&key==='bookingDate'&&enabled?dayOff(value):0
   cells+='<button type="button" class="calendar-day'+(off?' has-off off-'+off/10000:'')+(past?' is-past':'')+(notionClosed?' notion-closed':'')+(date.getUTCDay()===0||date.getUTCDay()===6||publicHolidays.has(value)?' calendar-red-day':'')+(value===selected?' is-selected':'')+(value===today?' is-today':'')+'" data-calendar-day="'+value+'"'+(off?' data-discount="'+off+'"':'')+' tabindex="-1"'+(!enabled?' disabled':'')+' aria-label="'+displayDate(value)+(off?' · '+off/10000+'만원 할인':'')+(weekdayClosed?' · 휴무':notionClosed&&!past?' · 마감':past?' · 예약불가':unknown?(failed?' · 카카오톡 확인 필요':' · 확인 중'):'')+'" aria-pressed="'+(value===selected)+'"'+(value===today?' aria-current="date"':'')+'><span>'+day+'</span></button>'
  }
  return cells
 }
 const calendarIcon=direction=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true" focusable="false"><path d="'+(direction==='prev'?'m14 6-6 6 6 6':'m10 6 6 6-6 6')+'"/></svg>'
 function calendarCloseButton(key){
  if(key==='eventDate')return '<button type="button" class="calendar-close" data-calendar-close aria-label="달력 닫기"><span>× 닫기</span></button>'
  return '<button type="button" class="calendar-close" data-calendar-close aria-label="달력 닫기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg><span>닫기</span></button>'
 }
 function syncEventDateClose(calendar,value){
  const close=calendar.querySelector('[data-calendar-close]');if(!close)return
  const chosen=!!value
  close.classList.toggle('is-confirm',chosen)
  close.setAttribute('aria-label',chosen?'선택한 날짜 확인':'달력 닫기')
  close.querySelector('span').textContent=chosen?'확인':'× 닫기'
 }
 function calendarMarkup(key,label){
  const booking=key==='bookingDate'
  return '<div class="contact-calendar'+(booking?' calendar-inline':' calendar-popup')+'" id="calendar-'+key+'" data-calendar="'+key+'" role="dialog" aria-label="'+label+' 달력" hidden'+'><div class="calendar-caption"><strong>날짜 선택</strong><span data-calendar-selection aria-live="polite">날짜를 선택해 주세요</span>'+calendarCloseButton(key)+'</div>'+ (booking?'<p data-calendar-range-status role="status" aria-live="polite" hidden>카카오톡 확인 필요 · 일정 자동 확인이 어렵습니다</p>':'')+'<div class="calendar-navigation"><button type="button" data-calendar-move="-1" aria-label="이전 달">'+calendarIcon('prev')+'</button><div class="calendar-month-selects"><label><span class="sr-only">연도 선택</span><select data-calendar-year aria-label="연도 선택"></select></label><label><span class="sr-only">월 선택</span><select data-calendar-month aria-label="월 선택">'+Array.from({length:12},(_,i)=>'<option value="'+i+'">'+(i+1)+'월</option>').join('')+'</select></label></div><button type="button" data-calendar-move="1" aria-label="다음 달">'+calendarIcon('next')+'</button>'+(booking?'<p class="calendar-perk" data-calendar-perk hidden></p>':'')+'</div><p class="calendar-month-announcement sr-only" data-calendar-month-label aria-live="polite"></p>'+'<div class="calendar-weekdays" aria-hidden="true">'+weekdays.map((day,index)=>'<span'+(index===0?' class="calendar-sunday"':'')+'>'+day+'</span>').join('')+'</div><div class="calendar-grid" data-calendar-grid role="group" aria-label="날짜"></div><div class="calendar-legend"><span><i class="legend-available"></i>예약 가능</span><span><i class="legend-today"></i>오늘</span><span><i class="legend-selected"></i>선택</span></div>'+'</div>'
 }
 const calendarStates=new WeakMap()
 function openDateCalendar(state){
  if(!state.calendar.hidden)return
  state.pendingDate=undefined
  state.mode.checked=true;state.calendar.closest('[data-contact-date-panel]').hidden=false;state.input.disabled=false
  const date=(state.input.value>=calendarToday()?parseDate(state.input.value):null)||parseDate(calendarToday());state.year=date.getUTCFullYear();state.month=date.getUTCMonth()
  state.calendar.hidden=false;state.trigger.setAttribute('aria-expanded','true');paintCalendar(state);positionCalendar(state)
  if(state.key==='bookingDate'){state.input.form.dataset.bookingCalendarOpened='true';global.WistiaBooking?.changed(state.input)}
 }
 function toggleCalendar(state){if(state.calendar.hidden)openDateCalendar(state);else closeCalendar(state)}
 function closeCalendar(state){
  if(!state)return
  if(state.calendar.dataset.calendarImmediate)return
  state.calendar.hidden=true;state.trigger.setAttribute('aria-expanded','false');paintCalendar(state)
 }
 function positionCalendar(state){
  state.calendar.style.width='100%';state.calendar.style.left='';state.calendar.style.top=''
 }
 function paintCalendar(state,focusValue){
  const {calendar,input,key}=state,today=calendarToday(),yearSelect=calendar.querySelector('[data-calendar-year]'),monthSelect=calendar.querySelector('[data-calendar-month]')
  const selected=key==='bookingDate'&&input.form.dataset.wizard?(state.pendingDate??input.value):input.value
  const horizon=bookingHorizon(today),minYear=horizon.minYear,maxYear=key==='bookingDate'?horizon.maxYear:minYear+15
  if(state.year>maxYear){state.year=maxYear;state.month=11}
  if(state.year<minYear){state.year=minYear;state.month=Number(today.slice(5,7))-1}
  yearSelect.innerHTML=Array.from({length:maxYear-minYear+1},(_,i)=>'<option value="'+(minYear+i)+'">'+(minYear+i)+'년</option>').join('')
  monthSelect.innerHTML=Array.from({length:12},(_,i)=>i).filter(i=>state.year!==minYear||i>=Number(today.slice(5,7))-1).map(i=>'<option value="'+i+'">'+(i+1)+'월</option>').join('');yearSelect.value=String(state.year);monthSelect.value=String(state.month)
  calendar.querySelector('[data-calendar-month-label]').textContent=state.year+'년 '+(state.month+1)+'월'
  calendar.querySelector('[data-calendar-move="-1"]').disabled=state.year===minYear&&state.month<=Number(today.slice(5,7))-1
  const nextMonth=calendar.querySelector('[data-calendar-move="1"]');if(nextMonth&&key==='bookingDate')nextMonth.disabled=state.year===maxYear&&state.month===11
  calendar.querySelector('[data-calendar-selection]').textContent=selected?'선택한 날짜: '+displayDate(selected).replace(/^\d+년 /,''):''
  syncEventDateClose(calendar,selected)
  const summary=calendar.parentElement.querySelector('[data-calendar-summary]');summary.textContent=input.value?'선택한 날짜: '+displayDate(input.value).replace(calendarToday().slice(0,4)+'년 ',''):'';summary.hidden=!input.value||!calendar.hidden
  const grid=calendar.querySelector('[data-calendar-grid]')
  const from=isoDate(new Date(Date.UTC(state.year,state.month,1))),to=isoDate(new Date(Date.UTC(state.year,state.month+1,0))),booking=global.WistiaBooking
  const picked=input.form?.querySelector('input[name="package"]:checked')
  const minutes=input.form?.elements.recordingMinutes?.value
  const discounts=minutes?minutes!=='50':!picked||global.WistiaPackages?.packageFor?.(picked.value)?.key!=='A'
  // 2026-12-03 지훈: 12월을 보고 있으면 달력 머리를 분홍 띠로 감싸고 '12월에 방문하면 모든 날 −2만원' (아이디어 2)
  const perk=calendar.querySelector('[data-calendar-perk]'),decOffer=global.WistiaPackages?.discountOffers?.find(offer=>offer.key==='decRecording')
  // 2026-12-03 지훈: 12월은 전구 가랜드 + '반짝이는 12월, 방문하면 −2만원 할인', 아래 '🗓️ 평일에 방문하면 −1만원 할인' (1월부터는 평일 줄만)
  const weekOffer=global.WistiaPackages?.discountOffers?.find(offer=>offer.key==='weekday')
  if(perk){const dec=discounts&&!!decOffer&&state.year===2026&&state.month===11,week=discounts&&!!weekOffer;perk.hidden=!dec&&!week;perk.classList.toggle('is-december',dec);perk.innerHTML=(dec?'<span class="perk-garland" aria-hidden="true"><svg viewBox="0 0 300 30" preserveAspectRatio="none"><path d="M0 4Q75 26 150 6T300 4"/></svg>'+'<i></i>'.repeat(7)+'</span><span class="perk-main">반짝이는 12월, 방문하면 <b>−'+decOffer.discount/10000+'만원 할인</b></span>':'')+(week?'<span class="perk-sub">🗓️ 평일에 방문하면 <b>−'+weekOffer.discount/10000+'만원 할인</b></span>':'')}
  if(wkObserver&&key==='bookingDate'&&!grid.dataset.wkObserved){grid.dataset.wkObserved='1';wkObserver.observe(grid)}
  grid.innerHTML=calendarCells(state.year,state.month,key,selected,today,key==='bookingDate'?booking?.calendarBlocks(from,to)??null:null,booking?.calendarKey()||'solo',booking?.calendarRangeFailed?.(from,to)||false,discounts)
  if(key==='bookingDate')requestAnimationFrame(()=>weekdayBoxes(grid))
  const rangeStatus=calendar.querySelector('[data-calendar-range-status]')
  if(rangeStatus){const failed=booking?.calendarRangeFailed?.(from,to),unknown=booking?.calendarBlocks(from,to)==null;rangeStatus.hidden=!failed&&!unknown;rangeStatus.textContent=failed?'일정 자동 확인이 어려워요 · 희망 날짜를 선택해 문의해 주세요':'예약 가능한 날짜를 불러오고 있어요'}
  if(key==='bookingDate'&&!calendar.hidden&&booking?.loadRange){
   const id=from+':'+to
   if(state.rangeId!==id){state.rangeId=id;booking.loadRange(from,to).catch(()=>{}).finally(()=>{if(state.rangeId===id&&calendar.isConnected)paintCalendar(state)})}
  }
  const active=grid.querySelector('[data-calendar-day="'+(focusValue||input.value||today)+'"]:not(:disabled)')||grid.querySelector('button:not(:disabled)')
  if(active){active.tabIndex=0;if(focusValue&&!calendar.hidden)active.focus({preventScroll:true})}
  if(!calendar.hidden)positionCalendar(state)
 }
 function repaintCalendars(form){form?.querySelectorAll('[data-calendar]').forEach(calendar=>{const state=calendarStates.get(calendar);if(state)paintCalendar(state)})}
 function refreshCalendarRange(from,to){
  global.document?.querySelectorAll('[data-calendar="bookingDate"]').forEach(calendar=>{
   const state=calendarStates.get(calendar)
   if(state&&isoDate(new Date(Date.UTC(state.year,state.month,1)))===from&&isoDate(new Date(Date.UTC(state.year,state.month+1,0)))===to)paintCalendar(state)
  })
 }
 function changeMonth(state,amount){
  const date=new Date(Date.UTC(state.year,state.month+amount,1)),today=parseDate(calendarToday())
  const horizon=bookingHorizon(calendarToday())
  if(date.getUTCFullYear()<today.getUTCFullYear()||(date.getUTCFullYear()===today.getUTCFullYear()&&date.getUTCMonth()<today.getUTCMonth()))return
  if(state.key==='bookingDate'&&date.getUTCFullYear()>horizon.maxYear)return
  state.year=date.getUTCFullYear();state.month=date.getUTCMonth();paintCalendar(state)
 }
 function mountCalendars(form,fresh=false){
  if(!form?.querySelectorAll||!global.document?.addEventListener)return
  form.querySelectorAll('[data-calendar]').forEach(calendar=>{
   const key=calendar.dataset.calendar,input=form.querySelector('#contact-'+key)
   let state=calendarStates.get(calendar)
   if(state){
    if(fresh&&!calendar.hidden&&key==='bookingDate'&&global.WistiaBooking?.loadRange){const from=isoDate(new Date(Date.UTC(state.year,state.month,1))),to=isoDate(new Date(Date.UTC(state.year,state.month+1,0)));global.WistiaBooking.loadRange(from,to,true).catch(()=>{}).finally(()=>{if(calendar.isConnected)paintCalendar(state)})}
    if(key==='bookingDate'&&!fresh)state.rangeId=null
    paintCalendar(state);return
   }
   const date=(input.value>=calendarToday()?parseDate(input.value):null)||parseDate(calendarToday()),trigger=form.querySelector('[data-calendar-trigger="'+key+'"]')
   const mode=form.querySelector('[data-contact-date-mode="'+key+'"][value="date"]')
   state={calendar,key,input,trigger,mode,year:date.getUTCFullYear(),month:date.getUTCMonth()};calendarStates.set(calendar,state)
   if(key==='bookingDate')form.querySelector('[data-contact-date-mode="bookingDate"][value="unknown"]').addEventListener('click',()=>{form.dataset.bookingDateUndecided='true';syncTimeChoices(form)})
   mode.closest('label').addEventListener('click',event=>{
    if(event.target===mode){toggleCalendar(state);return}
    // Native label forwarding focuses the hidden radio and can scroll the page.
    event.preventDefault();const changed=!mode.checked;toggleCalendar(state)
    if(changed)mode.dispatchEvent(new Event('change',{bubbles:true}))
   })
   trigger.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();toggleCalendar(state)}})
   calendar.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button||button.disabled)return
    if(button.hasAttribute('data-calendar-close')){
     if(key==='bookingDate'&&form.dataset.wizard&&state.pendingDate){input.value=state.pendingDate;state.pendingDate=undefined;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}))}
     closeCalendar(state);state.trigger.focus({preventScroll:true});return
    }
    if(button.hasAttribute('data-calendar-move')){changeMonth(state,Number(button.dataset.calendarMove));return}
    const value=button.dataset.calendarDay
    if(value&&selectableBookingDate(value,key)){
     if(key==='bookingDate'&&form.dataset.wizard&&!calendar.dataset.calendarImmediate){state.pendingDate=value;paintCalendar(state);return}
     input.value=value;paintCalendar(state)
     input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}))
    }
   })
   calendar.addEventListener('change',event=>{
    if(!event.target.matches('[data-calendar-year],[data-calendar-month]'))return
    state.year=Number(calendar.querySelector('[data-calendar-year]').value);state.month=Number(calendar.querySelector('[data-calendar-month]').value)
    const today=parseDate(calendarToday());if(state.year===today.getUTCFullYear()&&state.month<today.getUTCMonth())state.month=today.getUTCMonth()
    paintCalendar(state)
   })
   calendar.addEventListener('keydown',event=>{
    const value=event.target.dataset.calendarDay;if(!value)return
    const moves={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}
    if(event.key==='PageUp'||event.key==='PageDown'){event.preventDefault();changeMonth(state,(event.key==='PageUp'?-1:1)*(event.shiftKey?12:1));calendar.querySelector('.calendar-day[tabindex="0"]')?.focus({preventScroll:true});return}
    const amount=moves[event.key];if(!amount)return
    event.preventDefault();const date=parseDate(value);date.setUTCDate(date.getUTCDate()+amount)
    for(let i=0;i<42&&!selectableBookingDate(isoDate(date),key);i++){if(isoDate(date)<calendarToday())return;date.setUTCDate(date.getUTCDate()+Math.sign(amount))}
    if(!selectableBookingDate(isoDate(date),key))return
    state.year=date.getUTCFullYear();state.month=date.getUTCMonth();paintCalendar(state,isoDate(date))
   })
   paintCalendar(state)
  })
  syncTimeChoices(form)
 }
 function syncTimeChoices(form){
  if(form?.dataset.wizard&&global.WistiaWizard)return global.WistiaWizard.syncTimes(form)
  if(!form?.querySelector)return
  const list=form.querySelector('[data-calendar-times]'),time=form.querySelector?.('#contact-time'),date=form.querySelector?.('#contact-bookingDate')
  if(!list||!time||!date)return
  const known=!date.disabled&&!!parseDate(date.value)
  const dateChanged=list.dataset.bookingDate!==date.value,scrollTop=list.scrollTop
  list.dataset.bookingDate=date.value
  list.closest('[data-time-scroll-wrap]').hidden=!known
  list.hidden=!known;time.closest('label').hidden=true;time.disabled=!known
  const hint=form.querySelector('[data-time-date-hint]');hint.hidden=known
  hint.textContent=form.dataset.bookingDateUndecided==='true'?'날짜가 정해지면 카카오톡으로 시간을 같이 맞춰 드릴게요':'날짜를 먼저 골라 주시면 가능한 시간을 보여 드릴게요'
  form.querySelector('[data-time-help]').hidden=!known
  const focused=list.contains(global.document.activeElement)?global.document.activeElement.dataset.calendarTime:null
  const closedLabel=form.dataset.scheduleState==='loading'?'확인 중':'마감'
  const clock=value=>Number(value.slice(0,2))*60+Number(value.slice(3)),start=clock(time.value),minutes=global.WistiaBooking?.duration(global.WistiaBooking?.calendarKey())||60
  const validSelection=known&&!!time.value&&!time.selectedOptions[0]?.disabled
  const clockLabel=minute=>Math.floor(minute/60)+'시'+(minute%60?' '+minute%60+'분':'')
  const help=form.querySelector('[data-time-help]')
  help.classList.toggle('has-time-selection',validSelection)
  help.textContent=validSelection?clockLabel(start)+'~'+clockLabel(start+minutes):'시작 시간을 고르시면 상품 시간만큼 함께 선택돼요'
  const days=global.WistiaBooking?.dayStarts?.(date?.value)
  list.innerHTML=[...time.options].filter(option=>!option.value||!days||days.includes(option.value)).map(option=>{
   const minute=clock(option.value),covered=validSelection&&!!option.value&&minute>=start&&minute<start+minutes,explain=known&&option.disabled&&['hours','duration'].includes(option.dataset.disabledReason)
   const closedReason=option.dataset.disabledReason==='booking'||option.dataset.disabledReason==='sunday'
   return '<button type="button" role="radio" aria-checked="'+(time.value===option.value)+'"'+(covered?' class="is-covered"':'')+' data-calendar-time="'+option.value+'"'+(explain?' aria-disabled="true" data-time-unavailable':!known||option.disabled?' disabled':'')+'>'+escape(option.value?clockLabel(minute):'미정')+(!covered&&known&&option.disabled&&(form.dataset.scheduleState==='loading'||closedReason)?'<small>'+closedLabel+'</small>':'')+'</button>'
  }).join('')
  list.scrollTop=dateChanged?0:scrollTop
  const syncFade=()=>list.closest('[data-time-scroll-wrap]').classList.toggle('has-more-times',list.scrollHeight-list.clientHeight-list.scrollTop>2)
  syncFade()
  if(!list.dataset.mounted){
   list.dataset.mounted='true'
   list.addEventListener('scroll',syncFade,{passive:true})
   list.addEventListener('click',event=>{const button=event.target.closest('button');if(!button||button.disabled)return;if(button.hasAttribute('data-time-unavailable')){const help=form.querySelector('[data-time-help]');help.classList.remove('has-time-selection');help.textContent='이 상품은 '+(global.WistiaBooking?.duration(global.WistiaBooking?.calendarKey())/60||1)+'시간이 필요해서 이 시간엔 시작할 수 없어요';help.hidden=false;return}form.querySelector('[data-time-help]').textContent='시작 시간을 고르시면 상품 시간만큼 함께 선택돼요';time.value=button.dataset.calendarTime;time.dispatchEvent(new Event('change',{bubbles:true}));syncTimeChoices(form)})
   list.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return
    const buttons=[...list.querySelectorAll('button:not(:disabled)')],index=buttons.indexOf(event.target);if(index<0)return
    event.preventDefault();const columns=global.getComputedStyle(list).gridTemplateColumns.split(' ').length,amount={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}[event.key];const next=buttons[(index+amount+buttons.length)%buttons.length];if(!next)return;next.focus({preventScroll:true});const box=list.getBoundingClientRect(),target=next.getBoundingClientRect();if(target.top<box.top)list.scrollTop-=box.top-target.top;else if(target.bottom>box.bottom)list.scrollTop+=target.bottom-box.bottom
   })
  }
  if(focused!==null)list.querySelector('[data-calendar-time="'+focused+'"]')?.focus({preventScroll:true})
 }
 function dateField(key,label){
  return '<fieldset class="contact-field contact-date-field contact-date-'+key+'"><legend>'+(key==='eventDate'?'① ':'② ')+label+'</legend><p class="contact-date-description">'+(key==='eventDate'?'결혼식이 열리는 날짜를 알려 주세요':'스튜디오에 방문해 녹음하실 희망 날짜를 골라 주세요')+'</p><div class="contact-date-toggle"><label data-calendar-trigger="'+key+'" aria-expanded="false" aria-controls="calendar-'+key+'"><input type="radio" name="'+key+'Mode" value="date" data-contact-date-mode="'+key+'"><span>날짜 선택</span></label><label><input type="radio" name="'+key+'Mode" value="unknown" data-contact-date-mode="'+key+'" checked><span>미정</span></label></div><div class="contact-date-picker" data-contact-date-panel="'+key+'" hidden><label class="sr-only" for="contact-'+key+'">'+label+' 날짜</label><input id="contact-'+key+'" name="'+key+'" type="text" hidden tabindex="-1" disabled data-calendar-value>'+ '<p class="contact-date-summary" data-calendar-summary="'+key+'" aria-live="polite" hidden></p>'+calendarMarkup(key,label)+'<small class="contact-input-error" data-contact-date-error="'+key+'" role="alert" hidden></small></div></fieldset>'
 }
 function timeField(){return '<fieldset class="contact-field contact-time-field"><legend>방문 희망 시간</legend><p data-time-date-hint role="status" aria-live="polite">날짜를 먼저 골라 주시면 가능한 시간을 보여 드릴게요</p><div class="contact-time-selects"><label for="contact-time"><span class="sr-only">방문 희망 시간 선택</span><select id="contact-time" name="timeStart" aria-describedby="bookingAvailabilityStatus"><option value="">미정</option>'+timeOptions+'</select></label></div><div class="contact-time-scroll-wrap" data-time-scroll-wrap hidden><div class="calendar-time-grid" data-calendar-times role="radiogroup" aria-label="방문 시작 시간" data-lenis-prevent hidden></div></div><em data-time-help hidden>시작 시간을 고르시면 상품 시간만큼 함께 선택돼요</em><p id="bookingAvailabilityStatus" data-booking-status role="status" aria-live="polite" hidden></p></fieldset>'}
 function discoveryField(){return '<fieldset class="contact-field contact-discovery-field"><legend>처음에 위스티아를 어디서 보고 오셨나요? (선택)</legend><div class="contact-date-toggle contact-discovery" role="radiogroup" aria-label="처음에 위스티아를 어디서 보고 오셨나요?">'+discoveryChoices.map(value=>'<label><input type="radio" name="discovery" value="'+value+'"><span>'+value+'</span></label>').join('')+'</div></fieldset>'}
 function validationIssues(form,{mark=true}={}){
  return [...form.elements].filter(control=>control.willValidate&&control.name!=='name').flatMap(control=>{
   const missing=control.required&&!String(control.value||'').trim(),invalid=missing||!control.validity.valid
   if(!invalid){if(mark)control.removeAttribute('aria-invalid');return []}
   if(mark){control.setAttribute('aria-invalid','true');try{global.WistiaInquiryFunnel?.validation(form,control.name||control.id)}catch{}}
   const label=fields.find(field=>field[0]===(control.name==='timeStart'?'time':control.name))?.[1]||'입력 내용'
   return [{control,label,message:missing?(control.tagName==='SELECT'?'선택해 주세요':'입력해 주세요'):(control.validationMessage||'입력 내용을 확인해 주세요')}]
  })
 }
 function update(target){
  const form=target.closest('#contactInquiryForm');if(!form)return
  if(target.dataset.contactDateMode){const key=target.dataset.contactDateMode;if(key==='bookingDate'&&target.value==='unknown')form.dataset.bookingDateUndecided='true';const panel=form.querySelector('[data-contact-date-panel="'+key+'"]'),input=panel.querySelector('input'),known=target.value==='date';panel.hidden=!known;input.disabled=!known;if(!known){closeCalendar(calendarStates.get(panel.querySelector('[data-calendar]')));input.value='';if(key==='bookingDate')form.querySelector('#contact-time').value='';input.setCustomValidity('');input.removeAttribute('aria-invalid');panel.querySelector('.contact-input-error').hidden=true}}
  const event=form.querySelector('#contact-eventDate')
  if(event&&!event.disabled){const invalid=event.value&&!selectableDate(event.value,'eventDate');event.setCustomValidity(invalid?'오늘 이후의 날짜를 선택해 주세요':'')}
  const booking=form.querySelector('#contact-bookingDate'),dateError=form.querySelector('[data-contact-date-error="bookingDate"]')
  booking.setCustomValidity('');booking.removeAttribute('aria-invalid');dateError.hidden=true
  mountCalendars(form)
  global.WistiaBooking?.changed(target)
 }
 const formatDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(value)?value.replace(/^(\d{4})-(\d{2})-(\d{2})$/,'$1년 $2월 $3일'):value
 function render(quote,{embedded=false,integrated=false}={}){
  const ordered=integrated?['source','eventDate','bookingDate','time'].map(key=>fields.find(field=>field[0]===key)):fields
  const renderedInputs=ordered.map(([key,label,hint])=>{
   if(key==='eventDate'||key==='bookingDate')return dateField(key,label)
   if(key==='time')return timeField()+discoveryField()+'<label class="contact-field contact-notes-field" for="contact-specialNotes"><span>특이사항이나 궁금한 점 (선택)</span><textarea id="contact-specialNotes" name="specialNotes" rows="3" maxlength="2000" ></textarea></label>'
   const id='contact-'+key
   let input
   if(key==='service')input=embedded?'<input id="'+id+'" name="service" value="'+escape(quote?.service||'상담 후 결정')+'" readonly><em>위의 상품 선택에 따라 함께 변경됩니다</em>':'<select id="'+id+'" name="'+key+'" required><option value="">서비스를 선택해 주세요</option>'+['축가 AR 사전 녹음'].map(value=>'<option'+(quote?.service===value?' selected':'')+'>'+value+'</option>').join('')+'</select>'
   else if(key==='source')input='<select id="'+id+'" name="source"><option value="" disabled selected>선택해 주세요</option>'+sourceChoices.map(value=>'<option>'+value+'</option>').join('')+'</select>'
   else input='<input id="'+id+'" name="'+key+'" type="text" maxlength="200" autocomplete="off" placeholder="'+hint+'"'+(key==='source'?' list="contact-sources"':'')+'>'
   return '<label class="contact-field" for="'+id+'"><span'+(key==='source'&&integrated?' class="sr-only"':'')+'>'+label+(key==='service'?'<small>필수</small>':'')+'</span>'+input+(key==='time'?'<em>방문 가능 시간 편하게 적어주세요</em>':'')+'</label>'
  })
  const inputs=renderedInputs.join('')
  if(integrated)return '<section id="bookingSource" class="consultation-step consultation-fields" data-contact-fields aria-labelledby="sourceTitle"><header class="consultation-step-heading"><span class="booking-step">02</span><h2 id="sourceTitle">어디에서 보고 오셨나요?</h2></header><div class="consultation-field-grid">'+renderedInputs[0]+'</div></section><section id="bookingInquiry" class="consultation-step consultation-fields" data-contact-fields aria-labelledby="scheduleTitle"><header class="consultation-step-heading"><span class="booking-step">03</span><h2 id="scheduleTitle">일정 작성</h2><p>아직 정해지지 않은 일정은 미정으로 두셔도 괜찮습니다</p></header><input id="contact-service" name="service" type="hidden" value="'+escape(quote?.service||'상담 후 결정')+'" readonly><div class="consultation-field-grid">'+renderedInputs.slice(1).join('')+'</div></section>'
  return '<section class="contact-page'+(embedded?' contact-embedded':' shell')+'" id="bookingInquiry" aria-labelledby="contact-title"><header class="contact-intro"><p class="contact-welcome">'+welcome+'</p><'+(embedded?'h2':'h1')+' id="contact-title">문의 양식 작성</'+(embedded?'h2':'h1')+'><p>작성한 내용으로 카카오톡 문의하기</p></header><form id="contactInquiryForm" novalidate class="contact-form"><p class="contact-form-heading">[ 𝐂𝐨𝐧𝐭𝐚𝐜𝐭 𝐅𝐨𝐫𝐦 ]</p><p class="contact-form-help">보내주신 내용을 확인한 후 빠르게 안내드리겠습니다 :)<br>일정이 미정이라면 비워 두셔도 괜찮습니다</p>'+inputs+'<aside class="contact-quote"'+(!quote?' hidden':'')+'><strong>선택한 구성도 함께 전달합니다</strong><p>'+escape(quote?.summary)+'</p><small>작성 내용과 함께 복사되며 최종 금액은 상담에서 확인합니다</small></aside>'+submit()+'</form></section>'
 }
 function submitIcon(name){return '<span class="svg-submit-icon" aria-hidden="true">'+(typeof global.studioIcon==='function'?global.studioIcon(name):'<svg class="studio-icon" data-icon="'+name+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true" focusable="false">'+(name==='check'?'<path d="m5 12 4.5 4.5L19 7"/>':'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M5 16H3V3h13v2"/>')+'</svg>')+'</span>'}
 function submit(){return '<p class="contact-privacy-note">입력한 내용은 홈페이지 서버에 저장하거나 자동으로 전송하지 않습니다 개인정보처리방침</p><aside class="inquiry-actions" aria-label="카카오톡 상담 방법"><button type="submit" class="button dark contact-submit" data-submit-state="incomplete" aria-label="작성한 내용으로 카카오톡 문의하기"><span data-submit-label>'+submitIcon('copy')+'작성한 내용으로 카카오톡 문의하기</span></button></aside>'}
 function syncSubmitState(form=document.querySelector('#contactInquiryForm'),extraButton){
  if(!form)return
  const ready=validationIssues(form,{mark:false}).length===0,label='작성한 내용으로 카카오톡 문의하기'
  const buttons=[...document.querySelectorAll('.contact-submit'),...(extraButton?[extraButton]:[])]
  buttons.forEach(button=>{button.dataset.submitState=ready?'ready':'incomplete';button.setAttribute('aria-label',label);button.querySelector('[data-submit-label]').innerHTML=submitIcon(ready?'check':'copy')+label})
  return ready
 }
 function validationEditor(issues){
  return issues.filter(({control})=>control.name!=='name').map(({control,label,message},index)=>{
   const id='inquiry-edit-'+index,attributes=['required','min','max','step','maxlength','minlength','pattern','autocomplete'].map(key=>control.hasAttribute(key)?' '+key+'="'+escape(control.getAttribute(key))+'"':'').join('')
   const common=' id="'+id+'" data-inquiry-edit="'+index+'" aria-describedby="'+id+'-error" aria-invalid="true"'+attributes
   let input
   if(control.tagName==='SELECT')input='<select'+common+'>'+[...control.options].map(option=>'<option value="'+escape(option.value)+'"'+(option.selected?' selected':'')+(option.disabled?' disabled':'')+'>'+escape(option.textContent)+'</option>').join('')+'</select>'
   else if(control.tagName==='TEXTAREA')input='<textarea'+common+'>'+escape(control.value)+'</textarea>'
   else input='<input type="'+escape(control.type||'text')+'"'+common+' value="'+escape(control.value)+'">'
   return '<div class="inquiry-edit-field"><label for="'+id+'">'+escape(label)+'</label>'+input+'<p id="'+id+'-error" class="inquiry-edit-error" role="status">'+escape(label+' '+message)+'</p></div>'
  }).join('')
 }
 function syncReview(){
  const form=document.querySelector('#contactInquiryForm'),review=document.querySelector('#contactReview');if(!form)return;syncSubmitState(form);if(!review)return
  const values=snapshot(form),date=key=>values[key+'Mode']==='date'&&values[key]?formatDate(values[key]):'미정'
  const rows=[['결혼식 날짜 (예식일)',date('eventDate')],['녹음 방문일 (스튜디오 예약일)',date('bookingDate')],['방문 희망 시간',formatTimeRange(values.timeStart,global.WistiaBooking?.duration(global.WistiaBooking?.calendarKey())||60)],['유입 경로',values.source||'선택 안 함']]
  review.innerHTML=rows.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+escape(value)+'</dd></div>').join('')
 }
 function syncQuote(quote){
  const form=document.querySelector('#contactInquiryForm');if(!form)return
  const service=form.querySelector('[name="service"]');if(service?.readOnly)service.value=quote?.service||'상담 후 결정'
  const preview=form.querySelector('.contact-quote');if(preview){preview.hidden=!quote;preview.querySelector('p').textContent=quote?.summary||''}
  syncReview()
 }
 function snapshot(form){
  if(!form)return null
  const values=Object.fromEntries([...new FormData(form)].filter(([key])=>snapshotKeys.has(key)))
  const time=form.querySelector?.('#contact-time'),date=form.querySelector?.('#contact-bookingDate')
  if(time&&(time.disabled||date?.disabled||!date?.value||(form.dataset.scheduleState!=='loading'&&time.selectedOptions[0]?.disabled))){time.value='';values.timeStart=''}
  values.timeStart??=''
  // Keep the canonical start for existing drafts and availability checks, plus the displayed range.
  values.time=formatTimeRange(values.timeStart,global.WistiaBooking?.duration(global.WistiaBooking?.calendarKey())||60)
  return values
 }
 function restore(form,values){
  if(!form||!values)return
  for(const [key,value] of Object.entries(values)){if(key==='service'||!snapshotKeys.has(key))continue;const controls=[...form.elements].filter(el=>el.name===key);controls.forEach(el=>{if(el.type==='radio')el.checked=el.value===value;else el.value=key==='source'&&!sourceChoices.includes(value)?'':value})}
  form.querySelectorAll('[data-contact-date-mode]:checked').forEach(update)
  global.WistiaBooking?.changed(form.querySelector('#contact-bookingDate'))
  mountCalendars(form)
  syncSubmitState(form)
 }
 function text(values,quote){
  const legacy=quote?.text?.split('━━━━━').slice(1).join('━━━━━').trim()||''
  const amount=label=>{const match=new RegExp(label+'\\s*:\\s*([\\d,]+)원').exec(legacy);return match?Number(match[1].replaceAll(',','')):null}
  const section=(start,end)=>{const index=legacy.indexOf(start);return index<0?'':legacy.slice(index+start.length).split(end)[0].trim()}
  const oldOptions=section('추가 옵션 :','\n\n').split('\n').flatMap(line=>{const match=/^(.*?) \+([\d,]+)원/.exec(line);return match?[{label:match[1],amount:Number(match[2].replaceAll(',',''))}]:[]})
  const oldPaybacks=section('선택한 후기 페이백','후기 페이백 합계').split('\n').flatMap(line=>{const match=/^(.+?) ([\d,]+)원$/.exec(line);return match?[{label:match[1],amount:Number(match[2].replaceAll(',',''))}]:[]})
  const estimated=amount('결제 예상 금액')??amount('최종 예상 가격')
  const info=quote?.details||{product:/희망 상품 : (.+)/.exec(legacy)?.[1]||quote?.service||values.service||'미정',base:amount('기본 가격')??estimated,total:estimated,options:oldOptions,paybacks:oldPaybacks,paybackTotal:amount('후기 페이백 합계')||0}
  const money=value=>Number(value).toLocaleString('ko-KR')+'원',shortLabel=label=>label.replace(/ 추가$/,'').replace('인스타그램','인스타')
  const product=info.product.replace(/AR 축가 · (SOLO|DUET)\(([^)]+)\) · (\d+시간)/,'AR 축가 $1 ($2·$3)')
  const lines=['[위스티아 상담 요청]','━━━━━━━━━━━━','📦 상품',product]
  if(info.options.length){lines.push('추가 옵션 :');info.options.forEach(o=>lines.push('· '+shortLabel(o.label)+(o.quantity>1?' '+o.quantity+(o.unit||'회'):'')+' ('+(o.amount?'+'+money(o.amount):'상담 후 안내')+')'))}else lines.push('추가 옵션 : 없음')
  lines.push('','💰 금액','예상 금액 : '+(info.total==null?'상담에서 확인':money(info.total)))
  if(info.base!=null&&info.total!=null&&info.base!==info.total)lines.push('기본 '+money(info.base)+' + 옵션 '+money(info.total-info.base))
  if(info.paybacks.length){lines.push('후기 페이백 :');info.paybacks.forEach(p=>lines.push('· '+shortLabel(p.label)+' (환급 '+money(p.amount)+')'));lines.push('페이백 합계 : 환급 '+money(info.paybackTotal)+' · 결제 때 차감하지 않아요')}else lines.push('후기 페이백 : 없음')
  const date=key=>{const parsed=values[key+'Mode']==='unknown'?null:parseDate(values[key]);if(!parsed)return '미정';return (String(parsed.getUTCFullYear())!==calendarToday().slice(0,4)?parsed.getUTCFullYear()+'년 ':'')+(parsed.getUTCMonth()+1)+'월 '+parsed.getUTCDate()+'일 ('+weekdays[parsed.getUTCDay()]+')'}
  const durationKey=info.productKey||global.WistiaBooking?.calendarKey?.()
  const fromBooking=/^ar-\d+$/.test(String(durationKey||''))?global.WistiaBooking.duration(durationKey):0
  const minutes=info.bookingMinutes||fromBooking||60
  lines.push('━━━━━━━━━━━━','📅 일정','예식일 : '+date('eventDate'),'방문 희망일 : '+date('bookingDate'),'방문 희망 시간 : '+formatTimeRange(values.timeStart,minutes),'━━━━━━━━━━━━')
  const notes=String(values.specialNotes||'').trim();if(notes)lines.push('특이사항',notes,'━━━━━━━━━━━━')
  const discovery=String(values.discovery||'').trim()
  if(discoveryChoices.includes(discovery))lines.push('처음 본 곳 : '+discovery)
  const source=String(values.source||'').trim()
  if(sourceChoices.includes(source))lines.push('유입 경로 : '+source)
  lines.push('','※ 예약 가능 여부는 상담에서 확정돼요')
  return lines.join('\n')
 }
 global.WistiaContact={render,submit,text,update,syncQuote,syncReview,snapshot,restore,validationIssues,syncSubmitState,validationEditor,mountCalendars,refreshCalendarRange,repaintCalendars,syncTimeChoices,dateField,timeField,calendar:{parseDate,today:calendarToday,displayDate,selectableDate,cells:calendarCells}}
})(window)
