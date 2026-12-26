/* 2026-12-05 지훈: 민트 질감 디자인 — 첫 화면 포스터 글씨(셀프 축가)·도장(그 밖), 가격 앞 금빛 제목·노란 상자 글자.
   금액과 문구는 WistiaRecording(할인 계산)에서 그대로 가져온다. 화면을 다시 그려도 붙도록 바뀔 때마다 확인한다. */
(function () {
  'use strict'
  function apply() {
    // 2026-12-06 지훈 제목 칸 시안 4: 브랜드·제목·소개를 테이프 붙인 메모 카드로 묶기
    var ov = document.querySelector('.ed-hero-overview')
    if (ov && !ov.querySelector(':scope > .mf-memo')) {
      var memo = document.createElement('div')
      memo.className = 'mf-memo'
      ;['.ed-hero-brand', 'h1', '.ed-hero-lead'].forEach(function (sel) { var el = ov.querySelector(':scope > ' + sel); if (el) memo.appendChild(el) })
      if (memo.children.length) ov.insertBefore(memo, ov.firstChild)
    }
    var rec = window.WistiaRecording, pk = window.WistiaPackages
    var tone = !!document.querySelector('[data-tone-package]')
    var actions = document.querySelector('.ed-hero-overview > .ed-hero-actions')
    if (actions) {
      var badge = tone ? '1시간 30분씩 두 번 방문' : pk && pk.discountOffers.length ? ('할인' + ' · 예약할 때 자동 적용') : ''
      var head = actions.querySelector(':scope > .mf-price-head')
      if (!head) {
        head = document.createElement('div')
        head.className = 'mf-price-head'
        head.innerHTML = '<p class="mf-gold" aria-hidden="true">Price</p><span class="mf-date"></span>'
        actions.insertBefore(head, actions.firstChild)
      }
      var date = head.querySelector('.mf-date')
      if (date.textContent !== badge) date.textContent = badge
      date.hidden = !badge
    }
    var gallery = document.querySelector('.ed-hero-gallery')
    var isProposal = location.pathname.indexOf('/proposal') === 0 || !!document.querySelector('.ed-hero-overview')?.closest('[class*="proposal"]')
    var posterBox = document.querySelector('.mobile-ar-solo:not(.mobile-story-film) .ed-hero-gallery .mas-gallery-viewport')
    if (posterBox && !posterBox.querySelector('.mf-poster')) {
      // 2026-12-05 지훈 포스터 시안 가: 셀프 축가 첫 화면은 도장 대신 사진 위 글씨
      // 2026-12-11 지훈: 듀엣 식전 영상은 'Duet Song · 둘이 함께 부르는 식전 영상' (2026-12-12 정가 40만 원 확정, 할인 줄도 표시)
      var isDuet = location.pathname.indexOf('/duet') === 0
      var deal = rec && rec.dealData ? (location.pathname.indexOf('/entrance') === 0 ? rec.dealData(false, false, false, true).best : isDuet ? rec.dealData(false, false, true).best : rec.dealData(isProposal, false).best) : 0
      var dealText = tone ? '두 번 방문 · 최대 '+rec.toneDeal(false).best/10000+'만원 할인' : deal > 0 ? ('최대 ' + Math.round(deal / 10000) + '만원 할인') : ''
      var poster = document.createElement('div')
      poster.className = 'mf-poster'
      poster.setAttribute('aria-hidden', 'true')
      // 2026-12-06 지훈: 프로포즈는 'Proposal Song · 내 목소리로 전하는 고백'
      poster.innerHTML = (location.pathname.indexOf('/entrance') === 0 ? '<i>Entrance Song</i><b>내 목소리로 걷는 입장</b>' : isDuet ? '<i>Duet Song</i><b>둘이 함께 부른 한 곡으로<br>축가도, 식전 영상도</b>' : isProposal ? '<i>Proposal Song</i><b>내 목소리로 전하는 고백</b>' : '<i>Wedding Song</i><b>내 목소리로 부르는 축가</b>') + (dealText ? '<em>' + dealText + '</em>' : '')
      if (getComputedStyle(posterBox).position === 'static') posterBox.style.position = 'relative'
      posterBox.appendChild(poster)
    }
    if (!tone && gallery && !posterBox && rec && rec.dealData && !gallery.querySelector('.mf-seal')) {
      var best = rec.dealData(isProposal, false).best
      if (best > 0) {
        var period = '예약'
        var seal = document.createElement('div')
        seal.className = 'mf-seal'
        seal.setAttribute('aria-hidden', 'true')
        seal.innerHTML = '<small>' + period + '</small><b>최대<br>' + Math.round(best / 10000) + '만원</b><small>할인</small>'
        if (getComputedStyle(gallery).position === 'static') gallery.style.position = 'relative'
        gallery.appendChild(seal)
      }
    }
  }
  function underlineTuningHeading(heading) {
    if (!heading || heading.classList.contains('mf-underlined-heading')) return
    const question = heading.querySelector('.mf-tq')
    const answer = heading.querySelector('.mf-ta')
    const description = heading.querySelector('.ed-description')
    const firstWord = '음치여도'
    if (!question?.textContent.startsWith(firstWord) || !answer || !description) return

    const underline = document.createElement('span')
    underline.className = 'mf-question-mark'
    underline.textContent = firstWord
    question.replaceChildren(underline, question.textContent.slice(firstWord.length))

    const response = document.createElement('div')
    response.className = 'mf-tuning-response'
    description.before(response)
    response.append(answer, description)
    heading.classList.add('mf-underlined-heading')
  }
  // 표시 번호는 화면에 배치된 섹션 순서대로 붙인다.
  function renumber() {
    var homeStory = document.querySelector('.mobile-ar-solo #arcDetails.home-story')
    if (homeStory?.querySelector('#homePhotoRecommendations')) {
      underlineTuningHeading(homeStory.querySelector(':scope > #arcTuning > .ed-heading'))
      return
    }
    var worry = document.querySelector('#arcWorries.mf-worry')
    if (!worry) return
    var head = worry.querySelector('.mf-worry-head')
    if (head && !head.querySelector('.ed-point-pill')) {
      var pill = document.createElement('span')
      pill.className = 'ed-point ed-point-pill mf-worry-pill'
      head.insertBefore(pill, head.firstChild)
    }
    var scope = worry.closest('.mobile-ar-solo') || document
    var tuning = /^\/(?:solo|tone-package)\/?$/.test(location.pathname) ? scope.querySelector('#arcDetails > #arcTuning') : null
    // 2026-12-06 지훈: 붙어 있는 칸 배경이 비슷해 경계가 안 보임 → 고민 칸부터 흰색/분홍을 번갈아(칸 사이 배경 겹침 없게)
    var secs = Array.prototype.slice.call(scope.querySelectorAll('section[id]')).filter(function (el) { return el.parentElement === worry.parentElement || el.closest('.mobile-ar-solo') === scope })
    // Keep the original section colors when the tuning demo moves ahead of the worries.
    if (tuning && tuning.nextElementSibling === worry) {
      secs.splice(secs.indexOf(tuning), 1)
      secs.splice(secs.indexOf(scope.querySelector('#arcKey')) + 1, 0, tuning)
    }
    var after = false, tone = 0
    secs.forEach(function (el) {
      if (el === worry) after = true
      if (!after || el.offsetHeight < 40) return
      var t = el.id === 'wistiaBeforeAfter' ? (tone + 1) % 2 : tone % 2
      var bg = t === 0 ? '#ffffff' : '#fbe7ed'
      if (el.style.getPropertyValue('background') !== bg) el.style.setProperty('background', bg, 'important')
      if (el.id !== 'wistiaBeforeAfter') tone++
    })
    if (tuning) {
      underlineTuningHeading(tuning.querySelector(':scope > .ed-heading'))
      if (tuning.nextElementSibling !== worry) worry.before(tuning)
    }
    var pills = Array.prototype.slice.call(scope.querySelectorAll('.ed-point-pill'))
    var firstPill = (tuning || worry).querySelector('.ed-point-pill')
    pills.slice(pills.indexOf(firstPill)).forEach(function (el, i) {
      var n = String(i + 1).padStart(2, '0')
      if (el.textContent !== n) el.textContent = n
      if (el.getAttribute('aria-label') !== 'POINT ' + n) el.setAttribute('aria-label', 'POINT ' + n)
    })
  }
  var queued = false
  function schedule() { if (queued) return; queued = true; requestAnimationFrame(function () { queued = false; apply(); renumber() }) }
  window.WistiaPresentation = {refresh: function () { apply(); renumber() }}
  function start() {
    apply(); renumber()
    var app = document.getElementById('app') || document.body
    new MutationObserver(schedule).observe(app, { childList: true, subtree: true })
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start)
  else start()
})()

