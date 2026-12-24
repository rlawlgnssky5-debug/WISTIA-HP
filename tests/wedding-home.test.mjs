import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const file = path => new URL('..' + path, import.meta.url)
const read = path => readFileSync(file(path), 'utf8')
const home = read('/index.html')

test('guides and contact actions precede the service cards in reading and tab order', () => {
  const main = home.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1]
  const links = [...main.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map(match => match[1])
  assert.deepEqual(links, [
    '/events', '/info/faq', '/info/location',
    'https://pf.kakao.com/_GbExjX/chat', '/event/solo',
    '/solo', '/tone-package', '/entrance', '/proposal', '/duet'
  ])
  assert.match(home, /href="#service-list"/)
  assert.match(main, /<nav class="services" id="service-list"/)
})

test('the static service index pairs each detail with its approved photo and two lines of copy', () => {
  const cards = [...home.matchAll(/<a class="service" href="(.*?)">([\s\S]*?)<\/a>/g)]
  assert.deepEqual(cards.map(([,path]) => path), ['/solo','/tone-package','/entrance','/proposal','/duet'])
  const photos = ['wedding-home/song','process-studio/02-recording','wedding-home/entrance','wedding-home/proposal','wedding-home/duet-studio']
  cards.forEach(([,path,card], i) => {
    const src = '/assets/img/' + photos[i] + '.webp'
    assert.ok(existsSync(file(path + '.html')) && existsSync(file(src)))
    assert.ok(card.includes('src="' + src + '"'))
    assert.match(card, /<strong>[^<]+<\/strong>\s*<span>[^<]+<br>[^<]+<\/span>/)
    assert.match(card, /class="forward"/)
  })
  for (const size of [960,1774]) {
    const src = '/assets/img/wedding-home/stationery-' + size + '.webp'
    assert.ok(home.includes(src + ' ' + size + 'w') && existsSync(file(src)))
  }
  assert.doesNotMatch(home, /\/js\/(?:app|early-popup|exit-popup)[.-]/)
  assert.match(home, /href="https:\/\/pf\.kakao\.com\/_GbExjX\/chat"/)
  for (const path of ['/events','/info/faq','/info/location','/event/solo']) {
    assert.ok(home.includes('href="' + path + '"') && existsSync(file(path + '.html')))
  }
})

test('only supported campaign keys carry over to same-origin service links', () => {
  const origin = 'https://www.wistiastudio.com'
  const links = [{href:origin+'/solo'},{href:'https://pf.kakao.com/_GbExjX/chat'}]
  const document = {querySelectorAll: () => links, getElementById: () => ({})}
  const location = {origin,search:'?utm_campaign=may&fbclid=abc&product=duetfilm&phone=555'}
  runInNewContext(read('/js/wedding-home.js'), {window:{},document,location,URLSearchParams,URL})
  assert.equal(links[0].href, '/solo?utm_campaign=may&fbclid=abc')
  assert.equal(links[1].href, 'https://pf.kakao.com/_GbExjX/chat')
})
