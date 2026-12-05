/* Presentation only. Prices, audio and booking remain in their existing modules. */
(function (global) {
  'use strict'
  // 2026-11-19 지훈 시안 4: POINT 표시는 전부 손글씨 ‘Point 1.’ 가운데 정렬 (POINT 01~06 같은 모양)
  // 2026-11-19 지훈: Point 1 시안 2 — 가사마다 디렉터 한마디로 잘될 때까지 반복 → 이어 붙여 완성 음원
  const compTakes = () => {
    const part = (lyric, talks) => '<div class="ed-comp-part"><p class="ed-comp-lyric">' + lyric + '</p><p class="ed-comp-talk">' +
      talks.map((t, i) => '<span' + (i === talks.length - 1 ? ' class="is-ok"' : '') + '>' + t + '</span>').join('') + '</p></div>'
    return '<div class="ed-comp" role="img" aria-label="가사를 한 마디씩 끊어서 디렉팅을 받으며 잘될 때까지 반복 녹음한 뒤 이어 붙여 완성 음원을 만드는 예시">' +
      part('사랑해 너를 사랑해', ['한 번 더 갈게요', '조금만 부드럽게', '좋아요! OK']) +
      part('눈물 나도록 사랑해', ['다시 한 번', '숨 쉬고', '거의 왔어요', '한 번만 더', '완벽해요! OK']) +
      '<p class="ed-comp-join">잘될 때까지 디렉팅하며 반복 ↓</p>' +
      '<div class="ed-comp-final"><span>완성 음원 ♪</span><p>사랑해 너를 사랑해<br>눈물 나도록 사랑해</p></div></div>'
  }
  // 2026-11-20 지훈 하단 시안 2(다이어리): Point 손글씨 → 번호 알약(01), 제목은 검정 한 줄 + 로즈 한 줄. 영어 소제목은 쓰지 않는다
  const pointLabel = point => '<span class="ed-point ed-point-pill" aria-label="' + point + '">' + String(Number(point.replace(/\D/g, ''))).padStart(2, '0') + '</span>'
  const heading = (eyebrow, title, copy = '') => {
    const point = eyebrow.split(' · ')[1]
    const styledTitle = point ? title.replace(/(<\/span>)?([^<>]+)$/, '$1<b class="ed-title">$2</b>') : title
    // 2026-11-19 지훈: 영어 소제목(VOCAL TUNING 등)은 쓰지 않는다
    return '<header class="ed-heading" data-svg-title="off">' + (point ? pointLabel(point) : '') + '<h2>' + styledTitle + '</h2>' + (copy ? '<p class="ed-description">' + copy + '</p>' : '') + '</header>'
  }
  const editorial = {
    reviews(items) {
      // 2026-12-05 지훈 후기 시안 가(참고: 어두운 사진 + 흰 카드): 카드 제목 = title, 본문 = 원문에서 title 앞뒤만 잘라 형광펜.
      // 평점·후기 개수·이름은 지어내지 않는다(자료에 있는 name만). 걱정별 탭마다 3개씩 보이고, 카드를 누르면 mint-frost-20261205.js가 팝업으로 전체 글을 띄운다.
      const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]))
      const excerpt = item => {
        const flat = String(item.body || '').replace(/\s*\n+\s*/g, ' ').trim()
        const title = String(item.title || '')
        const at = flat.indexOf(title)
        if (at < 0) return escape(flat.slice(0, 110)) + (flat.length > 110 ? '…' : '')
        const before = flat.slice(Math.max(0, at - 45), at), after = flat.slice(at + title.length, at + title.length + 60)
        return (at > 45 ? '… ' : '') + escape(before) + '<mark>' + escape(title) + '</mark>' + escape(after) + (at + title.length + 60 < flat.length ? ' …' : '')
      }
      // 2026-12-06 지훈: 걱정별 3개씩(탭). 탭 바꾸기는 mint-frost-20261205.js
      const groups = [
        ['처음이라 떨려요', ['review-06', 'review-07', 'review-09']],
        ['본식 괜찮을까', ['review-n7', 'review-14', 'review-17']],
        ['결과 궁금해요', ['review-18', 'review-05', 'review-04']]
      ]
      const pick = id => { const index = items.findIndex(item => item.id === id); return index < 0 ? null : { item: items[index], index } }
      const card = ({ item, index }) => '<article class="mf-rv-card" data-review-slide-index="' + index + '" role="button" tabindex="0" aria-label="' + escape(item.title) + ' 후기 전체 보기"><h3>' + escape(item.title) + '</h3><p>' + excerpt(item) + '</p><footer><span>카카오톡 후기 · ' + escape(item.name || '고객님') + '</span><span class="mf-rv-open" aria-hidden="true">전체 보기 ›</span></footer>' +
        '<svg class="mf-rv-stamp" viewBox="0 0 100 100" aria-hidden="true"><path id="mfRvCir' + index + '" d="M50,50 m-36,0 a36,36 0 1,1 72,0 a36,36 0 1,1 -72,0" fill="none"/><text><textPath href="#mfRvCir' + index + '">WISTIA · REAL REVIEW · WEDDING SONG ·</textPath></text></svg></article>'
      return '<section class="rv5 ed-reviews mf-rvwall" id="reviews" data-solo-reviews aria-labelledby="soloReviewTitle" data-svg-title="off"><div class="mf-rv-in">' +
        '<p class="mf-rv-en" aria-hidden="true">Real review</p><h2 id="soloReviewTitle" class="mf-rv-title">직접 불러 본 분들의 <b>리얼 후기</b></h2><p class="mf-rv-sub">카카오톡으로 받은 후기를 그대로 옮겼어요</p><p class="mf-rv-stars" aria-hidden="true">★★★★★</p>' +
        '<div class="mf-rv-tabs" role="tablist" aria-label="걱정별 후기">' + groups.map(([label], g) => '<button type="button" role="tab" id="mfRvTab' + g + '" aria-controls="mfRvPanel' + g + '" aria-selected="' + (g === 0) + '" data-mf-rv-tab="' + g + '">' + escape(label) + '</button>').join('') + '</div>' +
        groups.map(([, ids], g) => '<div class="mf-rv-panel" role="tabpanel" id="mfRvPanel' + g + '" aria-labelledby="mfRvTab' + g + '"' + (g ? ' hidden' : '') + '>' + ids.map(pick).filter(Boolean).map(card).join('') + '</div>').join('') + '</div></section>'
    },
    ratioAtStep(step) { return [30, 50, 70, 100][Number(step)] ?? 50 },
    ratioAtValue(value) {
      const ratio = Number(value)
      if (!Number.isFinite(ratio)) return 50
      return ratio < 40 ? 30 : ratio < 60 ? 50 : ratio < 85 ? 70 : 100
    },
    // 2026-11-20 지훈: 고민 검색창·한 마디씩 끊어 부르기 섹션은 프로포즈 상세에서도 그대로 쓴다
    worries(keyword = '축가', items = ['부탁할 사람이 마땅치 않아요', '노래를 잘 못해도 괜찮을까요?', '하객들 앞에서 너무 떨려요', '미리 녹음하면 티 나지 않을까요?']) {
      // 2026-12-06 지훈: 검색창 자동완성(예전 시안 5-B)으로 되돌림 — 위 작은 글씨 '결혼식 축가', 큰 글씨 '이런 고민 있으셨죠?'
      const topic = keyword === '축가' ? '결혼식 축가' : keyword
      const glass = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>'
      return '<section class="ed-worries ed-section mf-worry" id="arcWorries" data-svg-title="off"><header class="mf-worry-head"><p>' + topic + '</p><h2>이런 고민 있으셨죠?</h2></header>' +
        '<div class="mf-worry-box"><div class="mf-worry-input" aria-hidden="true">' + topic + '<i></i>' + glass + '</div><ul>' +
        items.map(text => '<li>' + glass + '<span><b>' + keyword + '</b> ' + text + '</span></li>').join('') + '</ul></div></section>'
    },
    takes(point = 'POINT 01') {
      return '<section class="arc-point arc-point-recording ed-section" id="arcRecording" data-svg-title="off">' +
        // 2026-11-18 지훈: 한 소절이 아니라 한 마디씩 끊어서 부른다
        '<div class="ed-madi"><header class="ed-heading" data-svg-title="off">' + pointLabel(point) + '<h2><span>노래 못하는데, 괜찮을까요?</span><b class="ed-title">한 마디씩 끊어서 불러요</b></h2></header>' +
        compTakes() +
        '</div></section>'
    },
    // 2026-12-03 지훈: 셀프 축가 POINT 01 — 녹음 시간 2시간(스톱워치 시안 5), 후킹 문구 5번. 기존 POINT는 하나씩 뒤로
    time(point = 'POINT 01') {
      return '<section class="arc-point ed-section ed-time" id="arcTime" data-svg-title="off">' + this.head(point, '급하게 부른 축가는', '다시 못 고쳐요') +
        '<div class="ed-time-watch" role="img" aria-label="기본 녹음 시간 2시간"><svg viewBox="0 0 220 230" aria-hidden="true"><rect x="96" y="6" width="28" height="16" rx="4" fill="#d9708b"/><circle cx="110" cy="128" r="92" fill="#fff" stroke="#fdecf1" stroke-width="8"/><circle cx="110" cy="128" r="92" fill="none" stroke="#d9708b" stroke-width="8" stroke-linecap="round"/><text x="110" y="138" text-anchor="middle" font-size="36" font-weight="900" fill="#b14a66">2:00:00</text><text x="110" y="168" text-anchor="middle" font-size="14" font-weight="700" fill="#8f777e">기본 녹음 시간</text></svg></div>' +
        '<p class="ed-time-cap">그래서 위스티아는 <b>기본 2시간</b> 드려요.<br>결혼식은 한 번뿐이니까요.</p></section>'
    },
    recording() {
      return this.worries() + this.time() + this.takes('POINT 02')
    },
    head(point, question, title) {
      return '<header class="ed-heading" data-svg-title="off">' + pointLabel(point) + '<h2><span>' + question + '</span><b class="ed-title">' + title + '</b></h2></header>'
    },
    key() {
      return '<section class="arc-point arc-point-poster ed-section ed-key" id="arcKey" data-svg-title="off">' +
        // 2026-11-17 지훈: POINT 02는 0원 영수증 그림(시안 4) — 표·카드 대신 이미지처럼
        '<div class="hg-key"><header class="ed-heading" data-svg-title="off">' + pointLabel('POINT 03') + '<h2><span>음원 편집 · 키 조절</span><b class="ed-title">추가 비용 없어요</b></h2></header>' +
        '<div class="ed-rcpt-wrap"><div class="ed-rcpt" role="img" aria-label="영수증: 음원 편집 0원, 키 조절 0원, 합계 0원"><b class="ed-rcpt-brand">WISTIA</b><i></i><p><span>음원 편집</span><b>0원</b></p><p><span>키 조절</span><b>0원</b></p><i></i><p class="ed-rcpt-sum"><span>합계</span><b>0원</b></p></div><span class="ed-rcpt-stamp" aria-hidden="true">무료</span></div>' +
        '<p class="ed-rcpt-cap">원하는 길이로 자르고, 내 키에 맞춰 드려요</p></div>' +
        '</section>'
    },
    revision() {
      // 2026-11-16 지훈: 상세 마지막 POINT 06 무제한 수정 — 보통 vs 위스티아 비교 카드, 위스티아 칸에 ∞ (합본 시안 2, 도장 없음)
      return '<section class="arc-point ed-section ed-revision" id="arcRevision" data-svg-title="off">' +
        heading('REVISION · POINT 06', '<span>혹시 마음에 안 들면 어떡하지?</span>걱정하지 마세요') +
        '<div class="ed-rev">' +
        '<div class="ed-rev-card"><div class="ed-rev-cols"><div class="ed-rev-col"><small>보통</small><s>수정 1~2회</s></div><div class="ed-rev-col is-us"><svg class="ed-rev-inf" viewBox="0 0 24 12" aria-hidden="true"><path d="M12 6C10 3.3 8 2 6 2a4 4 0 0 0 0 8c2 0 4-1.3 6-4zm0 0c2 2.7 4 4 6 4a4 4 0 0 0 0-8c-2 0-4 1.3-6 4z"/></svg><b>무제한 수정</b></div></div><p>마음에 드실 때까지 고쳐 드려요</p></div></div></section>'
    },
    tuningHeader() {
      return heading('VOCAL TUNING · POINT 04', '<span>음정·박자가 흔들려도</span>자연스럽게 다듬어 드려요')
    },
    ratioHeader() {
      return heading('LIVE &amp; AR MIX · POINT 05', '<span>비율 고민하지 마세요!</span><b class="ed-title">30% 50% 70% 100% 비율 모두 다 드립니다!</b>', '그날 컨디션에 맞게 골라 쓰세요 :)')
    },
    preparation() {
      return '<section data-svg-title="off" class="package-notices ed-preparation"><header class="ed-preparation-heading"><p>떨림은 덜고, 진심은 그대로</p><h2><span>위스티아에서</span><strong>함께 준비해요</strong></h2><p>내게 맞는 비율로<br>무대에 서세요</p></header><ol class="ed-preparation-list">' +
        [['구간별 녹음과 1:1 디렉팅', '처음부터 끝까지 한 번에 부르지 않아도 괜찮아요'], ['음원 작업은 전부 포함', '보컬 튜닝, 전문 믹싱, 마스터링까지 모두 들어 있어요'], ['여유로운 녹음 시간', '2시간 넉넉하게, 필요하면 1시간 더 추가해요']].map(([title, copy], index) => '<li><span class="ed-preparation-number" aria-hidden="true">0' + (index + 1) + '</span><h3>' + title + '</h3></li>').join('') + '</ol></section>'
    },
    engineer() {
      return '<section class="ed-section ed-engineer" data-svg-title="off">' +
        '<div class="ed-broadcast-logo"><img src="assets/img/ar-detail/broadcast-singagain-on-light.webp" alt="싱어게인2" width="1600" height="533" loading="lazy" decoding="async"></div>' +
        heading('SOUND', '같은 소스여도, <b class="ed-title">사운드 완성도는 달라집니다</b>') +
        '<p class="ed-description"><strong>〈싱어게인2〉 방송 음악 작업 참여 엔지니어가</strong><br>음정·박자 보정은 타입과 옵션에 맞추고<br>전문 믹싱·마스터링으로 마무리합니다</p></section>'
    }
  }
  if (typeof module === 'object' && module.exports) module.exports = editorial
  global.WistiaEditorial = editorial
})(typeof window === 'object' ? window : globalThis)
