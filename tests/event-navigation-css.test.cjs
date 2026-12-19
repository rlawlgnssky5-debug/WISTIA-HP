const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8')

// The app swaps the contents of #app without replacing the document head.
test('all in-app entry points load the same event ticket stylesheet before rendering', () => {
  const routes = read('js/app.js').match(/const LIVE_ROUTES=new Set\((\[.*?\])\)/)
  assert.ok(routes)
  const link = read('events.html').match(/<link rel="stylesheet" href="\/css\/event-tickets\.css[^"]*">/)
  assert.ok(link)
  for (const route of JSON.parse(routes[1])) {
    if (route === '/') continue // standalone home uses full page navigation
    const head = read(route.slice(1) + '.html').split('</head>')[0]
    assert.ok(head.includes(link[0]), route)
  }
})
