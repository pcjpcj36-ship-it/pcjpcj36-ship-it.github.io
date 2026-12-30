/* =========================================================
   JNTS 이메일 복사 안내 창 (PC 전용 모달) — 2026-12-30
   - PC(마우스: hover:hover + pointer:fine)에서 mailto: 링크 클릭을 가로채
     페이지 안 안내 창을 연다. 휴대폰(터치)은 기존 mailto: 그대로.
   - 외부 스크립트·쿠키·브라우저 저장소·서버 전송 없음.
   - JS가 꺼져 있으면 원래 mailto: 링크가 그대로 동작한다.
   ========================================================= */
(function () {
  'use strict';

  var ADDRESS = 'j-nets@naver.com';
  var NAVER_FORM = 'https://naver.me/FM9Ntmzq';
  var NAVER_NOTE = '네이버폼으로 연결됩니다. 평일 09:00~18:00에 순서대로 연락드립니다.';
  var NAVER_COPIED = '고른 구성을 복사했습니다. 문의 내용 칸에 붙여 넣어 주세요.';
  var FORM_TEMPLATE = '회사명:\n담당자:\n연락처:\n인원:\n문의 내용:';
  var RESET_MS = 2200;

  var overlay = null;
  var dialog = null;
  var closeBtn = null;
  var addrBtn = null;
  var bodyBtn = null;
  var naverBtn = null;
  var statusEl = null;
  var fallbackWrap = null;
  var fallbackArea = null;
  var fallbackHint = null;
  var mailLink = null;

  var lastTrigger = null;
  var copyMode = 'template';   /* 'template' | 'plan' */
  var planText = '';
  var prevOverflow = '';
  var addrTimer = null;
  var bodyTimer = null;
  var backdropDown = false;

  function isDesktopPointer() {
    try {
      return !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
    } catch (e) {
      return false;
    }
  }

  function make(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function build() {
    overlay = make('div', 'jnts-em-overlay');
    overlay.hidden = true;

    dialog = make('div', 'jnts-em-dialog');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'jnts-em-title');
    dialog.setAttribute('aria-describedby', 'jnts-em-desc');

    closeBtn = make('button', 'jnts-em-close', '\u00D7');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', '닫기');
    closeBtn.title = '닫기';

    /* #012: 네이버폼 ‘로그인 없이 문의하기’ 버튼을 안내 창 맨 위에 둔다.
       페이지에 네이버폼 버튼이 있는 경우에만(상담 페이지) 붙인다 — /partner/·/privacy/에는 없다. */
    if (document.querySelector('a[href^="https://naver.me/"]')) {
      var naverWrap = make('div', 'jnts-em-naver');
      naverBtn = make('a', 'jnts-em-btn jnts-em-btn--naver', '로그인 없이 문의하기');
      naverBtn.href = NAVER_FORM;
      naverBtn.target = '_blank';
      naverBtn.rel = 'noopener';
      var naverNote = make('p', 'jnts-em-naver-note', NAVER_NOTE);
      naverWrap.appendChild(naverBtn);
      naverWrap.appendChild(naverNote);
      dialog.appendChild(naverWrap);

      /* /plan/에서 열린 안내 창이면 고른 구성을 복사해 준다 (새 창은 링크가 연다) */
      naverBtn.addEventListener('click', function () {
        if (copyMode === 'plan' && planText) {
          copyPlain(planText, NAVER_COPIED);
        }
      });
    }

    var title = make('h2', 'jnts-em-title', '이메일로 문의하기');
    title.id = 'jnts-em-title';

    var desc = make('p', 'jnts-em-desc', '로그인하실 필요 없이 주소를 복사해 쓰시는 메일에서 보내 주세요.');
    desc.id = 'jnts-em-desc';

    var addr = make('p', 'jnts-em-addr', ADDRESS);

    var actions = make('div', 'jnts-em-actions');

    addrBtn = make('button', 'jnts-em-btn jnts-em-btn--primary', '주소 복사');
    addrBtn.type = 'button';

    bodyBtn = make('button', 'jnts-em-btn jnts-em-btn--ghost', '문의 양식 복사');
    bodyBtn.type = 'button';

    actions.appendChild(addrBtn);
    actions.appendChild(bodyBtn);

    fallbackWrap = make('div', 'jnts-em-fallback');
    fallbackWrap.hidden = true;
    fallbackArea = make('textarea');
    fallbackArea.id = 'jnts-em-fallback-text';
    fallbackArea.setAttribute('readonly', 'readonly');
    fallbackArea.setAttribute('aria-label', '복사할 내용');
    fallbackArea.rows = 5;
    fallbackHint = make('p', 'jnts-em-fallback-hint', '');
    fallbackWrap.appendChild(fallbackArea);
    fallbackWrap.appendChild(fallbackHint);

    statusEl = make('p', 'jnts-em-status', '');
    statusEl.setAttribute('role', 'status');
    statusEl.setAttribute('aria-live', 'polite');

    var tel = make('p', 'jnts-em-tel');
    tel.appendChild(document.createTextNode('빠른 상담은 '));
    var telLink = make('a', null, '1833-9732');
    telLink.href = 'tel:18339732';
    tel.appendChild(telLink);
    tel.appendChild(document.createTextNode(' (평일 09:00~18:00)'));

    var openP = make('p', 'jnts-em-open');
    mailLink = make('a', null, '메일 프로그램으로 열기');
    mailLink.href = 'mailto:' + ADDRESS;
    openP.appendChild(mailLink);

    dialog.appendChild(closeBtn);
    dialog.appendChild(title);
    dialog.appendChild(desc);
    dialog.appendChild(addr);
    dialog.appendChild(actions);
    dialog.appendChild(fallbackWrap);
    dialog.appendChild(statusEl);
    dialog.appendChild(tel);
    dialog.appendChild(openP);

    overlay.appendChild(dialog);
    document.body.appendChild(overlay);

    closeBtn.addEventListener('click', function () { closeModal(true); });

    addrBtn.addEventListener('click', function () {
      copyText(ADDRESS, 'addr', '주소를 복사했습니다. 쓰시는 메일로 보내 주세요.');
    });

    bodyBtn.addEventListener('click', function () {
      if (copyMode === 'plan') {
        copyText(planText, 'body', '고른 내용을 복사했습니다. 메일에 붙여 넣어 보내 주세요.');
      } else {
        copyText(FORM_TEMPLATE, 'body', '문의 양식을 복사했습니다. 메일에 붙여 넣어 빈칸을 채워 주세요.');
      }
    });

    /* "메일 프로그램으로 열기"는 원래 mailto: 주소 그대로 연다 */
    mailLink.addEventListener('click', function () {
      closeModal(true);
    });

    /* 바깥(배경) 클릭으로 닫기: 누르기 시작과 끝이 모두 배경일 때만 */
    overlay.addEventListener('mousedown', function (e) {
      backdropDown = (e.target === overlay);
    });
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay && backdropDown) closeModal(true);
      backdropDown = false;
    });
  }

  /* mailto:j-nets@naver.com?subject=...&body=... 에서 subject/body를 읽는다 */
  function parseMailto(href) {
    var out = { subject: '', body: null };
    if (!href) return out;
    var q = href.indexOf('?');
    if (q < 0) return out;
    var parts = href.slice(q + 1).split('&');
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i];
      if (!part) continue;
      var eq = part.indexOf('=');
      var rawKey = eq < 0 ? part : part.slice(0, eq);
      var rawVal = eq < 0 ? '' : part.slice(eq + 1);
      try {
        var key = decodeURIComponent(rawKey.replace(/\+/g, ' '));
        var val = decodeURIComponent(rawVal.replace(/\+/g, ' '));
        if (key === 'subject') out.subject = val;
        else if (key === 'body') out.body = val;
      } catch (e) { /* 잘못된 인코딩은 건너뛴다 */ }
    }
    return out;
  }

  function clearTimers() {
    if (addrTimer) { clearTimeout(addrTimer); addrTimer = null; }
    if (bodyTimer) { clearTimeout(bodyTimer); bodyTimer = null; }
  }

  function resetButtons() {
    clearTimers();
    addrBtn.textContent = '주소 복사';
    addrBtn.classList.remove('is-done');
    bodyBtn.textContent = (copyMode === 'plan') ? '고른 내용 복사' : '문의 양식 복사';
    bodyBtn.classList.remove('is-done');
  }

  function clearFallback() {
    if (!fallbackWrap) return;
    fallbackWrap.hidden = true;
    fallbackArea.value = '';
    fallbackHint.textContent = '';
  }

  function showFallback(text) {
    fallbackWrap.hidden = false;
    fallbackArea.value = text;
    try { fallbackArea.focus({ preventScroll: true }); } catch (e) { fallbackArea.focus(); }
    try { fallbackArea.select(); } catch (e) {}
    try { fallbackArea.setSelectionRange(0, text.length); } catch (e) {}
  }

  function showDone(which, message) {
    var btn = (which === 'addr') ? addrBtn : bodyBtn;
    var isPlan = (copyMode === 'plan');
    btn.textContent = '복사했습니다';
    btn.classList.add('is-done');
    statusEl.textContent = message;
    if (which === 'addr') {
      if (addrTimer) clearTimeout(addrTimer);
      addrTimer = setTimeout(function () {
        addrBtn.textContent = '주소 복사';
        addrBtn.classList.remove('is-done');
        addrTimer = null;
      }, RESET_MS);
    } else {
      if (bodyTimer) clearTimeout(bodyTimer);
      bodyTimer = setTimeout(function () {
        bodyBtn.textContent = isPlan ? '고른 내용 복사' : '문의 양식 복사';
        bodyBtn.classList.remove('is-done');
        bodyTimer = null;
      }, RESET_MS);
    }
  }

  function fallbackCopy(text, which, message) {
    clearFallback();
    showFallback(text);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    if (ok) {
      clearFallback();
      showDone(which, message);
    } else {
      /* 자동 복사가 막히면 글자를 선택해 둔 채로 보여 주어 직접 복사하게 한다 */
      try { fallbackArea.focus({ preventScroll: true }); fallbackArea.select(); } catch (e) {}
      fallbackHint.textContent = '자동 복사가 막혀 있어요. 위에 선택된 글을 Ctrl+C(맥은 ⌘C)로 복사해 주세요.';
      statusEl.textContent = '복사할 내용을 선택해 두었습니다. Ctrl+C(⌘C)로 복사해 주세요.';
    }
  }

  /* 버튼 라벨을 바꾸지 않고 상태 문구만 보여 주는 복사 (모달 맨 위 네이버폼 버튼용) */
  function copyPlain(text, message) {
    clearFallback();
    function ok() { statusEl.textContent = message; }
    function fallback() {
      showFallback(text);
      var copied = false;
      try { copied = document.execCommand('copy'); } catch (e) { copied = false; }
      if (copied) {
        clearFallback();
        ok();
      } else {
        fallbackHint.textContent = '자동 복사가 막혀 있어요. 위에 선택된 글을 Ctrl+C(맥은 ⌘C)로 복사해 주세요.';
        statusEl.textContent = '복사할 내용을 선택해 두었습니다. Ctrl+C(⌘C)로 복사해 주세요.';
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        navigator.clipboard.writeText(text).then(ok, fallback);
      } catch (e) {
        fallback();
      }
    } else {
      fallback();
    }
  }

  function copyText(text, which, message) {
    clearFallback();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        navigator.clipboard.writeText(text).then(function () {
          showDone(which, message);
        }, function () {
          fallbackCopy(text, which, message);
        });
      } catch (e) {
        fallbackCopy(text, which, message);
      }
    } else {
      fallbackCopy(text, which, message);
    }
  }

  function openModal(trigger, href) {
    if (!overlay) build();
    lastTrigger = trigger || null;

    var parsed = parseMailto(href);
    if (parsed.body !== null && parsed.body.replace(/\s+/g, '') !== '') {
      copyMode = 'plan';
      planText = parsed.body;
    } else {
      copyMode = 'template';
      planText = '';
    }

    resetButtons();
    clearFallback();
    statusEl.textContent = '';

    mailLink.setAttribute('href', href || ('mailto:' + ADDRESS));

    prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';

    overlay.hidden = false;
    try { addrBtn.focus({ preventScroll: true }); } catch (e) { addrBtn.focus(); }
  }

  function closeModal(restoreFocus) {
    if (!overlay || overlay.hidden) return;
    overlay.hidden = true;
    document.documentElement.style.overflow = prevOverflow;
    clearTimers();
    clearFallback();
    statusEl.textContent = '';

    var trigger = lastTrigger;
    lastTrigger = null;
    if (restoreFocus !== false && trigger && document.contains(trigger)) {
      try { trigger.focus({ preventScroll: true }); } catch (e) { trigger.focus(); }
    }
  }

  function focusable() {
    if (!dialog) return [];
    var nodes = dialog.querySelectorAll('button, a[href], textarea, input, select, [tabindex]');
    var list = [];
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.disabled) continue;
      if (n.getAttribute('tabindex') === '-1') continue;
      if (n.hidden) continue;
      if (n.closest && n.closest('[hidden]')) continue;
      if (n.getClientRects().length === 0) continue;
      list.push(n);
    }
    return list;
  }

  function onKeydown(e) {
    if (!overlay || overlay.hidden) return;

    if (e.key === 'Escape' || e.key === 'Esc') {
      e.preventDefault();
      closeModal(true);
      return;
    }

    if (e.key === 'Tab') {
      var list = focusable();
      if (!list.length) {
        e.preventDefault();
        try { dialog.focus(); } catch (err) {}
        return;
      }
      var first = list[0];
      var last = list[list.length - 1];
      var active = document.activeElement;
      if (e.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (active === last || !dialog.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    }
  }

  function onClick(e) {
    if (e.defaultPrevented) return;
    if (e.button !== undefined && e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    var target = e.target;
    if (!target || !target.closest) return;

    /* 안내 창 안의 링크(메일 프로그램으로 열기 등)는 그대로 동작 */
    if (overlay && overlay.contains(target)) return;
    if (overlay && !overlay.hidden) return;

    var link = target.closest('a[href^="mailto:"]');
    if (!link) return;

    /* 휴대폰(터치 환경)에서는 기존처럼 메일 앱을 바로 연다 */
    if (!isDesktopPointer()) return;

    e.preventDefault();
    openModal(link, link.getAttribute('href') || link.href);
  }

  function init() {
    document.addEventListener('click', onClick, false);
    document.addEventListener('keydown', onKeydown, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
