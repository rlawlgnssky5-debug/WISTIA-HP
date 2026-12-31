const assert=require('node:assert/strict')
const test=require('node:test')
const prices=require('../js/package-pricing.js')
global.window={WistiaPackages:prices,document:{addEventListener(){}}}
require('../js/recording-config.js')
const recording=window.WistiaRecording

test('the advance-booking discount is retired everywhere',()=>{
 assert.equal(prices.advanceDiscount,undefined)
 assert.equal(prices.advanceDetail,undefined)
 assert.equal(prices.discountOffers.some(o=>o.key==='advance1'||/사전 ?예약/.test(o.label)),false)
 assert.doesNotMatch(recording.deals(false),/사전 ?예약|중복 적용 불가/)
 for(const [date,key] of [['2027-01-05','decRecording'],['2027-01-31','decRecording'],['2027-02-01',null],['2027-03-15',null]]){
  assert.equal(prices.dateDiscount(date,'2026-12-31')?.key||null,key)
 }
 assert.equal(prices.visitPerk('2027-02-01'),false)
})
for(const product of ['solo','entrance','proposal','duetfilm']){
 test(product+' applies first-visit, January visit and before/after discounts only',()=>{
  const jan=recording.quote({product,bookingDate:'2027-01-19',firstUse:'1',beforeAfter:'1'},'2026-12-31')
  assert.deepEqual(jan.discounts.map(d=>d.key),['first','decRecording','beforeAfter'])
  assert.equal(jan.discount,60000)
  assert.equal(jan.total,jan.list+jan.optionTotal-jan.discount)
  for(const bookingDate of ['','2027-02-01','2027-02-19']){
   const q=recording.quote({product,bookingDate,firstUse:'1',beforeAfter:'1'},'2026-12-31')
   assert.deepEqual(q.discounts.map(d=>d.key),['first','beforeAfter'])
   assert.equal(q.discount,40000)
   assert.equal(q.total,q.list+q.optionTotal-q.discount)
  }
 })
}
