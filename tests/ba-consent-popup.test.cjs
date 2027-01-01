const assert=require('node:assert/strict')
const test=require('node:test')
const fs=require('node:fs')
const path=require('node:path')
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8')
const prices=require('../js/package-pricing.js')
global.window={WistiaPackages:prices,document:{addEventListener(){}}}
require('../js/recording-config.js')
const recording=window.WistiaRecording
const V='20270102-ba-popup'

test('before/after upload consent still discounts 20,000 for every inquiry product',()=>{
 for(const product of ['solo','entrance','proposal','duetfilm']){
  const q=recording.quote({product,firstUse:'0',beforeAfter:'1'},'2027-01-02')
  const d=q.discounts.find(x=>x.key==='beforeAfter')
  assert.equal(d?.amount,20000,product)
  assert.equal(d?.label,'비포애프터 업로드 할인')
  const without=recording.quote({product,firstUse:'0'},'2027-01-02')
  assert.equal(q.total,without.total-20000,product)
 }
 const toneYes=recording.toneQuote(false,'2027-01-10',false,true,'2027-01-02')
 const toneNo=recording.toneQuote(false,'2027-01-10',false,false,'2027-01-02')
 assert.equal(toneYes.discounts.find(x=>x.label==='비포애프터 업로드 할인')?.amount,20000)
 assert.equal(toneYes.total,toneNo.total-20000)
})

test('inquiry wizard asks the before/after consent in a popup on entry and keeps the last-step checkbox in sync',()=>{
 const wizard=read('js/booking-wizard.js')
 const tone=read('js/tone-inquiry.js')
 const css=read('css/ba-consent-popup.css')
 // 질문·실제 할인 금액·두 버튼
 assert.match(wizard,/function baConsent/)
 assert.match(wizard,/>비포애프터 제작 동의해주시나요\?</)
 assert.match(wizard,/>동의해 주시면 바로 <strong>'\+money\(baDiscount\(\)\)\+'<\/strong> 할인돼요!</)
 assert.match(wizard,/const baDiscount=\(\)=>\{try\{return recording\.quote\(\{beforeAfter:'1'\}\)\.discounts\.find\(d=>d\.key==='beforeAfter'\)\?\.amount\|\|20000\}/)
 assert.match(wizard,/data-wf-ba="no">아니요</)
 assert.match(wizard,/data-wf-ba="yes">네!</)
 // 마지막 단계 체크는 그대로 두고 같은 input을 켜고 끈다
 assert.match(wizard,/name="beforeAfter" value="1"/)
 assert.match(wizard,/baInput\.checked=!!agree/)
 assert.match(wizard,/baInput\.dispatchEvent\(new Event\('change'/)
 // X·배경·Esc 모두 아니요와 동일
 assert.match(wizard,/data-wf-ba="no" aria-label="닫기"/)
 assert.match(wizard,/event\.target===dialog\)finish\(false\)/)
 assert.match(wizard,/addEventListener\('cancel',event=>\{event\.preventDefault\(\);finish\(false\)\}\)/)
 // 진입 직후 한 번만, 이미 동의(체크·임시저장)·상품 전환 때는 다시 묻지 않는다
 assert.match(wizard,/const baInput=form\.querySelector\('input\[name="beforeAfter"\]'\),baFromSwitch=baCarry!==undefined/)
 assert.match(wizard,/if\(baInput&&!baFromSwitch&&!baInput\.checked\)baConsent/)
 assert.match(wizard,/baCarry=form\.dataset\.toneStep!==undefined\?form\.dataset\.wfBeforeAfter==='1':!!form\.querySelector\('input\[name="beforeAfter"\]'\)\?\.checked/)
 // 음치 패키지 문의도 같은 팝업을 쓰고 확인 단계 체크와 상태를 공유한다
 assert.match(tone,/const carry=wizard\.takeBaCarry\?\.\(\)/)
 assert.match(tone,/wizard\.baConsent\?\./)
 assert.match(tone,/beforeAfter=!!agree/)
 assert.match(tone,/form\.dataset\.wfBeforeAfter=beforeAfter\?'1':'0'/)
 // 위스티아 로즈 강조
 assert.match(css,/dialog\.wf-ba-dialog/)
 assert.match(css,/\.wf-ba-actions button\.wf-ba-yes\{[^}]*#b14a66/)
 assert.match(css,/\.wf-ba-actions button\.wf-ba-no\{[^}]*#fff/)
})

test('every live inquiry entry serves the popup stylesheet and refreshed wizard scripts',()=>{
 const files=['contact.html','duet.html','entrance.html','events.html','proposal.html','solo.html','tone-package.html','event/duo.html','event/solo.html','info/faq.html','info/location.html']
 for(const file of files){
  const html=read(file)
  assert.ok(html.includes(`/css/ba-consent-popup.css?v=${V}`),file)
  assert.ok(html.includes(`js/booking-wizard.js?v=${V}`),file)
  assert.ok(html.includes(`/js/tone-inquiry.js?v=${V}`),file)
 }
})
