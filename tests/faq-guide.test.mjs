import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const source=readFileSync(new URL('../js/app.js',import.meta.url),'utf8')
const groups=runInNewContext(source.slice(source.indexOf('const INFO_FAQ_GROUPS='),source.indexOf('const SERVICE_ORDER'))+';INFO_FAQ_GROUPS')
assert.deepEqual(Array.from(groups,group=>group.title),['녹음 관련','영상 관련','환불 및 수정 관련','예약 및 방문'])
const questions=Array.from(groups.flatMap(group=>group.items.map(([question])=>question)))
assert.equal(questions.length,24)
assert.equal(new Set(questions).size,questions.length)
for(const group of groups){
 assert.ok(group.description)
 for(const [question,answer] of group.items){assert.ok(question.endsWith('?'));assert.ok(answer.length>30)}
}
const recording=groups[0].items.map(([question])=>question)
assert.ok(recording.some(q=>q.includes('입장곡은 1절만')))
assert.ok(!recording.some(q=>q.includes('예약은 어떻게')))
assert.deepEqual(Array.from(groups[3].items,([question])=>question),['예약은 어떻게 하면 되나요?','운영시간은 어떻게 되나요?','스튜디오는 어디에 있나요?','차를 가져가도 괜찮을까요?'])
assert.deepEqual(Object.values(groups[0].subheadings),['녹음 준비 및 진행','AR 및 본식 준비','셀프 입장곡'])
const recommendation=groups[0].items.find(([question])=>question.includes('결혼식 며칠 전에'))[1]
assert.match(recommendation,/결혼식 한 달 전까지/)
assert.match(recommendation,/녹음일 기준 7일 이내/)
assert.ok(recording.some(q=>q.includes('AR 축가는 본식에서')))
const video=groups[1].items.map(([question])=>question)
assert.ok(video.some(q=>q.includes('프로포즈 필름')))
assert.ok(video.some(q=>q.includes('촬영은 어떻게')))
const refund=groups[2].items
assert.equal(refund.length,2)
assert.match(refund[0][0],/환불 및 일정 변경/)
for(const line of [
 '녹음일 14일 전까지 : 전액 환불 가능',
 '녹음일 7~13일 전 : 50% 환불 가능',
 '녹음일 6일 전~당일 : 환불 불가',
 '일정 변경 : 녹음일 7일 전까지 1회 무료 변경 가능',
 '일정 변경 후 취소 시 환불이 어려운 점 양해 부탁드립니다.'
])assert.ok(refund[0][1].includes(line),line)
assert.match(refund[1][0],/완성본을 듣고 수정/)
assert.match(refund[1][1],/무제한으로 수정/)
const html=readFileSync(new URL('../info/faq.html',import.meta.url),'utf8')
const graph=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1])['@graph']||[]).flat()
const faq=graph.find(item=>item['@type']==='FAQPage')
assert.deepEqual(faq.mainEntity.map(q=>q.name),questions)
assert.ok(faq.mainEntity.find(q=>q.name===refund[0][0]).acceptedAnswer.text.includes('50% 환불 가능'))
const menu=source.slice(source.indexOf('function navigationMenu()'),source.indexOf('function navigationMenu()')+1600)
assert.doesNotMatch(menu,/위스티아는 어떤 곳인가요|\/info\/about/)
assert.match(source,/class="fd-topics"/)
console.log('Four FAQ topics, 24 distinct questions, refund policy, and matching structured data passed')
