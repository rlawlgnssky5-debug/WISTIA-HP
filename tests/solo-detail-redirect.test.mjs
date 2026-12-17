import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {runInNewContext} from 'node:vm'
import middleware from '../middleware.js'
import {LIVE_PATHS,LIVE_FILES,isGonePath,isUnknownPath,soloDetailRedirect} from '../js/gone-paths.mjs'

const root = resolve(import.meta.dirname, '..')
const read = path => readFileSync(resolve(root, path), 'utf8')

test('legacy product and finder links keep the query on their new routes', async () => {
  const origin = 'https://www.wistiastudio.com'
  const redirects = JSON.parse(read('vercel.json')).redirects
  for (const [old, destination] of [
    ['/detail/solo', '/solo'], ['/detail/duo', '/solo'],
    ['/detail/proposal', '/proposal'], ['/find/service', '/']
  ]) {
    for (const suffix of ['', '/', '.html']) {
      const source = old + suffix
      const rule = redirects.find(item => item.source === source)
      assert.equal(rule?.destination, destination, source)
      assert.equal(rule.permanent, true, source)
      for (const query of ['', '?package=B&utm_source=ad&utm_term=%EC%B6%95%EA%B0%80']) {
        const response = await middleware({url: origin + source + query})
        assert.equal(response.status, 301, source)
        assert.equal(response.headers.get('location'), origin + destination + query, source)
        assert.equal(soloDetailRedirect(source + query), destination, source)
      }
    }
  }
})

test('homepage, details and inquiry paths are separately served', async () => {
  for (const path of ['/', '/solo', '/entrance', '/proposal', '/duet', '/event/solo', '/event/duo']) {
    assert.ok(LIVE_PATHS.has(path), path)
    assert.ok(LIVE_FILES.has(path === '/' ? '/index.html' : path + '.html'), path)
  }
  for (const path of [...LIVE_PATHS, ...LIVE_FILES]) {
    assert.equal(await middleware({url: 'https://www.wistiastudio.com' + path}), undefined, path)
    assert.equal(isUnknownPath(path), false, path)
    assert.equal(isGonePath(path), false, path)
    assert.equal(soloDetailRedirect(path), '', path)
  }
  const unknown = await middleware({url: 'https://www.wistiastudio.com/nonexist-xyz'})
  assert.equal(unknown.status, 404)
  assert.match(await unknown.text(), /홈으로 돌아가기/)
  assert.equal((await middleware({url: 'https://www.wistiastudio.com/privacy'})).status, 410)
  assert.equal(soloDetailRedirect('/event/solo'), '')
})

test('legacy hash links retain ad tags without navigating to external sites', () => {
  const script = read('js/home-legacy.js')
  const origin = 'https://www.wistiastudio.com'
  for (const [hash, target] of [
    ['#/detail/solo', '/solo?utm_source=ad'],
    ['#/detail/duo.html?package=B', '/solo?package=B&utm_source=ad'],
    ['#/event/solo?product=entrance', '/event/solo?product=entrance&utm_source=ad'],
    ['#/detail/proposal/', '/proposal?utm_source=ad'],
    ['#/find/service', '/?utm_source=ad'],
    ['#//example.org', null],
    ['#/unknown', null],
    ['#packageSelection', null],
  ]) {
    let result = null
    const location = { origin, hash, search: '?utm_source=ad', replace(url) { result = url } }
    const history = { replaceState(_state, _title, url) { result = url } }
    runInNewContext(script, {location, history, URL, URLSearchParams})
    assert.equal(result, target && origin + target, hash)
  }
})

test('served pages and the app no longer link to /detail/solo', () => {
  assert.equal(existsSync(resolve(root, 'detail/solo.html')), false)
  const htmlFiles = []
  const walk = dir => {
    for (const entry of readdirSync(dir, {withFileTypes: true})) {
      if (entry.name.startsWith('.') || ['dist', 'tmp', 'output', 'node_modules', 'Claude outputs', 'tests'].includes(entry.name)) continue
      const path = resolve(dir, entry.name)
      if (entry.isDirectory()) walk(path)
      else if (entry.name.endsWith('.html')) htmlFiles.push(path)
    }
  }
  walk(root)
  for (const file of htmlFiles) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /href=["'][^"']*\/detail\/solo(?![-\w])/, file)
  }
  const app = read('js/app.js')
  assert.doesNotMatch(app, /href=["'][^"']*\/detail\/solo/)
  assert.doesNotMatch(app, /#\/detail\/solo/)
  assert.match(app, /function legacyHomePath/)
  assert.match(app, /path==='\/solo'\|\|path==='\/detail\/solo'\?'\/event\/solo'/)
  assert.doesNotMatch(read('js/booking-wizard.js'), /\/detail\/solo/)
  assert.doesNotMatch(read('sitemap.xml'), /\/detail\/solo</)
  assert.match(read('index.html'), /href=["']\/solo["']/)
  assert.match(read('solo.html'), /rel="canonical" href="https:\/\/www\.wistiastudio\.com\/solo"/)
  assert.match(app, /'셀프 축가 AR 사전 녹음','\/solo'/)
})
