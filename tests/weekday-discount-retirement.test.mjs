import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import test from 'node:test'

const fixed=new Date('2026-12-20T03:00:00Z')
class DecemberDate extends Date {
  constructor(...args){super(...(args.length?args:[fixed.getTime()]))}
  static now(){return fixed.getTime()}
}
const document={addEventListener(){}}
const window={document,WistiaBooking:{operatingDays:[0,3,4,5,6],dayClosed:()=>false}}
const context={window,document,Date:DecemberDate,Intl,URLSearchParams}
for(const file of ['package-pricing','recording-config','contact-form']){
  runInNewContext(readFileSync(new URL('../js/'+file+'.js',import.meta.url),'utf8'),context)
}
const {WistiaPackages:p,WistiaRecording:r,WistiaContact:c}=window

test('weekday and weekend quotes match the approved maximum price in every product',()=>{
  for(const [v,price,deal] of [
    [{people:'0'},180000,r.dealData()],
    [{people:'1'},220000,r.dealData(false,true)],
    [{product:'entrance'},100000,r.dealData(false,false,false,true)],
    [{product:'duetfilm'},340000,r.dealData(false,false,true)],
    [{product:'proposal'},240000,r.dealData(true)]
  ]){
    assert.equal(deal.price,price)
    assert.equal(deal.best,60000)
    assert.ok(!deal.offers.some(o=>['weekday','yearEnd'].includes(o.key)))
    for(const bookingDate of ['2026-12-23','2026-12-26','2027-01-06','2027-01-09']){
      const quote=r.quote({...v,firstUse:'1',beforeAfter:'1',bookingDate},'2026-12-20')
      assert.equal(quote.total,price)
      if(v.product==='duetfilm'){
        assert.equal(quote.bookingMinutes,240)
        assert.equal(quote.recordingMinutes,120)
        assert.equal(quote.filmingMinutes,60)
        assert.ok(quote.included.some(([,label])=>label==='차량 이동 1시간'))
      }
      assert.ok(!quote.discounts.some(o=>['weekday','yearEnd'].includes(o.key)))
      assert.equal(p.weekdayDiscount(bookingDate),null)
    }
  }
})

test('calendar keeps its selectable dates and contains no retired discount decoration',()=>{
  const markup=c.calendar.cells(2027,0,'bookingDate','','2026-12-20',[],'solo')
  assert.doesNotMatch(markup,/has-off|data-discount|평일 할인|만원 할인/)
  assert.match(markup,/data-calendar-day="2027-01-06" tabindex="-1" aria-label=/)
  assert.match(markup,/data-calendar-day="2027-01-09" tabindex="-1" aria-label=/)
  assert.match(markup,/data-calendar-day="2027-01-04" tabindex="-1" disabled/)
  assert.ok(!p.discountOffers.some(o=>['weekday','yearEnd'].includes(o.key)))
  const gifts=r.deals(false)
  assert.match(gifts,/위스티아의 세 가지 선물/)
  assert.equal((gifts.match(/gift-offer/g)||[]).length,3)
  assert.match(gifts,/얼굴 모자이크 처리 꼼꼼하게 해드려요!/)
  assert.match(gifts,/최대 6만원 할인/)
})
