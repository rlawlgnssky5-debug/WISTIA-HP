import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve, dirname } from 'node:path'
import { expandBundledHtml, buildCssBundles } from './build-css-bundle.mjs'

const require = createRequire(import.meta.url)
const seo = require('../js/seo-meta.js')
const root = resolve(import.meta.dirname, '..')
const template = expandBundledHtml(readFileSync(resolve(root, 'solo.html'), 'utf8')
  .replace(/^[\t ]*<!-- home-first-paint:start -->[\s\S]*?<!-- home-first-paint:end -->\r?\n/gm, '')
  .replace(/<link rel="preload" as="style" data-home-style[^>]+><noscript>(<link rel="stylesheet"[^>]+>)<\/noscript>/g, '$1')
  .replace(/<template data-inquiry-script="([^"]+)"><\/template>/g, '<script src="$1" defer></script>'))
const origin = 'https://www.wistiastudio.com'
const products = ['solo', 'duo']

const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))
function page(path, data, options={}) {
  if (!data?.title || !data?.description) throw new Error(`missing SEO copy for ${path}`)
  const url = origin + path
  let html = template
    .replace(/  <link rel="preload" as="image" href="\/assets\/img\/ar-detail\/[^"]+" fetchpriority="high">\r?\n/g, '')
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(data.title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(">)/, `$1${escapeHtml(data.description)}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(">)/, `$1${escapeHtml(data.title)}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(">)/, `$1${escapeHtml(data.description)}$2`)
    .replace(/(<meta property="og:url" content=")[^"]*(">)/, `$1${url}$2`)
    .replace(/(<link rel="canonical" href=")[^"]*(">)/, `$1${url}$2`)
  if (options.robots) {
    html = html.replace(/(<meta name="theme-color" content="[^"]+">)/, `$1\n  <meta name="robots" content="${escapeHtml(options.robots)}">`)
  }
  if ((path === '/detail/solo' || path === '/detail/duo') && !html.includes('css/detail-solo-16j.css')) {
    html = html.replace('</head>', '  <link rel="stylesheet" href="css/detail-solo-16j.css?v=20261017-hotfix2">\n</head>')
  }
  const hero = /^\/(detail|event)\/(solo|duo)$/.test(path)
  if (hero) {
    const poster = /^\/(detail|event)\/duo$/.test(path) ? 'duet-live-proof-v2.jpg' : 'solo-live-proof.jpg'
    html = html.replace('</head>', `  <link rel="preload" as="image" href="/assets/img/ar-detail/${poster}" fetchpriority="high">\n</head>`)
  }
  const target = resolve(root, path.slice(1) + '.html')
  mkdirSync(dirname(target), {recursive:true})
  writeFileSync(target, html)
  console.log(path)
}

for (const product of products) {
  page(`/event/${product}`, product === 'solo' ? {...seo.event, title:'문의양식 | 위스티아 축가 사전녹음 가격'} : seo.event)
}
page('/info/location', seo.location)
page('/info/faq', {title:'자주 묻는 질문 | 위스티아',description:'곡 선택과 녹음 준비부터 AR 본식 사용, 완성 음원 전달과 수정, 스튜디오 방문까지 편하게 확인해 보세요'})
page('/events', {title:"축가 녹음 할인 이벤트 | 부천 위스티아",description:"위스티아 축가 녹음 할인 이벤트 · 첫 이용 20,000원, 평일 녹음 10,000원, 비포 애프터 SNS 업로드 20,000원 할인은 예약할 때 자동 적용"})
for (const [path, data] of Object.entries(seo.noindex)) page(path, data, {robots:'noindex, follow'})
buildCssBundles()
