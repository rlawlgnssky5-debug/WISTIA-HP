// GA4 Data API reader for the internal report page.
// Credentials come only from the REPORT_GA4_SERVICE_ACCOUNT Worker secret
// (service-account JSON). The value is never logged or returned.
const PROPERTY = 'properties/544277717'
const SCOPE = 'https://www.googleapis.com/auth/analytics.readonly'
const EVENTS = ['site_click', 'inquiry_open', 'inquiry_submit_popup', 'kakao_chat_click', 'floating_kakao_click']

let tokenCache = { token: null, exp: 0 }

function b64url(bytes) {
  let s = ''
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const b64urlText = text => b64url(new TextEncoder().encode(text))

async function accessToken(env) {
  const now = Math.floor(Date.now() / 1000)
  if (tokenCache.token && tokenCache.exp > now + 60) return tokenCache.token
  const raw = env.REPORT_GA4_SERVICE_ACCOUNT
  if (typeof raw !== 'string' || !raw) throw new Error('not_configured')
  let sa
  try { sa = JSON.parse(raw) } catch { throw new Error('not_configured') }
  if (!sa.client_email || !sa.private_key) throw new Error('not_configured')
  const header = b64urlText(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const claims = b64urlText(JSON.stringify({
    iss: sa.client_email, scope: SCOPE,
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
  }))
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s/g, '')
  const der = Uint8Array.from(atob(pem), c => c.charCodeAt(0))
  const key = await crypto.subtle.importKey('pkcs8', der,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key,
    new TextEncoder().encode(header + '.' + claims))
  const jwt = header + '.' + claims + '.' + b64url(sig)
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt,
    }),
  })
  if (!res.ok) throw new Error('auth_failed')
  const data = await res.json()
  tokenCache = { token: data.access_token, exp: now + (data.expires_in || 3600) }
  return tokenCache.token
}

