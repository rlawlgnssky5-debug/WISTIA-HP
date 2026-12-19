const assert=require('node:assert/strict')
const test=require('node:test')
const prices=require('../js/package-pricing.js')
global.window={WistiaPackages:prices,document:{addEventListener(){}}}
require('../js/recording-config.js')
const recording=window.WistiaRecording

test('One calendar month in advance, including month ends',()=>{
 for(const [today,cutoff] of [['2026-12-20','2027-01-20'],['2026-12-21','2027-01-21'],['2027-01-31','2027-02-28'],['2028-01-31','2028-02-29'],['2027-05-31','2027-06-30']]){
  const before=new Date(Date.parse(cutoff)-86400000).toISOString().slice(0,10)
  assert.equal(prices.advanceDiscount(before,today),null)
  assert.equal(prices.advanceDiscount(cutoff,today).amount,20000)
  const [,m,d]=cutoff.split('-').map(Number)
  assert.equal(prices.advanceDetail(today),m+'월 '+d+'일 이후 방문 시')
 }
 assert.equal(prices.visitPerk('2027-02-01'),false)
})
for(const product of ['solo','entrance','proposal','duetfilm']){
 test(product+' applies at most one date benefit',()=>{
  for(const [bookingDate,key] of [['',null],['2026-12-28',null],['2027-01-19','decRecording'],['2027-01-20','advance1'],['2027-02-01','advance1']]){
   const q=recording.quote({product,bookingDate,firstUse:'1',beforeAfter:'1'},'2026-12-20')
   assert.deepEqual(q.discounts.map(d=>d.key),['first',...(key?[key]:[]),'beforeAfter'])
   assert.equal(q.discount,key?60000:40000)
   assert.equal(q.total,q.list+q.optionTotal-q.discount)
  }
  assert.equal(recording.quote({product,bookingDate:'2027-02-19'},'2027-01-20').discount,20000)
 })
}
