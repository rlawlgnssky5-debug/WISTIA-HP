(function(global){
 'use strict'
 const booking=global.WistiaBooking, calendar=global.WistiaContact.calendar
 const pricing=global.WistiaPackages, recording=global.WistiaRecording
 const minutes=90
 const money=n=>n.toLocaleString('ko-KR')+'원'
 const display=calendar.displayDate
 const range=time=>time+' ~ '+(Number(time.slice(0,2))+1)+':30'
 const summary=v=>display(v.date)+' · '+range(v.time)
 const nextDay=date=>new Date(Date.parse(date+'T00:00:00Z')+86400000).toISOString().slice(0,10)
 const monthIndex=date=>Number(date.slice(0,4))*12+Number(date.slice(5,7))-1
 const iso=date=>date.toISOString().slice(0,10)
 const firstOfMonth=month=>iso(new Date(Date.UTC(Math.floor(month/12),month%12,1)))
 const lastOfMonth=month=>iso(new Date(Date.UTC(Math.floor(month/12),month%12+1,0)))
 const inWindow=(first,second)=>second>first&&second<=pricing.addMonths(first,1)
 const closed=(v,blocks)=>v.date<booking.today()||Date.parse(v.date+'T'+v.time+':00+09:00')<Date.now()||booking.slotBlocked(v.date,v.time,minutes,blocks,'ar-90')

 function mount(root,onSubmit){
  const wizard=global.WistiaWizard
  let duo=new URLSearchParams(location.search).get('people')==='1'
  const visits=[{},{}]
  let current=0,view='date',month=monthIndex(booking.today()),firstUse=true,beforeAfter=false
  let generation=0,blocks=[],pending=false,notice=''
  root.innerHTML='<section class="tone-inquiry"><div class="top"><h1>문의하기</h1>'+wizard.productSwitch('tone')+'</div>'+
   '<form id="contactInquiryForm" data-tone-step="1" data-step-total="3" data-product="tone">'+
   '<div class="info"><div class="row"><strong>부천시청역 1번 출구 · 도보 약 300m</strong><span>90분 × 2회</span></div><small>경기도 부천시 석천로170번길 19, 부광프라자 2층</small></div>'+
   '<div class="people" role="group" aria-label="녹음 인원"><button type="button" data-people="0">솔로<small>1인 · 1곡</small></button><button type="button" data-people="1">듀엣<small>2인 · 1곡</small></button></div>'+
   '<ol class="steps" aria-label="문의 단계"></ol><section class="tone-screen" aria-live="polite"></section></form></section>'
  const form=root.querySelector('form'), screen=form.querySelector('.tone-screen'),steps=form.querySelector('.steps')
  const quote=()=>recording.toneQuote(duo,visits[0].date,firstUse,beforeAfter)
  const people=()=>duo?'듀엣 · 2인':'솔로 · 1인'
  const ready=()=>visits.every(v=>v.time)&&inWindow(visits[0].date,visits[1].date)
  const bound=()=>current===1?nextDay(visits[0].date):booking.today()
  const last=()=>current===1?pricing.addMonths(visits[0].date,1):String(Number(booking.today().slice(0,4))+1)+'-12-30'
  const previous=()=>current===1?'<div class="prev-visit"><div><strong>1차 방문</strong>'+summary(visits[0])+'</div><button class="edit" data-edit="0">변경</button></div>':''
  function render(){
   form.dataset.toneStep=String(current+1);form.dataset.wfBeforeAfter=beforeAfter?'1':'0'
   form.querySelectorAll('[data-people]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.people==='1')===duo)))
   steps.innerHTML=['1차 방문','2차 방문','확인'].map((label,i)=>{
    const allowed=i===0||i===1&&visits[0].time||i===2&&ready()
    return '<li><button type="button" data-step="'+i+'" class="'+(current===i?'now':i<current?'done':'')+'" '+(current===i?'aria-current="step"':'')+(!allowed?' disabled':'')+'><b>'+(i<current?'✓':i+1)+'</b>'+label+'</button></li>'
   }).join('')
   const alert=notice?'<p role="alert" class="notice">'+notice+'</p>':''
   if(current===2){screen.innerHTML=alert+review();return}
   const heading='<h2>'+(current+1)+'차 방문 '+(view==='date'?'날짜':'시작 시간')+' 선택</h2>'
   const limit=current===1?'<p class="limit">한 달 안에 다시 방문해 주세요 · '+display(last())+'까지</p>':''
   const back='<button class="back" data-back data-wf-prev>이전</button>'
   const action=current?'두 일정 확인하기':'2차 방문 선택하기'
   const next='<button class="primary" data-next data-wf-next '+(!visits[current].time?'disabled':'')+'>'+action+'</button>'
   screen.innerHTML=previous()+heading+limit+alert+(view==='date'?dates():times())+
    (view==='date'&&!current?'':'<div class="bar">'+back+(view==='time'?next:'')+'</div>')
   if(view==='date')screen.querySelectorAll('[data-calendar-day]').forEach(b=>{
    if(b.dataset.calendarDay>last()){b.disabled=true;b.classList.remove('notion-closed');b.querySelector('small')?.remove();b.setAttribute('aria-label',display(b.dataset.calendarDay)+' · 선택 기간 이후')}
    if(!b.disabled)b.tabIndex=0
   })
  }
  function dates(){
   const year=Math.floor(month/12),min=bound()
   const cells=calendar.cells(year,month%12,'bookingDate',visits[current].date||'',min,blocks,'ar-90')
   return '<div class="box"><div class="month"><button aria-label="이전 달" data-month="-1" '+(month<=monthIndex(min)?'disabled':'')+'>‹</button><b>'+year+'년 '+(month%12+1)+'월</b><button aria-label="다음 달" data-month="1" '+(month>=monthIndex(last())?'disabled':'')+'>›</button></div>'+
    '<div class="week">'+[...'일월화수목금토'].map(day=>'<span>'+day+'</span>').join('')+'</div><div class="days">'+cells+'</div>'+
    '<p class="note">'+(current?'1차 방문 다음 날부터 선택할 수 있어요':'1차 방문에서 디렉팅을 받고 연습해 주세요')+'</p></div>'
  }
  function times(){
   const v=visits[current]
   const tiles=booking.startsFor(60).map(time=>{
    const blocked=closed({date:v.date,time},blocks)
    return '<button class="slot" data-time="'+time+'" data-wf-time="'+time+'" aria-pressed="'+(time===v.time)+'" '+(blocked?'disabled':'')+'><strong>'+time+'</strong>'+(blocked?'':'<small>~ '+range(time).split(' ~ ')[1]+'</small>')+'<em>'+(blocked?'마감':v.time===time?'선택됨':'예약 가능')+'</em></button>'
   }).join('')
   return '<div class="box"><div class="row date-line"><b>'+display(v.date)+'</b><button class="edit" data-date>날짜 다시 고르기</button></div><div class="stamp">시작 시간<span>1시간 30분 진행</span></div><div class="hours">'+tiles+'</div><p class="note">방문 전 준비 시간 1시간은 자동으로 확보해요</p></div>'
  }
  function review(){
   const q=quote()
   const discount=q.discounts.find(d=>d.key==='decRecording')
   return '<h2>두 번의 방문 일정을 확인해 주세요</h2><div class="box review">'+visits.map((v,i)=>'<div class="row"><div><b>'+(i+1)+'차 방문 · 1시간 30분</b><strong>'+display(v.date)+'</strong><p>'+range(v.time)+'</p></div><button class="edit" data-edit="'+i+'">변경</button></div>').join('')+
    '<div class="discounts"><label><input type="checkbox" name="firstUse" '+(firstUse?'checked':'')+'>첫 이용 할인 −2만원</label>'+
    '<p>1차 방문일 기준 · '+(discount?discount.label+' −2만원':'방문 할인 없음')+'</p>'+
    '<label><input type="checkbox" name="beforeAfter" '+(beforeAfter?'checked':'')+'>비포애프터 업로드 동의하고 2만원 할인</label><small>얼굴 모자이크 처리 꼼꼼하게 해드려요!</small></div>'+
    '<div class="price"><span>'+people()+' · 1곡<br>총 3시간 녹음</span><strong>'+money(q.total)+'</strong></div>'+
    '<p class="note">정가 '+money(q.full)+' · 총 '+money(q.discount)+' 할인</p></div>'+
    '<div class="bar"><button class="back" data-back data-wf-prev>이전</button><button class="primary" data-preview>카카오톡 문의 내용 보기</button></div>'+
    '<div class="preview-text" hidden id="message"></div><div class="bar" hidden data-copy-bar><button class="primary" data-copy>문의 내용 복사하기</button></div>'
  }
  function message(){
   const q=quote()
   return ['위스티아 | 셀프 축가 녹음 음치 패키지',people()+' · 1곡','','1차 방문  '+summary(visits[0]),'2차 방문  '+summary(visits[1]),'','총 녹음 시간  3시간','정가  '+money(q.full),...q.discounts.map(d=>d.label+'  −'+money(d.amount)),'패키지 금액  '+money(q.total),'','두 일정으로 상담 부탁드려요'].join('\n')
  }
  async function openVisit(index,mode='date',reason=''){
   const token=++generation
   current=index;view=mode;notice=reason
   const date=visits[index].date||visits[0].date||booking.today()
   month=Math.max(monthIndex(bound()),Math.min(monthIndex(last()),monthIndex(date)))
   await refresh(token)
  }
  async function refresh(token){
   render()
   screen.innerHTML=previous()+'<div class="box retry" role="status">예약 가능 시간을 확인하고 있어요</div>'
   window.scrollTo(0,0)
   try{
    const result=view==='date'?await booking.visitBlocks(firstOfMonth(month),lastOfMonth(month)):await booking.visitBlocks(visits[current].date)
    if(token!==generation||!form.isConnected)return
    blocks=result
    const v=visits[current]
    if(view==='time'&&v.time&&closed(v,blocks)){v.time='';notice='선택한 시간이 마감되었어요 다른 시간을 골라 주세요'}
    render()
   }catch{
    if(token===generation&&form.isConnected)screen.innerHTML=previous()+'<div class="box retry">일정을 확인할 수 없어요<br><button class="edit" data-retry>다시 확인하기</button></div>'
   }
  }
  async function checkBoth(copy=false){
   if(pending||!ready())return
   pending=true
   const token=++generation
   const before=message()
   const button=screen.querySelector(copy?'[data-copy]':'[data-preview]')||screen.querySelector('[data-next]')
   button.disabled=true
   button.textContent='두 일정 확인 중'
   try{
    const results=await Promise.all(visits.map(v=>booking.visitBlocks(v.date)))
    if(token!==generation||!form.isConnected)return
    const invalid=visits.findIndex((v,i)=>closed(v,results[i]))
    if(invalid>=0){
     visits[invalid].time=''
     return openVisit(invalid,'time',(invalid+1)+'차 방문 시간이 마감되었어요 다시 선택해 주세요')
    }
    current=2;view='review';notice=''
    render()
    if(copy&&before===message())await onSubmit(before)
    else if(copy)screen.querySelector('.review').insertAdjacentHTML('beforebegin','<p class="notice">금액이 변경되었어요 다시 확인해 주세요</p>')
    else window.scrollTo(0,0)
   }catch{
    if(token===generation&&form.isConnected){notice='두 일정을 확인할 수 없어요 다시 시도해 주세요';render()}
   }finally{pending=false}
  }
  root.querySelector('.top select').addEventListener('change',e=>wizard.switchProduct(form,e.target.value))
  form.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation()})
  form.addEventListener('change',e=>{
   if(e.target.name==='firstUse')firstUse=e.target.checked
   if(e.target.name==='beforeAfter')beforeAfter=e.target.checked
   render()
  })
  form.addEventListener('click',e=>{
   const button=e.target.closest('button')
   if(!button)return
   e.preventDefault()
   if(button.disabled||pending)return
   const d=button.dataset
   if(d.people!==undefined){
    duo=d.people==='1'
    const url=new URL(location.href)
    url.searchParams.set('people',d.people)
    history.replaceState(history.state,'',url)
    if(screen.querySelector('.box'))render()
    return
   }
   if(d.step!==undefined){
    const i=Number(d.step)
    if(i===2)return checkBoth()
    return openVisit(i,visits[i].time?'time':'date')
   }
   if(d.edit!==undefined)return openVisit(Number(d.edit))
   if(d.month){month+=Number(d.month);notice='';return refresh(++generation)}
   if(d.calendarDay){
    if(visits[current].date!==d.calendarDay)visits[current]={date:d.calendarDay}
    if(current===0&&visits[1].date&&!inWindow(d.calendarDay,visits[1].date))visits[1]={}
    return openVisit(current,'time')
   }
   if(d.date!==undefined)return openVisit(current)
   if(d.retry!==undefined)return refresh(++generation)
   if(d.time){
    if(closed({date:visits[current].date,time:d.time},blocks))return render()
    visits[current].time=d.time;notice='';return render()
   }
   if(d.next!==undefined)return ready()?checkBoth():openVisit(1)
   if(d.back!==undefined){
    if(current===2)return openVisit(1,'time')
    if(view==='time')return openVisit(current)
    return openVisit(0,'time')
   }
   if(d.preview!==undefined){
    const msg=screen.querySelector('#message')
    msg.textContent=message();msg.hidden=false
    screen.querySelector('[data-copy-bar]').hidden=false
    msg.scrollIntoView({block:'nearest'})
   }
   if(d.copy!==undefined)return checkBoth(true)
  })
  const carry=wizard.takeBaCarry?.()
  if(carry!==undefined)beforeAfter=carry
  openVisit(0)
  // 2027-01-02 지훈: 문의양식 진입 직후 한 번만 비포애프터 제작 동의를 묻는다 — 네!면 확인 단계 체크와 금액에 바로 반영
  if(carry===undefined)wizard.baConsent?.({onAnswer:agree=>{if(!form.isConnected)return;beforeAfter=!!agree;form.dataset.wfBeforeAfter=beforeAfter?'1':'0'}})
 }
 global.WistiaToneInquiry={mount}
})(window)