async function runReport(token, body) {
  const res = await fetch(`https://analyticsdata.googleapis.com/v1beta/${PROPERTY}:runReport`, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error('ga4_' + res.status)
  return res.json()
}

const rows = report => (report.rows || []).map(r => ({
  dims: (r.dimensionValues || []).map(v => v.value),
  metrics: (r.metricValues || []).map(v => Number(v.value) || 0),
}))
const eventFilter = names => ({
  filter: { fieldName: 'eventName', inListFilter: { values: names } },
})

function kstDate(offsetDays) {
  const now = new Date(Date.now() + 9 * 3600 * 1000 + offsetDays * 86400 * 1000)
  return now.toISOString().slice(0, 10)
}

export async function reportData(request, env) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'private, no-store, max-age=0',
    'X-Robots-Tag': 'noindex, nofollow, noarchive, nosnippet',
  }
  const params = new URL(request.url).searchParams
  const range = params.get('data')
  const today = kstDate(0)
  const validDate = v => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '')) return false
    const d = new Date(v + 'T00:00:00Z')
    return !Number.isNaN(d) && d.toISOString().slice(0, 10) === v
  }
  let startDate, endDate
  if (range === 'custom') {
    startDate = params.get('start'); endDate = params.get('end')
    if (!validDate(startDate) || !validDate(endDate) || startDate > endDate || endDate > today) {
      return new Response(JSON.stringify({
        connected: false, error: 'invalid_range', range: 'custom',
        startDate: validDate(startDate) ? startDate : null,
        endDate: validDate(endDate) ? endDate : null,
        queriedAt: new Date().toISOString(),
      }), { status: 400, headers })
    }
  } else {
    endDate = today
    startDate = range === 'all' ? '2024-01-01'
      : range === 'today' ? endDate
      : kstDate(-((range === '30' ? 30 : 7) - 1))
  }
  const base = { dateRanges: [{ startDate, endDate }] }
  const out = {
    connected: false,
    range: ['today', '30', 'all', 'custom'].includes(range) ? range : '7',
    startDate, endDate, queriedAt: new Date().toISOString(),
  }
  let token
  try {
    token = await accessToken(env)
  } catch (e) {
    out.error = e.message === 'not_configured' ? 'not_configured' : 'auth_failed'
    return new Response(JSON.stringify(out), { status: 200, headers })
  }
  out.connected = true

  const dimReport = (dimension, limit = 10) => runReport(token, {
    ...base,
    dimensions: [{ name: dimension }],
    metrics: [{ name: 'sessions' }, { name: 'screenPageViews' }, { name: 'totalUsers' }],
    orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
    limit,
  }).then(r => rows(r).map(x => ({
    name: x.dims[0], sessions: x.metrics[0], pageviews: x.metrics[1], users: x.metrics[2],
  })))

  const jobs = {
    totals: runReport(token, {
      ...base,
      metrics: [{ name: 'screenPageViews' }, { name: 'sessions' }, { name: 'totalUsers' }],
    }).then(r => {
      const m = rows(r)[0]?.metrics || [0, 0, 0]
      return { pageviews: m[0], sessions: m[1], users: m[2] }
    }),
    events: runReport(token, {
      ...base, dimensions: [{ name: 'eventName' }],
      metrics: [{ name: 'eventCount' }, { name: 'sessions' }],
      dimensionFilter: eventFilter(EVENTS),
    }).then(r => Object.fromEntries(rows(r).map(x =>
      [x.dims[0], { count: x.metrics[0], sessions: x.metrics[1] }]))),
    dailyUsers: runReport(token, {
      ...base, dimensions: [{ name: 'date' }],
      metrics: [{ name: 'totalUsers' }],
      orderBys: [{ dimension: { dimensionName: 'date' } }], limit: 1000,
    }).then(r => rows(r).map(x => ({ date: x.dims[0], users: x.metrics[0] }))),
    dailyClicks: runReport(token, {
      ...base, dimensions: [{ name: 'date' }],
      metrics: [{ name: 'eventCount' }],
      dimensionFilter: eventFilter(['site_click']),
      orderBys: [{ dimension: { dimensionName: 'date' } }], limit: 1000,
    }).then(r => rows(r).map(x => ({ date: x.dims[0], clicks: x.metrics[0] }))),
    ranking: runReport(token, {
      ...base, dimensions: [{ name: 'customEvent:target_path' }],
      metrics: [{ name: 'eventCount' }],
      dimensionFilter: eventFilter(['site_click']),
      orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }], limit: 10,
    }).then(r => rows(r)
      .filter(x => x.dims[0] && x.dims[0] !== '(not set)')
      .map(x => ({ name: x.dims[0], clicks: x.metrics[0] }))),
    channels: dimReport('sessionDefaultChannelGroup'),
    countries: dimReport('country'),
    cities: dimReport('city'),
    devices: dimReport('deviceCategory'),
    pages: runReport(token, {
      ...base, dimensions: [{ name: 'pagePathPlusQueryString' }],
      metrics: [
        { name: 'screenPageViews' }, { name: 'sessions' },
        { name: 'userEngagementDuration' }, { name: 'totalUsers' },
      ],
      orderBys: [{ metric: { metricName: 'totalUsers' }, desc: true }], limit: 100,
    }).then(r => rows(r).map(x => ({
      name: x.dims[0], pageviews: x.metrics[0], sessions: x.metrics[1],
      engagementSeconds: x.metrics[2], users: x.metrics[3],
    }))),
    scroll: runReport(token, {
      ...base, dimensions: [{ name: 'customEvent:percent' }],
      metrics: [{ name: 'eventCount' }],
      dimensionFilter: eventFilter(['scroll_depth']),
      orderBys: [{ dimension: { dimensionName: 'customEvent:percent' } }], limit: 20,
    }).then(r => rows(r)
      .filter(x => x.dims[0] && x.dims[0] !== '(not set)')
      .map(x => ({ percent: Number(x.dims[0]), count: x.metrics[0] }))
      .filter(x => Number.isFinite(x.percent))
      .sort((a, b) => a.percent - b.percent)),
    scrollByPage: runReport(token, {
      ...base,
      dimensions: [{ name: 'pagePathPlusQueryString' }, { name: 'customEvent:percent' }],
      metrics: [{ name: 'eventCount' }],
      dimensionFilter: eventFilter(['scroll_depth']),
      orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }], limit: 200,
    }).then(r => rows(r)
      .filter(x => x.dims[1] && x.dims[1] !== '(not set)')
      .map(x => ({ name: x.dims[0], percent: Number(x.dims[1]), count: x.metrics[0] }))
      .filter(x => Number.isFinite(x.percent))),
  }
  const settled = await Promise.allSettled(Object.values(jobs))
  Object.keys(jobs).forEach((name, i) => {
    out[name] = settled[i].status === 'fulfilled' ? settled[i].value : null
  })
  // Merge daily users + clicks by date.
  if (out.dailyUsers || out.dailyClicks) {
    const byDate = new Map()
    for (const d of out.dailyUsers || []) byDate.set(d.date, { date: d.date, users: d.users, clicks: 0 })
    for (const d of out.dailyClicks || []) {
      const row = byDate.get(d.date) || { date: d.date, users: 0, clicks: 0 }
      row.clicks = d.clicks
      byDate.set(d.date, row)
    }
    out.daily = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date))
  } else out.daily = null
  delete out.dailyUsers
  delete out.dailyClicks
  return new Response(JSON.stringify(out), { status: 200, headers })
}
