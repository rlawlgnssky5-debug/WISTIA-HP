import test from 'node:test'
import assert from 'node:assert/strict'
import rules from '../js/booking-availability.js'

const date='2030-01-07'
for(const [key,minutes,starts] of [
  ['ar-120',120,['12:00','16:00']],
  ['ar-60',60,['13:00','16:00']],
  ['proposal',120,['12:00','16:00']],
  ['solo',120,['12:00','16:00']],
  ['duetfilm',180,['14:00']]
]){
  test(key+' offers only its scheduled times and respects occupied slots',()=>{
    assert.deepEqual(rules.timeWindows(key).map(t=>[t.value,t.minutes]),starts.map(start=>[start,minutes]))
    for(const time of ['12:00','13:00','14:00','16:00']){
      assert.equal(rules.slotBlocked(date,time,minutes,[],key),!starts.includes(time))
    }
    const blocks=[{start:date+'T'+starts[0]+':00+09:00',end:date+'T15:00:00+09:00'}]
    assert.equal(rules.teamsRemaining(date,key,blocks,0),starts.length-1)
  })
}