/* 2026-12-06 지훈: 후기 카드를 누르면 팝업으로 그 후기의 카톡 원본(이름 모자이크)을 띄우고 핵심 줄에 빨간 박스. 팝업 높이는 내용에 맞춤, 닫기 버튼은 크게. */
;(function () {
  'use strict'
  var dialog, list, lastFocus
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] }) }
  function item(r) {
    // 2026-12-06 지훈: 원문과 똑같은 글을 또 쓰지 않는다 — 제목 + 카톡 원본(이름 모자이크)에 빨간 박스만
    var title = esc(r.title), h = r.highlight
    var shot = r.src
      ? '<div class="mf-rvp-shot"><img src="/' + esc(String(r.src).replace(/^\//, '')) + '" alt="' + esc(r.body || '카카오톡 후기 원본') + '">' +
        (h && h.length === 4 ? '<span class="mf-rvp-box" aria-hidden="true" style="left:' + h[0] + '%;top:' + h[1] + '%;width:' + h[2] + '%;height:' + h[3] + '%"></span>' : '') + '</div>'
      : '<p>' + esc(r.body) + '</p>'
    return '<article class="mf-rvp-item"><h3>' + title + '</h3>' + shot + '<footer>카카오톡 후기 · ' + esc(r.name || '고객님') + '</footer></article>'
  }
  function build() {
    dialog = document.createElement('dialog')
    dialog.className = 'mf-rvp'
    dialog.setAttribute('aria-label', '후기 전체 보기')
    dialog.innerHTML = '<div class="mf-rvp-head"><p class="mf-rvp-en">Real review</p><p class="mf-rvp-title">직접 불러 본 분들의 <b>리얼 후기</b></p>' +
      '<button type="button" class="mf-rvp-x" data-mf-rvp-close aria-label="닫기">✕</button></div><div class="mf-rvp-list"></div>' +
      '<div class="mf-rvp-foot"><button type="button" class="mf-rvp-close" data-mf-rvp-close>닫기</button></div>'
    list = dialog.querySelector('.mf-rvp-list')
    dialog.addEventListener('click', function (e) { if (e.target === dialog || e.target.closest('[data-mf-rvp-close]')) dialog.close() })
    dialog.addEventListener('close', function () { document.documentElement.classList.remove('mf-rvp-lock'); if (lastFocus) lastFocus.focus() })
    document.body.appendChild(dialog)
  }
  function open(startIndex) {
    var src = window.WistiaReviewSources || []
    if (!src.length) return
    if (!dialog) build()
    if (!src[startIndex]) return
    list.innerHTML = item(src[startIndex])
    lastFocus = document.activeElement
    document.documentElement.classList.add('mf-rvp-lock')
    dialog.showModal()
    list.scrollTop = 0
  }
  function from(e) {
    var card = e.target.closest('.mf-rv-card[data-review-slide-index]')
    if (card) { open(Number(card.getAttribute('data-review-slide-index'))); return true }
    return false
  }
  // 2026-12-06 지훈: 후기 걱정별 탭
  function tab(btn) {
    var box = btn.closest('.mf-rvwall'); if (!box) return
    box.querySelectorAll('[data-mf-rv-tab]').forEach(function (b) {
      var on = b === btn
      b.setAttribute('aria-selected', String(on))
      var panel = box.querySelector('#' + b.getAttribute('aria-controls')); if (panel) panel.hidden = !on
    })
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-mf-rv-tab]')
    if (t) { tab(t); return }
    from(e)
  })
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.mf-rv-card[data-review-slide-index]')) { e.preventDefault(); from(e) }
  })
})()

