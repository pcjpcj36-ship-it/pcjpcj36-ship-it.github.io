/* =========================================================
   JNTS 화면 따라다니는 문의 버튼 (#016, 2026-12-30)
   - 휴대폰(≤640px): 화면 맨 아래 고정 띠 — "전화 상담" + "문의하기"
   - PC(>640px): 오른쪽 아래 작은 고정 버튼 2개 — "1833-9732" + "문의하기"
   - 보여야 할 때: 본문 상담 버튼(.hero-actions·.diag-actions·.cta-actions·
     .article-cta·.res-actions)·연락처 섹션(.contact)·회사 정보(footer)가 화면에
     없을 때. /plan/은 질문(#questions)·결과(#result) 화면에서는 숨긴다.
   - #018(2026-12-30): 메인의 혜택 코너(.benefit-actions)·비교표 예시(.compare-actions)·
     자주 묻는 질문(.faq-actions) 버튼이 보일 때도 숨긴다(버튼 위에 겹쳐 보이지 않게).
   - PC 이메일 안내 창(.jnts-em-overlay)이 열려 있으면 숨긴다.
   - #019(2026-12-30): 버튼식 상담 도우미 창이 열려 있으면(body.jnts-faq-open 또는
     .jnts-faq-overlay 표시 중) 숨긴다. 상담 도우미는 'jnts:sticky-refresh' 이벤트로
     이 스크립트의 update()를 바로 다시 돌린다.
   - 숨김 중에는 aria-hidden="true" + inert + tabindex="-1" 로 키보드 선택 불가.
   - #047(2027-01-01): 업무시간 외에는 첫 버튼이 "기본 점검"(/help/#check), 둘째 버튼이 "문의 남기기"로 바뀐다.
    업무시간(한국 시간 평일 09:00~18:00, 공휴일 제외) 판정은 assets/biz-hours.js 가
    window.JNTS_BIZ_HOURS.isAfterHours 로 알려 준다. 없으면 업무시간처럼(전화 상담) 동작한다.
  - JS가 꺼져 있으면 이 스크립트가 돌지 않아 띠 자체가 없다.
   - 외부 스크립트·쿠키·브라우저 저장소·방문 기록 수집 없음.
   ========================================================= */
