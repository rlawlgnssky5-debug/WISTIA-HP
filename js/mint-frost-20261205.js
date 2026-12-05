/* 2026-12-05 지훈: 민트 질감 디자인 — 첫 화면 '최대 N만원 할인' 도장, 가격 앞 금빛 제목·노란 상자 글자.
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
    if (gallery && rec && rec.dealData && !gallery.querySelector('.mf-seal')) {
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