/* 2026-12-06 지훈: 폰 설정에서 글자를 키우면 화면이 좁게(393px보다 좁게) 그려져 제목·탭·가격이 줄바꿈된다.
   페이지 전체(본문·위 머리·메뉴·카톡 버튼)를 폭 393px 기준으로 통째로 줄여서(zoom) 어느 폰에서나 같은 모양으로 보이게 한다.
   approved-mobile-layout의 #app * {zoom:1!important}를 이기려고 인라인 important로 넣는다. */
;(function () {
  'use strict'
  var BASE = 393
  var header = document.getElementById("siteHeader")
  // The body is not zoomed. Reserve the measured (scaled) height of its fixed header.
  function syncHeaderOffset() {
    if (!header || !document.body) return
    var height = header.getBoundingClientRect().height
    if (height > 0) document.body.style.setProperty("--wistia-header-offset", height + "px")
  }
  function fit() {
    var w = document.documentElement.clientWidth || window.innerWidth
    var z = w < BASE ? Math.max(0.6, w / BASE) : 1
    var v = z === 1 ? '' : String(Math.round(z * 1000) / 1000)
    ;['app', 'siteHeader', 'mainMenu', 'floatingKakaoChat'].forEach(function (id) {
      var el = document.getElementById(id); if (!el) return
      if (el.style.getPropertyValue('zoom') === v) return
      if (v) el.style.setProperty('zoom', v, 'important'); else el.style.removeProperty('zoom')
    })
    syncHeaderOffset()
  }
  if (header && window.ResizeObserver) new ResizeObserver(syncHeaderOffset).observe(header)
  var q = false
  function later() { if (q) return; q = true; requestAnimationFrame(function () { q = false; fit() }) }
  window.addEventListener('resize', later)
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fit)
  else fit()
})()
