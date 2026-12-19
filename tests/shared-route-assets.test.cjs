const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
const routes=JSON.parse(read('js/app.js').match(/const LIVE_ROUTES=new Set\((\[.*?\])\)/)[1])
const assets=html=>[...html.matchAll(/(?:href|src)="\/?((?:js|css)\/[^"]+)"/g)].map(m=>m[1])
test('internal navigation keeps identical local styles and scripts regardless of entry URL',()=>{
 const reference=assets(read('solo.html'))
 for(const route of routes.filter(r=>r!=='/')){
  const html=read(route.slice(1)+'.html')
  assert.deepEqual(assets(html),reference,route)
  assert.doesNotMatch(html,/exit-popup-|early-popup-|data-inquiry-script/)
  assert.match(html,/data-solo-style href="\/css\/home-detail-glass/)
  assert.match(html,/data-solo-style href="\/css\/home-photo-recommendations/)
  assert.ok(html.indexOf('js/booking-wizard.js')>0&&html.indexOf('js/booking-wizard.js')<html.indexOf('js/app.js'))
 }
})