(function () {
  'use strict';

  var TEL_HREF = 'tel:18339732';
  var NAVER_HREF = 'https://naver.me/FM9Ntmzq';
  var CHECK_HREF = '/help/#check';
  var BAR_ID = 'jnts-sticky-cta';

  function isAfterHours() {
    return !!(window.JNTS_BIZ_HOURS && window.JNTS_BIZ_HOURS.isAfterHours);
  }

  /* 본문에서 이것들이 화면에 걸쳐 있으면 따라다니는 버튼을 숨긴다 */
  var HIDE_SELECTOR = [
    '.hero-actions', '.diag-actions', '.cta-actions', '.article-cta', '.res-actions',
    '.benefit-actions', '.compare-actions', '.faq-actions',
    '.contact-actions', '.submit-actions', '.contact',
    '.care-actions', '.care-sub', '.sym-actions',
    '#questions', '#quiz', '#result'
  ].join(',');

  var bar = null;
  var callBtn = null;
  var naverBtn = null;
  var hideEls = [];
  var footerEl = null;
  var footerVisible = false;
  var observedReady = false;
  var shown = false;

  function make(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function build() {
    bar = make('div', 'jnts-sticky');
    bar.id = BAR_ID;
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', '빠른 상담');

    var after = isAfterHours();
    callBtn = make('a', 'jnts-sticky__btn jnts-sticky__call');
    if (after) {
      /* #047 업무시간 외: 전화 대신 기본 점검으로 안내 */
      callBtn.href = CHECK_HREF;
      callBtn.classList.add('jnts-sticky__check');
      callBtn.appendChild(make('span', '', '기본 점검'));
      callBtn.setAttribute('aria-label', '기본 점검 — 방문 전 5분 점검 보기');
    } else {
      callBtn.href = TEL_HREF;
      callBtn.appendChild(make('span', 'jnts-sticky__lbl-m', '전화 상담'));
      callBtn.appendChild(make('span', 'jnts-sticky__lbl-pc', '1833-9732'));
    }

    naverBtn = make('a', 'jnts-sticky__btn jnts-sticky__naver', after ? '문의 남기기' : '문의하기');
    naverBtn.href = NAVER_HREF;
    naverBtn.target = '_blank';
    naverBtn.rel = 'noopener';

    bar.appendChild(callBtn);
    bar.appendChild(naverBtn);

    /* 처음에는 숨김 상태: 키보드로도 닿지 않게 */
    bar.setAttribute('aria-hidden', 'true');
    bar.setAttribute('inert', '');
    callBtn.setAttribute('tabindex', '-1');
    naverBtn.setAttribute('tabindex', '-1');

    document.body.appendChild(bar);
    bar.classList.add('is-ready');
    document.body.classList.add('jnts-sticky-on');
  }

  function setShown(next) {
    if (!bar || next === shown) return;
    shown = next;
    if (next) {
      bar.classList.add('is-shown');
      bar.removeAttribute('aria-hidden');
      bar.removeAttribute('inert');
      callBtn.removeAttribute('tabindex');
      naverBtn.removeAttribute('tabindex');
    } else {
      bar.classList.remove('is-shown');
      bar.setAttribute('aria-hidden', 'true');
      bar.setAttribute('inert', '');
      callBtn.setAttribute('tabindex', '-1');
      naverBtn.setAttribute('tabindex', '-1');
    }
  }

  function isModalOpen() {
    var nodes = document.querySelectorAll('.jnts-em-overlay, .jnts-em-backdrop');
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.hidden) continue;
      if (n.getAttribute('aria-hidden') === 'true') continue;
      if (!n.getClientRects || n.getClientRects().length === 0) continue;
      return true;
    }
    return false;
  }

  /* #019: 버튼식 상담 도우미 창이 열려 있는지 */
  function isFaqOpen() {
    if (document.body && document.body.classList && document.body.classList.contains('jnts-faq-open')) return true;
    var ov = document.querySelector('.jnts-faq-overlay');
    return !!(ov && !ov.hidden && ov.getAttribute('aria-hidden') !== 'true');
  }

  function anyHideVisible() {
    for (var i = 0; i < hideEls.length; i++) {
      if (hideEls[i]._jntsStickyVisible) return true;
    }
    return false;
  }

  function update() {
    if (!bar || !observedReady) return;
    var show = !anyHideVisible() && !footerVisible && !isModalOpen() && !isFaqOpen();
    setShown(show);
  }

  function collect() {
    hideEls = [];
    var nodes = document.querySelectorAll(HIDE_SELECTOR);
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n === bar || (bar && bar.contains(n))) continue;
      hideEls.push(n);
    }
    footerEl = document.querySelector('footer.site-footer') || document.querySelector('footer');
  }

  /* ---------- 보이는지 확인: IntersectionObserver 우선, 없으면 스크롤 계산 ---------- */
  function setupObserver() {
    if (!('IntersectionObserver' in window)) {
      setupFallback();
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        var e = entries[i];
        if (e.target === footerEl) footerVisible = e.isIntersecting;
        else e.target._jntsStickyVisible = e.isIntersecting;
      }
      if (!observedReady) observedReady = true;
      update();
    }, { threshold: 0, rootMargin: '0px' });

    for (var i = 0; i < hideEls.length; i++) io.observe(hideEls[i]);
    if (footerEl) io.observe(footerEl);
  }

  function rectVisible(el) {
    if (!el || !el.getClientRects) return false;
    if (el.getClientRects().length === 0) return false;
    var r = el.getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight || 0;
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < vh;
  }

  function setupFallback() {
    var ticking = false;
    function recalc() {
      ticking = false;
      for (var i = 0; i < hideEls.length; i++) {
        hideEls[i]._jntsStickyVisible = rectVisible(hideEls[i]);
      }
      footerVisible = footerEl ? rectVisible(footerEl) : false;
      observedReady = true;
      update();
    }
    function schedule() {
      if (ticking) return;
      ticking = true;
      if (window.requestAnimationFrame) window.requestAnimationFrame(recalc);
      else setTimeout(recalc, 50);
    }
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    recalc();
  }

  /* ---------- PC 이메일 안내 창 열림·닫힘, /plan/ 결과 표시 변화 감지 ---------- */
  function isRelevant(node) {
    if (!node || node.nodeType !== 1) return false;
    if (node === document.body) return true;
    if (node.classList &&
        (node.classList.contains('jnts-em-overlay') || node.classList.contains('jnts-em-backdrop') ||
         node.classList.contains('jnts-faq-overlay') || node.classList.contains('jnts-faq-open'))) {
      return true;
    }
    if (node.id === 'result' || node.id === 'quiz' || node.id === 'questions') return true;
    return false;
  }

  function hasRelevantInside(node) {
    if (!node || node.nodeType !== 1 || !node.querySelector) return false;
    return !!node.querySelector('.jnts-em-overlay, .jnts-em-backdrop, .jnts-faq-overlay, #result, #quiz, #questions');
  }

  function setupMutation() {
    if (!('MutationObserver' in window)) return;
    var mo = new MutationObserver(function (records) {
      for (var i = 0; i < records.length; i++) {
        var r = records[i];
        if (r.type === 'attributes') {
          if (isRelevant(r.target)) { update(); return; }
        } else if (r.type === 'childList') {
          var j, n;
          for (j = 0; j < r.addedNodes.length; j++) {
            n = r.addedNodes[j];
            if (isRelevant(n) || hasRelevantInside(n)) { update(); return; }
          }
          for (j = 0; j < r.removedNodes.length; j++) {
            n = r.removedNodes[j];
            if (isRelevant(n) || hasRelevantInside(n)) { update(); return; }
          }
        }
      }
    });
    mo.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['hidden', 'class', 'style', 'aria-hidden']
    });
  }

  function init() {
    if (document.getElementById(BAR_ID)) return;
    document.addEventListener('jnts:sticky-refresh', update);
    build();
    collect();
    setupObserver();
    setupMutation();
    update();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
