import test from 'node:test'
import assert from 'node:assert/strict'
import rules from '../js/booking-availability.js'
import { interval } from '../lib/notion-availability.mjs'

const date = '2030-01-07'
const twoHours = ['12:00', '13:00', '14:00', '15:00', '16:00']
const oneHour = ['12:00', '13:00', '14:00', '15:00', '16:00', '17:00']
const fourHours = ['12:00', '13:00', '14:00']
const occupied = [interval({start: date+'T13:00:00+09:00', end: date+'T15:00:00+09:00'})]

for (const [key, minutes, starts] of [
  ['ar-120', 120, twoHours],
  ['ar-60', 60, oneHour],
  ['proposal', 120, twoHours],
  ['solo', 120, twoHours],
  ['duetfilm', 240, fourHours]
]) {
  test(key+' offers hourly starts within the 18:00 closing time', () => {
    assert.deepEqual(rules.timeWindows(key).map(t=>[t.value,t.minutes]), starts.map(start=>[start,minutes]))
    for (const time of ['11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00']) {
      assert.equal(rules.slotBlocked(date,time,minutes,[],key), !starts.includes(time))
    }
  })
}

test('preparation is blocked on both visits, with no server buffer added after the stored end', () => {
  assert.deepEqual(occupied, [{start:'2030-01-07T03:00:00.000Z',end:'2030-01-07T06:00:00.000Z'}])
  assert.deepEqual(twoHours.filter(time=>rules.slotBlocked(date,time,120,occupied,'ar-120')), ['12:00','13:00','14:00','15:00'])
  assert.equal(rules.slotBlocked(date,'16:00',120,occupied,'ar-120'),false)
  const later = [interval({start:date+'T16:00:00+09:00',end:date+'T18:00:00+09:00'})]
  assert.equal(rules.slotBlocked(date,'13:00',120,later,'ar-120'),false,'a visit can end at the next preparation boundary')
  assert.equal(rules.slotBlocked(date,'14:00',120,later,'ar-120'),true,'a visit cannot overlap the next preparation hour')
  assert.equal(rules.teamsRemaining(date,'duetfilm',[],0),3)
  for (const start of fourHours) {
    const end = (Number(start.slice(0,2))+4)+':00'
    const duet = [interval({start:date+'T'+start+':00+09:00',end:date+'T'+end+':00+09:00'})]
    assert.equal(rules.teamsRemaining(date,'duetfilm',duet,0),0)
    assert.equal(rules.dayClosed(date,'duetfilm',duet,0),true)
  }
  assert.deepEqual(fourHours.filter(time=>!rules.slotBlocked(date,time,240,later,'duetfilm')),[])
  const evening = [interval({start:date+'T17:00:00+09:00',end:date+'T23:00:00+09:00'})]
  assert.deepEqual(fourHours.filter(time=>!rules.slotBlocked(date,time,240,evening,'duetfilm')),['12:00'])
  assert.equal(rules.slotBlocked(date,'12:00',240,[interval({start:date+'T10:00:00+09:00',end:date+'T12:00:00+09:00'})],'duetfilm'),true)
})

test('duet film includes travel in the visit and keeps preparation separate', async () => {
  const {readFileSync} = await import('node:fs')
  const {runInNewContext} = await import('node:vm')
  const window = {WistiaBooking:rules,document:{addEventListener(){}}}
  for (const file of ['package-pricing','recording-config']) {
    runInNewContext(readFileSync(new URL('../js/'+file+'.js',import.meta.url),'utf8'),{window})
  }
  const quote=window.WistiaRecording.quote({product:'duetfilm',bookingDate:date},'2026-12-20')
  assert.equal(quote.bookingMinutes,rules.duration('duetfilm'))
  assert.equal(quote.recordingMinutes,120)
  assert.equal(quote.filmingMinutes,60)
  assert.ok(quote.included.some(([,label])=>label==='차량 이동 1시간'))
})

test('the two-visit package applies one date discount based on the first visit', async () => {
  const {readFileSync} = await import('node:fs')
  const {runInNewContext} = await import('node:vm')
  const window = {WistiaBooking:rules,document:{addEventListener(){}}}
  for (const file of ['package-pricing','recording-config']) {
    runInNewContext(readFileSync(new URL('../js/'+file+'.js',import.meta.url),'utf8'),{window})
  }
  const {toneQuote}=window.WistiaRecording
  for(const [duo,full] of [[false,300000],[true,340000]]){
    assert.equal(toneQuote(duo,'2026-12-29',false,false,'2026-12-27').total,full)
    assert.equal(toneQuote(duo,'2027-01-09',true,true,'2026-12-27').total,full-60000)
    const advance=toneQuote(duo,'2027-01-27',true,true,'2026-12-27')
    assert.equal(advance.total,full-60000)
    assert.equal(advance.discounts.filter(d=>d.key==='advance1'||d.key==='decRecording').length,1)
  }
})

test('initial time controls support selected hours before availability mounts', async () => {
  const {readFileSync} = await import('node:fs')
  const {runInNewContext} = await import('node:vm')
  const window = {WistiaBooking:rules}
  runInNewContext(readFileSync(new URL('../js/contact-form.js',import.meta.url),'utf8'),{window})
  const dates=window.WistiaContact.calendar.cells(2030,0,'bookingDate','','2030-01-01',occupied,'duetfilm')
  assert.match(dates,/data-calendar-day="2030-01-07"[^>]*disabled[^>]*><span>7<\/span><small>마감<\/small>/)
  assert.doesNotMatch(dates,/data-calendar-day="2030-01-08"[^>]*><span>8<\/span><small>마감<\/small>/)
  for (const [key,starts] of [['ar-120',twoHours],['ar-60',oneHour],['duetfilm',fourHours]]) {
    const control = window.WistiaContact.timeField(key)
    assert.deepEqual([...control.matchAll(/<option value="(\d\d:\d\d)">/g)].map(m=>m[1]),starts)
  }
})
