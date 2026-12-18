import reportHtml from './hp-report-content.mjs'
import { reportData } from './report-data.mjs'
import { reportMeta } from './report-meta.mjs'








export const REPORT_PATH = '/hp-report-8k2m7'
const AGE = 365 * 24 * 60 * 60
const COOKIE = '__Secure-wistia-report'
const enc = new TextEncoder()
const fixed = {
  'Cache-Control': 'private, no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow, noarchive, nosnippet',
  'Referrer-Policy': 'same-origin',
}








function screen(status, message = '', head = false, extra = {}) {
  const html = `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>위스티아 내부 페이지 로그인</title><body style="font:16px system-ui;background:#fdf7f6;color:#33262a;margin:0"><main style="max-width:360px;margin:12vh auto;padding:24px"><h1>위스티아 내부 페이지</h1><p>${message}</p><form method="post" action="${REPORT_PATH}"><label>비밀번호 <input name="password" type="password" autocomplete="current-password" maxlength="256" required autofocus></label><p><button type="submit">로그인</button></p></form></main></body></html>`
  return new Response(head ? null : html, {status, headers:{...fixed, 'Content-Type':'text/html; charset=utf-8', ...extra}})
}








async function sign(key, value) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), {name:'HMAC',hash:'SHA-256'}, false, ['sign'])
  return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(value))), b=>b.toString(16).padStart(2,'0')).join('')
}








function equal(a,b) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i=0; i<a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}








export async function protectedReport(request, env) {
  const method = request.method
  if (!['GET','HEAD','POST'].includes(method))
    return new Response(null,{status:405,headers:{...fixed, Allow:'GET, HEAD, POST'}})








  const password = env.WISTIA_REPORT_PASSWORD
  const key = env.WISTIA_REPORT_SESSION_KEY
  if (typeof password !== 'string' || password.length < 8 ||
      typeof key !== 'string' || !/^[0-9a-f]{64}$/.test(key)) {
    console.warn('Report auth configuration invalid', { passwordReady: typeof password === 'string' && password.length >= 8, signingKeyReady: typeof key === 'string' && /^[0-9a-f]{64}$/.test(key) })
    return new Response(method === 'HEAD' ? null : 'Report login is not configured.', {status:503,headers:fixed})
  }








  // Changing either secret invalidates earlier remembered browsers.
  const scope = await sign(key, 'wistia-report-password:' + password)
  const now = Math.floor(Date.now()/1000)
  if (method === 'POST') {
    const origin = request.headers.get('origin')
    const sameOriginForm = (!origin || origin === 'null') && request.headers.get('sec-fetch-site') === 'same-origin'
    if (origin !== new URL(request.url).origin && !sameOriginForm)
      return screen(403, '같은 주소에서 다시 열어 주세요.')
    if (!env.WISTIA_REPORT_LOGIN_LIMIT) return new Response(null,{status:503,headers:fixed})
    const {success} = await env.WISTIA_REPORT_LOGIN_LIMIT.limit({key:request.headers.get('CF-Connecting-IP') || 'unknown'})
    if (!success) return screen(429,'잠시 후 다시 시도해 주세요.',false,{'Retry-After':'60'})
    if (!/^application\/x-www-form-urlencoded(?:;|$)/i.test(request.headers.get('content-type') || ''))
      return screen(400,'비밀번호를 다시 입력해 주세요.')
    const reader = request.body?.getReader()
    const decoder = new TextDecoder()
    let body = '', size = 0
    if (reader) {
      for (;;) {
        const {done,value} = await reader.read()
        if (done) break
        size += value.byteLength
        if (size > 4096) { await reader.cancel(); return screen(413,'입력이 너무 깁니다.') }
        body += decoder.decode(value,{stream:true})
      }
      body += decoder.decode()
    }
    const submitted = new URLSearchParams(body).get('password') || ''
    if (submitted.length > 256 || !equal(scope,await sign(key,'wistia-report-password:' + submitted)))
      return screen(401,'비밀번호가 맞지 않습니다.')
    const exp = now + AGE
    const nonce = crypto.randomUUID()
    const value = `${exp}.${nonce}`
    const sig = await sign(key, `wistia-report-session:${scope}:${value}`)
    return new Response(null,{status:303,headers:{...fixed,Location:REPORT_PATH,
      'Set-Cookie':`${COOKIE}=${value}.${sig}; Path=${REPORT_PATH}; Max-Age=${AGE}; Secure; HttpOnly; SameSite=Strict`}})
  }








  const cookie = (request.headers.get('cookie') || '').split(';').map(v=>v.trim()).find(v=>v.startsWith(COOKIE+'='))?.slice(COOKIE.length+1)
  const match = /^(\d{10})\.([0-9a-f-]{36})\.([0-9a-f]{64})$/.exec(cookie || '')
  if (match && Number(match[1]) > now && Number(match[1]) <= now + AGE &&
      equal(match[3],await sign(key,`wistia-report-session:${scope}:${match[1]}.${match[2]}`))) {
    // GA4 data is served only after the same cookie check, on this path
    // because the cookie is scoped to Path=/hp-report-8k2m7.
    if (method === 'GET' && new URL(request.url).searchParams.has('data'))
      return new URL(request.url).searchParams.get('data') === 'meta'
        ? reportMeta(request, env)
        : reportData(request, env)
    return new Response(method === 'HEAD' ? null : reportHtml,{status:200,headers:{...fixed,'Content-Type':'text/html; charset=utf-8'}})
  }
  return screen(200,'비밀번호를 입력해 주세요.',method === 'HEAD')
}
