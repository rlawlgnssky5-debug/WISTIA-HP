/* 2026-11-25 지훈: 뒤로가기 누르면 한 번 더 붙잡는 '잠깐만요!' 팝업 — 할인 내역(WistiaRecording.dealPopup, 12/01 시안 C) + 할인가로 문의양식 작성하기 + 그냥 나갈게요
   홈(셀프 축가 AR)·/proposal(프로포즈 필름)에서만, 한 방문에 한 번, 화면을 한 번이라도 만진 사람만, 자동화 브라우저 제외. 금액은 지어내지 않는다 */
(() => {
  const SHOWN = 'wistia_exit_popup_shown'
  const PAGES = ['/solo', '/proposal']
  const path = () => location.pathname.replace(/\/+$/, '') || '/'
  const shown = () => { try { return sessionStorage.getItem(SHOWN) === '1' } catch { return true } }
  const markShown = () => { try { sessionStorage.setItem(SHOWN, '1') } catch {} }
  let trapPath = ''

  function inquiryHref(proposal) {
    if (proposal) return '/event/solo?product=proposal'
    const dock = document.querySelector('[data-dock-href]')
    return dock?.dataset.dockHref || '/event/solo'
  }
  function go(href) {
    history.pushState({ ...history.state, wistiaDepth: (history.state?.wistiaDepth || 0) + 1 }, '', href)
    dispatchEvent(new PopStateEvent('popstate'))
  }
  function open() {
    // 2026-12-01 지훈: 팝업 시안 C — 들어올 때 팝업과 같은 할인 내역(동그라미 + 목록 + 최대 할인가)
    const proposal = path() === '/proposal', body = window.WistiaRecording?.dealPopup?.(proposal) || ''
    if (!body || document.getElementById('exitPopup')) return false
    const dialog = document.createElement('dialog')
    dialog.id = 'exitPopup'
    dialog.className = 'exit-popup'
    dialog.setAttribute('aria-labelledby', 'exitPopupTitle')
    dialog.innerHTML = '<div class="xp-top xp-deals" tabindex="-1" autofocus><h2 id="exitPopupTitle">잠깐만요!</h2><p class="xp-sub">할인 다 받으면 이만큼 내려가요</p>' + body + '</div>' +
      '<div class="xp-actions"><button type="button" class="xp-form" data-xp="form">할인가로 문의양식 작성하기</button>' +
      '<button type="button" class="xp-leave" data-xp="leave">그냥 나갈게요</button></div>' +
      '<button type="button" class="xp-x" data-xp="stay" aria-label="닫기"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>'
    document.body.append(dialog)
    const close = () => { dialog.close(); dialog.remove(); document.body.classList.remove('xp-open') }
    dialog.addEventListener('click', event => {
      const act = event.target === dialog ? 'stay' : event.target.closest('[data-xp]')?.dataset.xp
      if (!act) return
      close()
      if (act === 'form') go(inquiryHref(proposal))
      else if (act === 'leave') history.back()
    })
    dialog.addEventListener('cancel', event => { event.preventDefault(); close() })
    document.body.classList.add('xp-open')
    dialog.showModal()
    return true
  }
  // 손님이 화면을 만지면 지금 주소를 한 칸 더 쌓아 두고, 뒤로가기로 그 칸이 빠질 때 팝업을 띄운다(페이지는 그대로)
  function arm() {
    if (trapPath || shown() || navigator.webdriver || !PAGES.includes(path())) return
    trapPath = path()
    history.pushState({ ...history.state, wistiaExitTrap: trapPath }, '', location.href)
  }
  addEventListener('popstate', event => {
    if (!trapPath) return
    if (path() !== trapPath || history.state?.wistiaExitTrap) { if (path() !== trapPath) trapPath = ''; return }
    trapPath = ''
    if (shown() || document.querySelector('dialog[open]')) return
    event.stopImmediatePropagation()
    if (open()) markShown()
  }, true)
  // 페이지 안 이동으로 다른 화면에 가면 그 칸은 버린다, 프로포즈로 오면 거기서 다시 준비
  const watch = () => { if (trapPath && path() !== trapPath) trapPath = '' }
  for (const type of ['pointerdown', 'keydown', 'scroll', 'touchstart']) addEventListener(type, event => { if (event.isTrusted) { watch(); arm() } }, { passive: true, capture: true })
})()
