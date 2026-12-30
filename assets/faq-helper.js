/* =========================================================
   JNTS 버튼식 상담 도우미 (#019, 2026-12-30)
   - 여는 버튼 "무엇이 궁금하세요?" — #016 따라다니는 버튼(sticky-cta)과
     같은 때에 나타나고 숨는다(고정 띠/버튼이 보일 때만). 저절로 열리지 않는다.
   - 창 제목 "상담 도우미" — 준비된 질문 8개를 누르면 준비된 답을 바로 보여 준다.
   - 답 아래: 관련 페이지 링크 1개 + "전화 상담" + "문의하기" + "다른 질문 보기".
   - AI 챗봇·외부 채팅·글 입력칸 없음. 누른 내용을 저장·전송하지 않는다.
   - 외부 스크립트·쿠키·브라우저 저장소·방문 기록 수집 없음. 사이트 로컬 정적 파일.
   - JS가 꺼져 있으면 이 스크립트가 돌지 않아 버튼도 창도 없다.
   - 질문과 답은 바로 아래 FAQ_DATA 한 곳에서 고치면 된다.
   ========================================================= */
(function () {
  'use strict';

  var TEL_HREF = 'tel:18339732';
  var NAVER_HREF = 'https://naver.me/FM9Ntmzq';
  var STICKY_ID = 'jnts-sticky-cta';
  var OPEN_CLASS = 'jnts-faq-open';
  var REFRESH_EVENT = 'jnts:sticky-refresh';

  var TITLE_TEXT = '상담 도우미';
  var LAUNCH_TEXT = '무엇이 궁금하세요?';
  var INTRO_TEXT = '궁금한 것을 눌러 주세요. 준비된 답을 바로 보여 드립니다.';
  var FOOT_TEXT = '여기에 없는 내용은 문의하기로 남겨 주세요. 평일 09:00~18:00에 순서대로 연락드립니다.';
  var BACK_TEXT = '다른 질문 보기';
  var CALL_TEXT = '전화 상담';
  var NAVER_TEXT = '문의하기';

  /* =====================================================
     질문 8개와 답 데이터 — 이 목록만 고치면 됩니다.
     q      : 질문 버튼에 보이는 말
     a      : 답 문구
     href   : 관련 페이지 링크 1개 ('#'으로 시작하면 메인 페이지 안 주소로,
              서브 페이지에서는 자동으로 '/#...' 로 연결된다)
     label  : 링크에 보이는 말
     ===================================================== */
  var FAQ_DATA = [
    {
      q: '통신비가 적당한지 궁금해요',
      a: '통신비 청구서 한 장이면 무료로 봐 드립니다. 지금 요금과 바꿀 요금을 한 장으로 비교해 드리고, 줄일 곳이 없으면 그대로 쓰시라고 안내합니다.',
      href: '#diagnosis',
      label: '무료 점검 안내 보기'
    },
    {
      q: '약정이 남았는데 바꿀 수 있나요?',
      a: '바꿀 수 있지만 위약금이 생길 수 있습니다. 남은 기간과 위약금, 한 달 요금 차이를 함께 비교해 보고 정하시는 것이 좋습니다.',
      href: '/guide/contract-change/',
      label: '약정 변경 가이드 보기'
    },
    {
      q: '사무실을 이사해요',
      a: '이사 2주 전에 새 주소에 설치할 수 있는지부터 확인하는 것이 좋습니다. 쓰시던 번호를 유지할 수 있는지도 미리 확인해 드립니다.',
      href: '/guide/office-move/',
      label: '사무실 이사 가이드 보기'
    },
    {
      q: '새로 문을 열어요',
      a: '계약할 주소에 인터넷이 들어오는지 먼저 확인하세요. 인원과 전화기 수를 알려 주시면 맞는 구성을 안내해 드립니다.',
      href: '/guide/office-open-checklist/',
      label: '개업 준비 순서 가이드 보기'
    },
    {
      q: '쓰던 전화번호를 그대로 쓸 수 있나요?',
      a: '대부분 그대로 쓸 수 있지만 지역이 바뀌면 제한이 있을 수 있어 먼저 확인해 드립니다.',
      href: '/phones/',
      label: '기업용 전화기 안내 보기'
    },
    {
      q: '와이파이가 잘 안 터져요',
      a: '사무실 평면도와 안 터지는 곳을 확인해 와이파이 장비의 위치와 수를 제안해 드립니다.',
      href: '#services',
      label: '인터넷·와이파이 안내 보기'
    },
    {
      q: '백신이나 방화벽이 필요한가요?',
      a: '고객 정보나 중요한 문서를 다루는 사무실이라면 PC 백신과 방화벽을 함께 살펴보시길 권합니다. 인원수에 맞는 구성을 안내해 드립니다.',
      href: '#solutions',
      label: 'PC 보안·방화벽 안내 보기'
    },
    {
      q: '상담은 무료인가요? 지방도 되나요?',
      a: '상담은 무료이고, 전국에서 방문 미팅과 설치가 가능합니다. 상담 시간은 평일 09:00~18:00입니다.',
      href: '#contact',
      label: '상담 안내 보기'
    }
  ];

  var launcher = null;
  var overlay = null;
  var dialog = null;
  var closeBtn = null;
  var bodyEl = null;
  var listView = null;
  var answerView = null;
  var questionList = [];
  var aqEl = null;
  var atextEl = null;
  var alinkEl = null;
  var backBtn = null;

  var launcherShown = false;
  var isOpenFlag = false;
  var lastIndex = -1;
  var prevOverflow = '';
  var backdropDown = false;
  var barObserver = null;
  var observedBar = null;

  function make(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  /* ---------- 여는 버튼 ---------- */
  function buildLauncher() {
    launcher = make('button', 'jnts-faq-launch', LAUNCH_TEXT);
    launcher.type = 'button';
    launcher.setAttribute('aria-haspopup', 'dialog');
    launcher.setAttribute('aria-controls', 'jnts-faq-dialog');
    launcher.setAttribute('aria-hidden', 'true');
    launcher.setAttribute('inert', '');
    launcher.setAttribute('tabindex', '-1');
    launcher.addEventListener('click', function () { openDialog(); });
    document.body.appendChild(launcher);
  }

  /* ---------- 창 ---------- */
  function buildDialog() {
    overlay = make('div', 'jnts-faq-overlay');
    overlay.hidden = true;

    dialog = make('div', 'jnts-faq-dialog');
    dialog.id = 'jnts-faq-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'jnts-faq-title');
    dialog.setAttribute('tabindex', '-1');

    var head = make('div', 'jnts-faq-head');
    var title = make('h2', 'jnts-faq-title', TITLE_TEXT);
    title.id = 'jnts-faq-title';
    closeBtn = make('button', 'jnts-faq-close', '\u00D7');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', '닫기');
    closeBtn.title = '닫기';
    head.appendChild(title);
    head.appendChild(closeBtn);

    bodyEl = make('div', 'jnts-faq-body');

    /* 질문 목록 화면 */
    listView = make('div', 'jnts-faq-view jnts-faq-view--list');
    var intro = make('p', 'jnts-faq-intro', INTRO_TEXT);
    var ul = make('ul', 'jnts-faq-list');
    questionList = [];
    for (var i = 0; i < FAQ_DATA.length; i++) {
      (function (idx) {
        var li = make('li');
        var btn = make('button', 'jnts-faq-q');
        btn.type = 'button';
        btn.appendChild(make('span', 'jnts-faq-qtext', FAQ_DATA[idx].q));
        var arrow = make('span', 'jnts-faq-arrow', '\u203A');
        arrow.setAttribute('aria-hidden', 'true');
        btn.appendChild(arrow);
        btn.addEventListener('click', function () { showAnswer(idx); });
        li.appendChild(btn);
        ul.appendChild(li);
        questionList.push(btn);
      })(i);
    }
    listView.appendChild(intro);
    listView.appendChild(ul);

    /* 답 화면 */
    answerView = make('div', 'jnts-faq-view jnts-faq-view--answer');
    answerView.hidden = true;

    aqEl = make('p', 'jnts-faq-aq');
    aqEl.id = 'jnts-faq-aq';
    aqEl.setAttribute('tabindex', '-1');

    var answerBox = make('div', 'jnts-faq-answer');
    atextEl = make('p', 'jnts-faq-atext', '');
    alinkEl = make('a', 'jnts-faq-link');
    alinkEl.href = '#';
    alinkEl.addEventListener('click', function () { closeDialog(false); });
    answerBox.appendChild(atextEl);
    answerBox.appendChild(alinkEl);

    var actions = make('div', 'jnts-faq-actions');
    var callA = make('a', 'jnts-faq-btn jnts-faq-btn--call', CALL_TEXT);
    callA.href = TEL_HREF;
    var naverA = make('a', 'jnts-faq-btn jnts-faq-btn--naver', NAVER_TEXT);
    naverA.href = NAVER_HREF;
    naverA.target = '_blank';
    naverA.rel = 'noopener';
    actions.appendChild(callA);
    actions.appendChild(naverA);

    backBtn = make('button', 'jnts-faq-back', BACK_TEXT);
    backBtn.type = 'button';
    backBtn.addEventListener('click', function () {
      showListView(lastIndex);
    });

    answerView.appendChild(aqEl);
    answerView.appendChild(answerBox);
    answerView.appendChild(actions);
    answerView.appendChild(backBtn);

    bodyEl.appendChild(listView);
    bodyEl.appendChild(answerView);

    var foot = make('p', 'jnts-faq-foot', FOOT_TEXT);

    dialog.appendChild(head);
    dialog.appendChild(bodyEl);
    dialog.appendChild(foot);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);

    closeBtn.addEventListener('click', function () { closeDialog(true); });

    /* 바깥(배경) 클릭으로 닫기: 누르기 시작과 끝이 모두 배경일 때만 */
    overlay.addEventListener('mousedown', function (e) {
      backdropDown = (e.target === overlay);
    });
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay && backdropDown) closeDialog(true);
      backdropDown = false;
    });
  }

  /* '#'으로 시작하는 주소는 메인 페이지 안 주소라서 서브 페이지에서는 '/' 기준으로 바꾼다 */
  function resolveHref(href) {
    if (!href) return '#';
    if (href.charAt(0) !== '#') return href;
    var path = location.pathname || '/';
    if (path === '/' || path === '/index.html') return href;
    return '/' + href;
  }

  function showAnswer(idx) {
    var item = FAQ_DATA[idx];
    if (!item) return;
    lastIndex = idx;
    aqEl.textContent = item.q;
    atextEl.textContent = item.a;
    while (alinkEl.firstChild) alinkEl.removeChild(alinkEl.firstChild);
    alinkEl.appendChild(document.createTextNode(item.label + ' '));
    var arrow = make('span', 'jnts-faq-arrow', '\u2192');
    arrow.setAttribute('aria-hidden', 'true');
    alinkEl.appendChild(arrow);
    alinkEl.setAttribute('href', resolveHref(item.href));
    listView.hidden = true;
    answerView.hidden = false;
    if (bodyEl) bodyEl.scrollTop = 0;
    try { aqEl.focus({ preventScroll: true }); } catch (e) { aqEl.focus(); }
  }

  function showListView(focusIdx) {
    answerView.hidden = true;
    listView.hidden = false;
    if (bodyEl) bodyEl.scrollTop = 0;
    if (typeof focusIdx === 'number' && questionList[focusIdx]) {
      try { questionList[focusIdx].focus({ preventScroll: true }); } catch (e) { questionList[focusIdx].focus(); }
    }
  }

  /* ---------- 따라다니는 버튼(#016)과 보임/숨김 연동 ---------- */
  function stickyShown() {
    var bar = document.getElementById(STICKY_ID);
    return !!(bar && bar.classList.contains('is-shown'));
  }

  function syncLauncher() {
    if (!launcher) return;
    var show = !isOpenFlag && stickyShown();
    if (show === launcherShown) return;
    launcherShown = show;
    if (show) {
      launcher.classList.add('is-shown');
      launcher.removeAttribute('aria-hidden');
      launcher.removeAttribute('inert');
      launcher.removeAttribute('tabindex');
    } else {
      launcher.classList.remove('is-shown');
      launcher.setAttribute('aria-hidden', 'true');
      launcher.setAttribute('inert', '');
      launcher.setAttribute('tabindex', '-1');
    }
  }

  function watchBar() {
    var bar = document.getElementById(STICKY_ID);
    if (!bar) return false;
    if (observedBar === bar) return true;
    observedBar = bar;
    if (barObserver) barObserver.disconnect();
    if ('MutationObserver' in window) {
      barObserver = new MutationObserver(function () { syncLauncher(); });
      barObserver.observe(bar, { attributes: true, attributeFilter: ['class'] });
    }
    syncLauncher();
    return true;
  }

  function watchBody() {
    if (watchBar()) return;
    if (!('MutationObserver' in window)) return;
    var mo = new MutationObserver(function () {
      if (watchBar()) mo.disconnect();
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }

  function dispatchRefresh() {
    try {
      var ev;
      if (typeof CustomEvent === 'function') {
        ev = new CustomEvent(REFRESH_EVENT);
      } else {
        ev = document.createEvent('Event');
        ev.initEvent(REFRESH_EVENT, false, false);
      }
      document.dispatchEvent(ev);
    } catch (e) { /* 아주 오래된 브라우저는 CSS 연동(body.jnts-faq-open)으로 숨긴다 */ }
  }

  /* ---------- 열기 / 닫기 ---------- */
  function openDialog() {
    if (isOpenFlag || !overlay) return;
    isOpenFlag = true;
    showListView();
    prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    overlay.hidden = false;
    document.body.classList.add(OPEN_CLASS);
    dispatchRefresh();
    syncLauncher();
    try { dialog.focus({ preventScroll: true }); } catch (e) { dialog.focus(); }
  }

  function closeDialog(restoreFocus) {
    if (!isOpenFlag) return;
    isOpenFlag = false;
    overlay.hidden = true;
    document.documentElement.style.overflow = prevOverflow;
    document.body.classList.remove(OPEN_CLASS);
    dispatchRefresh();
    syncLauncher();
    if (restoreFocus !== false && launcher && launcherShown) {
      try { launcher.focus({ preventScroll: true }); } catch (e) { launcher.focus(); }
    }
  }

  function focusable() {
    if (!dialog) return [];
    var nodes = dialog.querySelectorAll('button, a[href], [tabindex]');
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
    if (!isOpenFlag) return;
    if (e.key === 'Escape' || e.key === 'Esc') {
      e.preventDefault();
      closeDialog(true);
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

  function init() {
    if (document.getElementById('jnts-faq-dialog')) return;
    buildLauncher();
    buildDialog();
    document.addEventListener('keydown', onKeydown, true);
    document.addEventListener(REFRESH_EVENT, syncLauncher);
    watchBody();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
