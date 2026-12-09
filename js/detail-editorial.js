/* Presentation only. Prices, audio and booking remain in their existing modules. */
(function (global) {
  'use strict'
  // 2026-11-19 지훈 시안 4: POINT 표시는 전부 손글씨 ‘Point 1.’ 가운데 정렬 (POINT 01~06 같은 모양)
  // 2026-11-19 지훈: Point 1 시안 2 — 가사마다 디렉터 한마디로 잘될 때까지 반복 → 이어 붙여 완성 음원
  // 2026-11-20 지훈 하단 시안 2(다이어리): Point 손글씨 → 번호 알약(01), 제목은 검정 한 줄 + 로즈 한 줄. 영어 소제목은 쓰지 않는다
  const pointLabel = point => '<span class="ed-point ed-point-pill" aria-label="' + point + '">' + String(Number(point.replace(/\D/g, ''))).padStart(2, '0') + '</span>'
  const heading = (eyebrow, title, copy = '') => {
    const point = eyebrow.split(' · ')[1]
    const styledTitle = point ? title.replace(/(<\/span>)?([^<>]+)$/, '$1<b class="ed-title">$2</b>') : title
    // 2026-11-19 지훈: 영어 소제목(VOCAL TUNING 등)은 쓰지 않는다
    return '<header class="ed-heading" data-svg-title="off">' + (point ? pointLabel(point) : '') + '<h2>' + styledTitle + '</h2>' + (copy ? '<p class="ed-description">' + copy + '</p>' : '') + '</header>'
  }
  // 2026-12-06 지훈: 03번 '한 마디씩' = 인생네컷 만화(위스티아 녹음실, 여자 엔지니어). 그림은 Figma AI로 그림, 대사는 지훈 대본
  const comicStrip = () => {
    const caps = ['녹음 당일, 두근두근', '한 마디씩 디렉팅', '어려운 마디는 될 때까지', '하나로 이어 듣는 순간']
    const alts = ['녹음실에서 엔지니어가 "첫 마디부터 불러볼게요"라고 하자 신부가 "네!"라고 답하는 장면',
      '노래하는 신부에게 엔지니어가 "\'사랑해\' 발음을 조금 더 살려볼까요?", 신부 "네!", 엔지니어 "좋아요! 다음 마디 갈게요"',
      '엔지니어가 엄지를 들며 "여기는 고음이라, 잘 나올 때까지 반복해볼게요!", 신부 속마음 "계속 다시 할 수 있어서 다행이야…"',
      '엔지니어가 "오늘 부른 걸 하나로 이어서 들어볼게요"라고 하자 신부가 "와! 나눠서 불렀는데 진짜 하나가 됐네요!!"라며 감동하는 장면']
    return '<div class="mf-comic">' + caps.map((c, i) => '<figure><img src="/assets/img/comic/rec-' + (i + 1) + '-720.webp" srcset="/assets/img/comic/rec-' + (i + 1) + '-480.webp 480w, /assets/img/comic/rec-' + (i + 1) + '-720.webp 720w" sizes="(min-width:780px) 400px, 80vw" width="720" height="720" alt="' + alts[i] + '" loading="lazy" decoding="async"><figcaption><b>' + (i + 1) + '</b>' + c + '</figcaption></figure>').join('') +
      '<p class="mf-comic-ft"><b>WISTIA</b><span>우리의 축가 녹음 ♡</span></p></div>'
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
        '<div class="ed-madi"><header class="ed-heading" data-svg-title="off">' + pointLabel(point) + '<h2><span>노래 못하는데, 괜찮을까요?</span><b class="ed-title">한 마디씩 끊어서 불러서 괜찮아요!</b></h2></header>' +
        comicStrip() +
        '</div></section>'
    },
    // 2026-12-06 지훈: 녹음 시간 칸 = 짙은 자주 바탕 + 큰 숫자 120분(시안 A)
    time(point = 'POINT 01') {
      return '<section class="arc-point ed-section ed-time mf-time" id="arcTime" data-svg-title="off">' + this.head(point, '노래 한 곡에', '120분을 드려요') +
        '<p class="mf-time-big" role="img" aria-label="기본 녹음 시간 120분">120<small>분</small></p>' +
        '<p class="mf-time-cap">어려운 구간은 <b>마음에 들 때까지</b> 다시 불러요<br>시간에 쫓기지 않아도 괜찮아요</p></section>'
    },
    photoRecommendations() {
      const entries = [
        ['voice', '녹음 전에 가사지를 내려다보는 모습', '노래에 자신이 없는 분'],
        ['booking', '휴대폰을 보며 축가 섭외를 고민하는 모습', '친구 부탁·가수 섭외가 부담스러운 분'],
        ['song', '녹음실에서 디렉터와 부를 곡을 살펴보는 모습', '부르고 싶은 곡이 어려운 분'],
        ['live', '본식 무대에서 마이크를 들고 숨을 고르는 모습', '본식 라이브·컨디션이 걱정인 분']
      ]
      return '<section class="home-photo-recommendations" id="homePhotoRecommendations" data-svg-title="off" aria-labelledby="homeRecommendationsTitle">' +
        '<header><span class="home-photo-point" aria-hidden="true">02</span><h2 id="homeRecommendationsTitle">이런 분께 <strong>추천드립니다</strong></h2></header>' +
        '<ul>' + entries.map(([photo, alt, text]) => '<li><img src="/assets/img/home-recommendations/' + photo + '.jpg" width="640" height="640" alt="' + alt + '" loading="lazy" decoding="async"><p>' + text + '</p></li>').join('') +
        '</ul></section>'
    },
    recording({ home = false } = {}) {
      return (home ? this.photoRecommendations() : this.worries()) + this.time() + this.takes('POINT 02')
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
      // 2026-12-06 지훈: 음정·박자 칸 — 질문을 가장 크게, '네! 음정·박자 다 맡겨 주세요' + 작은 한 줄 '발음 하나하나 수작업으로 보정해 드려요'
      return heading('VOCAL TUNING · POINT 04', '<b class="ed-title mf-tq">음치여도 괜찮을까요?</b><span class="mf-ta"><em>네!</em> 음정·박자 다 맡겨 주세요</span>',
        '<span class="mf-tune-s">발음 하나하나 수작업으로 보정해 드려요</span>')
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
