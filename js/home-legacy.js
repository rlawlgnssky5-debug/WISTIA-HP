// Previous campaign links used /#/… routes. Never navigate to an arbitrary hash URL.
(() => {
  if (!location.hash.startsWith('#/')) return
  const [raw, search = ''] = location.hash.slice(1).split('?', 2)
  const route = raw.replace(/\/$/, '').replace(/\.html$/, '') || '/'
  const aliases = new Map([
    ['/detail/solo', '/solo'], ['/detail/duo', '/solo'],
    ['/detail/proposal', '/proposal'], ['/find/service', '/']
  ])
  const path = aliases.get(route) || route
  if (!['/', '/solo', '/tone-package', '/entrance', '/proposal', '/duet', '/events', '/contact', '/event/solo', '/event/duo', '/info/faq', '/info/location'].includes(path)) return
  const next = new URL(path, location.origin)
  next.search = search
  for (const [key, value] of new URLSearchParams(location.search)) {
    if (!next.searchParams.has(key)) next.searchParams.append(key, value)
  }
  if (path === '/') history.replaceState(history.state, '', next.href)
  else location.replace(next.href)
})()
