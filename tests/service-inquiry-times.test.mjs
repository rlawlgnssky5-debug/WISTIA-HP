import test from 'node:test'
import assert from 'node:assert/strict'
import rules from '../js/booking-availability.js'
import { interval } from '../lib/notion-availability.mjs'

const date = '2030-01-07'
const twoHours = ['12:00', '13:00', '14:00', '15:00', '16:00']
const oneHour = ['13:00', '14:00', '15:00', '16:00', '17:00']
const threeHours = ['14:00', '15:00']
const occupied = [interval({start: date+'T13:00:00+09:00', end: date+'T15:00:00+09:00'})]

for (const [key, minutes, starts] of [
  ['ar-120', 120, twoHours],
  ['ar-60', 60, oneHour],
  ['proposal', 120, twoHours],
  ['solo', 120, twoHours],
  ['duetfilm', 180, threeHours]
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
  assert.equal(rules.teamsRemaining(date,'duetfilm',[],0),1)
  const duet = [interval({start:date+'T14:00:00+09:00',end:date+'T17:00:00+09:00'})]
  assert.equal(rules.teamsRemaining(date,'duetfilm',duet,0),0)
})

test('initial time controls support selected hours before availability mounts', async () => {
  const {readFileSync} = await import('node:fs')
  const {runInNewContext} = await import('node:vm')
  const window = {WistiaBooking:rules}
  runInNewContext(readFileSync(new URL('../js/contact-form.js',import.meta.url),'utf8'),{window})
  for (const [key,starts] of [['ar-120',twoHours],['ar-60',oneHour],['duetfilm',threeHours]]) {
    const control = window.WistiaContact.timeField(key)
    assert.deepEqual([...control.matchAll(/<option value="(\d\d:\d\d)">/g)].map(m=>m[1]),starts)
  }
})
