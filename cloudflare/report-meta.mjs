// Meta Ads insights reader for the internal report page.
// The access token comes only from the META_ADS_ACCESS_TOKEN Worker secret.
// The value is never logged or returned.
const ACCOUNT = 'act_1341936081418064'
const GRAPH = 'https://graph.facebook.com/v21.0'

function kstDate(offsetDays) {
  const now = new Date(Date.now() + 9 * 3600 * 1000 + offsetDays * 86400 * 1000)
  return now.toISOString().slice(0, 10)
}

const num = v => {
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

// Meta omits action types with no events, so a missing type is "not shown"
// (null), never silently turned into 0.
function actionValue(actions, match) {
  if (!Array.isArray(actions)) return null
  let total = null
  for (const a of actions) {
    const type = String(a?.action_type || '').toLowerCase()
    if (match(type)) total = (total || 0) + (num(a.value) || 0)
  }
  return total
}

const perUnit = (spend, count) =>
  spend != null && count ? Math.round(spend / count) : null

export async function reportMeta(request, env) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'private, no-store, max-age=0',
    'X-Robots-Tag': 'noindex, nofollow, noarchive, nosnippet',
  }
  const params = new URL(request.url).searchParams
  const today = kstDate(0)
  const validDate = v => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '')) return false
    const d = new Date(v + 'T00:00:00Z')
    return !Number.isNaN(d) && d.toISOString().slice(0, 10) === v
  }
  const startDate = params.get('start') || kstDate(-6)
  const endDate = params.get('end') || today
  const out = {
    connected: false, startDate, endDate, queriedAt: new Date().toISOString(),
  }
  if (!validDate(startDate) || !validDate(endDate) || startDate > endDate || endDate > today) {
    out.error = 'invalid_range'
    return new Response(JSON.stringify(out), { status: 400, headers })
  }
  const token = env.META_ADS_ACCESS_TOKEN
  if (typeof token !== 'string' || !token) {
    out.error = 'not_configured'
    return new Response(JSON.stringify(out), { status: 200, headers })
  }

  const query = new URLSearchParams({
    level: 'ad',
    fields: 'ad_id,ad_name,spend,impressions,inline_link_clicks,actions',
    time_range: JSON.stringify({ since: startDate, until: endDate }),
    limit: '100',
  })
  let url = `${GRAPH}/${ACCOUNT}/insights?${query}`
  const rows = []
  try {
    for (let page = 0; page < 10 && url; page++) {
      const res = await fetch(url, { headers: { Authorization: 'Bearer ' + token } })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data || data.error) {
        out.error = 'meta_failed'
        out.errorCode = data?.error?.code ?? res.status
        return new Response(JSON.stringify(out), { status: 200, headers })
      }
      rows.push(...(data.data || []))
      url = data.paging?.next || null
    }
  } catch {
    out.error = 'meta_failed'
    return new Response(JSON.stringify(out), { status: 200, headers })
  }

  const ads = rows.map(r => {
    const spend = num(r.spend) ?? 0
    const impressions = num(r.impressions) ?? 0
    const linkClicks = num(r.inline_link_clicks) ?? 0
    const landingViews = actionValue(r.actions, t => t === 'landing_page_view')
    const inquiryOpen = actionValue(r.actions, t =>
      t.includes('inquiryopen') || t.includes('inquiry_open'))
    const copyPopup = actionValue(r.actions, t =>
      t.includes('inquirysubmitpopup') || t.includes('inquiry_submit_popup') ||
      t.includes('submit_popup'))
    const kakaoClick = actionValue(r.actions, t =>
      t.includes('kakaotalkclick') || t.includes('kakao_chat_click') ||
      t.includes('kakao'))
    return {
      id: r.ad_id || null,
      name: r.ad_name || '이름 없는 광고',
      spend, impressions, linkClicks, landingViews,
      inquiryOpen, copyPopup, kakaoClick,
      perImpression: perUnit(spend, impressions),
      perLinkClick: perUnit(spend, linkClicks),
      perLandingView: perUnit(spend, landingViews),
      perInquiryOpen: perUnit(spend, inquiryOpen),
      actionTypes: Array.isArray(r.actions)
        ? r.actions.map(a => String(a?.action_type || '')).filter(Boolean)
        : [],
    }
  }).filter(a => a.spend > 0 || a.impressions > 0)
    .sort((a, b) => b.spend - a.spend)

  out.connected = true
  out.ads = ads
  out.totalSpend = ads.reduce((s, a) => s + a.spend, 0)
  return new Response(JSON.stringify(out), { status: 200, headers })
}
