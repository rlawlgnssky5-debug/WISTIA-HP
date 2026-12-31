import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const source=readFileSync(new URL('../js/app.js',import.meta.url),'utf8')
// 2026-12-31 FAQ 디자인 개편: 위쪽 핵심 질문 6개(항상 펼침) + 주제별 5묶음(토글)
const data=runInNewContext(source.slice(source.indexOf('const INFO_FAQ_TOP='),source.indexOf('const SERVICE_ORDER'))+';({top:INFO_FAQ_TOP,groups:INFO_FAQ_GROUPS,cats:INFO_FAQ_CATS})')
const top=Array.from(data.top),groups=Array.from(data.groups),cats=Array.from(data.cats)
assert.equal(top.length,6)
assert.deepEqual(top.map(([question])=>question),[
 '아직 곡을 정하지 못했는데 상담받아도 될까요?',
 '결혼식 며칠 전에 녹음하는 게 좋을까요?',
 '원곡의 키가 너무 높거나 낮아도 괜찮을까요?',
 '녹음이 처음이고 노래에 자신이 없어도 괜찮을까요?',
 '녹음 전에 무엇을 준비하면 좋을까요?',
 '녹음 시간은 상품마다 다른가요?'
])
assert.deepEqual(Array.from(groups,group=>group.title),['녹음 · 입장곡','AR · 본식','영상 · 촬영','환불 · 수정','예약 · 방문'])
assert.deepEqual(Array.from(groups,group=>group.items.length),[4,4,4,2,4])
for(const group of groups){
 assert.ok(group.description)
 for(const [question,answer] of group.items){assert.ok(question.endsWith('?'));assert.ok(answer.length>30)}
}
const questions=[...top,...groups.flatMap(group=>group.items)].map(([question])=>question)
assert.equal(questions.length,24)
assert.equal(new Set(questions).size,questions.length)
for(const [question,answer] of [...top,...groups.flatMap(group=>group.items)])assert.match(answer,/<strong>.+<\/strong>/,question)
const recording=Array.from(groups[0].items,([question])=>question)
assert.deepEqual(recording,['녹음은 현장에서 어떻게 진행되나요?','완성된 음원은 언제 받을 수 있나요?','입장곡은 1절만 녹음하나요?','신부 말고 부모님·신랑 입장곡도 되나요?'])
const ar=Array.from(groups[1].items,([question])=>question)
assert.ok(ar.includes('AR 축가는 본식에서 어떻게 진행하나요?'))
assert.ok(ar.includes('AR에 들어가는 제 목소리 비율은 어떻게 정하나요?'))
const video=Array.from(groups[2].items,([question])=>question)
assert.ok(video.some(q=>q.includes('프로포즈 필름')))
assert.ok(video.some(q=>q.includes('촬영은 어떻게')))
const refund=groups[3].items
assert.equal(refund.length,2)
assert.match(refund[0][0],/환불 및 일정 변경/)
for(const line of [
 '녹음일 14일 전까지 : <strong>전액 환불 가능</strong>',
 '녹음일 7~13일 전 : <strong>50% 환불 가능</strong>',
 '녹음일 6일 전~당일 : <strong>환불 불가</strong>',
 '일정 변경 : 녹음일 7일 전까지 <strong>1회 무료 변경 가능</strong>',
 '일정 변경 후 취소 시 환불이 어려운 점 양해 부탁드립니다.'
])assert.ok(refund[0][1].includes(line),line)
assert.match(refund[1][0],/완성본을 듣고 수정/)
assert.match(refund[1][1],/무제한으로 수정/)
assert.deepEqual(Array.from(groups[4].items,([question])=>question),['예약은 어떻게 하면 되나요?','운영시간은 어떻게 되나요?','스튜디오는 어디에 있나요?','차를 가져가도 괜찮을까요?'])
const recommendation=top.find(([question])=>question.includes('결혼식 며칠 전에'))[1]
assert.match(recommendation,/결혼식 한 달 전까지/)
assert.match(recommendation,/녹음일 기준 7일 이내/)
const html=readFileSync(new URL('../info/faq.html',import.meta.url),'utf8')
const graph=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1])['@graph']||[]).flat()
const faq=graph.find(item=>item['@type']==='FAQPage')
assert.deepEqual([...faq.mainEntity.map(q=>q.name)].sort(),[...questions].sort())
assert.ok(faq.mainEntity.find(q=>q.name===refund[0][0]).acceptedAnswer.text.includes('50% 환불 가능'))
const menu=source.slice(source.indexOf('function navigationMenu()'),source.indexOf('function navigationMenu()')+1600)
assert.doesNotMatch(menu,/위스티아는 어떤 곳인가요|\/info\/about/)
assert.match(source,/class="fd-topics"/)
assert.match(source,/class="fd-highlights"/)
assert.match(source,/class="fd-topic"/)
assert.match(source,/<header class="fd-hero"><p class="fd-label">FAQ<\/p>/)
// 2027-01-01 카테고리 바 복원: 이전 탭 4개 라벨과 새 주제 묶음 연결
assert.deepEqual(cats.map(cat=>cat.label),['녹음 관련','영상 관련','환불 및 수정 관련','예약 및 방문'])
assert.deepEqual(cats.map(cat=>Array.from(cat.topics).map(i=>groups[i].title)),[
 ['녹음 · 입장곡','AR · 본식'],['영상 · 촬영'],['환불 · 수정'],['예약 · 방문']
])
assert.deepEqual(Array.from(new Set(cats.flatMap(cat=>Array.from(cat.topics)))).sort(),[0,1,2,3,4])
assert.match(source,/class="fd-cats"/)
assert.match(source,/data-fd-cat=/)
assert.match(source,/aria-pressed/)
assert.match(readFileSync(new URL('../css/faq-directory.css',import.meta.url),'utf8'),/\.faq-directory \.fd-cats button\[aria-pressed="true"\]/)
const home=source.slice(source.indexOf('const FAQ_ALL_ITEMS='),source.indexOf('const PROCESS ='))
const general=runInNewContext(source.slice(source.indexOf('const INFO_FAQ_TOP='),source.indexOf('const SERVICE_ORDER'))+'\n'+home+';GENERAL_FAQ')
assert.equal(general.length,4)
assert.deepEqual(Array.from(general,item=>item[0]),[ '녹음이 처음이고 노래에 자신이 없어도 괜찮을까요?','AR 축가는 본식에서 어떻게 진행하나요?','아직 곡을 정하지 못했는데 상담받아도 될까요?','결혼식 며칠 전에 녹음하는 게 좋을까요?' ])
console.log('FAQ category bar, highlights, five topic toggles, 24 distinct questions, refund policy, and matching structured data passed')
