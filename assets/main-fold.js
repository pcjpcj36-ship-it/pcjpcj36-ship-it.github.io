/* =========================================================
   #020 메인(휴대폰 ≤640px) 단축용 접기 · 더 보기 (2026-12-30)
   - 스크립트가 꺼져 있으면 HTML의 <details open> 그대로 모두 보인다.
   - 업종별 카드 4개: 휴대폰에서만 항목 목록을 접고, '자세히 보기 →'로 펼친다.
   - 자주 묻는 질문: 휴대폰에서만 처음 5개만 보이고, '질문 더 보기'로 나머지를 펼친다.
   - PC(>640px)에서는 아무것도 접지 않는다(기존 화면 그대로).
   - 저장소 · 쿠키 · 외부 요청 없음. 페이지의 .ind-fold · #faq-list 구조만 읽는다.
   ========================================================= */
(function () {
  'use strict';

  var mobileQuery = window.matchMedia ? window.matchMedia('(max-width:640px)') : null;
  function isMobile() {
    return mobileQuery ? mobileQuery.matches : window.innerWidth <= 640;
  }

  /* 1) 업종별 카드 접기 (휴대폰에서만) */
  var indFolds = document.querySelectorAll('.ind-fold');
  function syncInd() {
    for (var i = 0; i < indFolds.length; i++) indFolds[i].open = !isMobile();
  }

  /* 2) 자주 묻는 질문: 휴대폰에서만 처음 5개 + '질문 더 보기' */
  var FAQ_LIMIT = 5;
  var faq = document.getElementById('faq-list');
  var items = [];
  var btn = null;
  var expanded = false;

  if (faq) {
    for (var j = 0; j < faq.children.length; j++) {
      if (faq.children[j].tagName === 'DETAILS') items.push(faq.children[j]);
    }
    if (items.length > FAQ_LIMIT) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'faq-toggle';
      btn.className = 'faq-toggle';
      btn.setAttribute('aria-controls', 'faq-list');
      btn.hidden = true;
      btn.addEventListener('click', function () {
        expanded = !expanded;
        applyFaq();
      });
      faq.parentNode.insertBefore(btn, faq.nextSibling);
    } else {
      items = [];
    }
  }

  function applyFaq() {
    if (!btn) return;
    var mobile = isMobile();
    btn.hidden = !mobile;
    btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    btn.textContent = expanded ? '질문 접기' : '질문 더 보기';
    for (var k = 0; k < items.length; k++) {
      items[k].hidden = mobile && !expanded && k >= FAQ_LIMIT;
    }
  }

  function syncFaq() {
    expanded = false;
    applyFaq();
  }

  syncInd();
  applyFaq();

  if (mobileQuery) {
    var onChange = function () { syncInd(); syncFaq(); };
    if (mobileQuery.addEventListener) mobileQuery.addEventListener('change', onChange);
    else if (mobileQuery.addListener) mobileQuery.addListener(onChange);
  }
})();
