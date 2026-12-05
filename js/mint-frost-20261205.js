/* 2026-12-05 지훈: 민트 질감 디자인 — 첫 화면 포스터 글씨(셀프 축가)·도장(그 밖), 가격 앞 금빛 제목·노란 상자 글자.
   금액과 문구는 WistiaRecording(할인 계산)에서 그대로 가져온다. 화면을 다시 그려도 붙도록 바뀔 때마다 확인한다. */
(function () {
  'use strict'
  function apply() {
    var rec = window.WistiaRecording, pk = window.WistiaPackages
    var actions = document.querySelector('.ed-hero-overview > .ed-hero-actions')
    if (actions) {
      var t = document.querySelector('.ed-hero-types .rc-deals-title')
      var badge = t ? t.textContent.trim() : ''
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
    var posterBox = document.querySelector('.mobile-ar-solo:not(.mobile-story-film) .ed-hero-gallery .mas-gallery-viewport')
    if (posterBox && !posterBox.querySelector('.mf-poster')) {
      // 2026-12-05 지훈 포스터 시안 가: 셀프 축가 첫 화면은 도장 대신 사진 위 글씨
      var deal = rec && rec.dealData ? rec.dealData(false, false).best : 0
      var dealText = deal > 0 ? ((pk && pk.visitPerk && pk.visitPerk() ? '12·1월 ' : '') + '최대 ' + Math.round(deal / 10000) + '만원 할인') : ''
      var poster = document.createElement('div')
      poster.className = 'mf-poster'
      poster.setAttribute('aria-hidden', 'true')
      poster.innerHTML = '<i>Wedding Song</i><b>내 목소리로 부르는 축가</b>' + (dealText ? '<em>' + dealText + '</em>' : '')
      if (getComputedStyle(posterBox).position === 'static') posterBox.style.position = 'relative'
      posterBox.appendChild(poster)
    }
    if (gallery && !posterBox && rec && rec.dealData && !gallery.querySelector('.mf-seal')) {
      var proposal = !!document.querySelector('.ed-hero-overview')?.closest('[class*="proposal"]') || location.pathname.indexOf('/proposal') === 0
      var best = rec.dealData(proposal, false).best
      if (best > 0) {
        var period = pk && pk.visitPerk && pk.visitPerk() ? '12·1월' : '할인'
        var seal = document.createElement('div')
        seal.className = 'mf-seal'
        seal.setAttribute('aria-hidden', 'true')
        seal.innerHTML = '<small>' + period + '</small><b>최대<br>' + Math.round(best / 10000) + '만원</b><small>할인</small>'
        if (getComputedStyle(gallery).position === 'static') gallery.style.position = 'relative'
        gallery.appendChild(seal)
      }
    }
  }
  var queued = false
  function schedule() { if (queued) return; queued = true; requestAnimationFrame(function () { queued = false; apply() }) }
  function start() {
    apply()
    var app = document.getElementById('app') || document.body
    new MutationObserver(schedule).observe(app, { childList: true, subtree: true })
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start)
  else start()
})()
