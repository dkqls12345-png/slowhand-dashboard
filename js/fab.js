/* 바로가기 플로팅 버튼(FAB): 모든 화면 오른쪽 아래.
 * 항목: 오늘의집 바로가기 · 블로그 바로가기 · 상담 고객 추가(관리대장 '고객 추가하기' 폼을 바로 열어요).
 * 주소를 바꾸려면 아래 LINKS 만 고치세요. (core.js 는 건드리지 않아요) */
(function () {
  'use strict';
  var LINKS = [
    { label: '오늘의집 바로가기', href: 'https://o2o.ohou.se/partner/myhome/25874800' },
    { label: '블로그 바로가기', href: 'https://blog.naver.com/abinkim987' }
  ];

  function init() {
    var D = window.Dashboard, S = window.SH;
    if (!D || document.getElementById('fab')) return;
    var ic = D.icon;
    var wrap = document.createElement('div');
    wrap.className = 'fab'; wrap.id = 'fab';
    wrap.innerHTML =
      '<div class="fab-menu" id="fab-menu" role="menu" aria-label="바로가기" hidden>' +
        LINKS.map(function (l) { return '<a class="fab-item" role="menuitem" href="' + l.href + '" target="_blank" rel="noopener noreferrer">' + ic('external') + '<span>' + l.label + '</span></a>'; }).join('') +
        '<button type="button" class="fab-item" role="menuitem" data-fab-add>' + ic('plus') + '<span>상담 고객 추가</span></button>' +
      '</div>' +
      '<button type="button" class="fab-btn" aria-label="바로가기 메뉴 열기" aria-haspopup="menu" aria-expanded="false" aria-controls="fab-menu">' + ic('plus') + '</button>';
    document.body.appendChild(wrap);
    var btn = wrap.querySelector('.fab-btn'), menu = wrap.querySelector('.fab-menu');
    var items = function () { return [].slice.call(menu.querySelectorAll('.fab-item')); };

    function setOpen(open, focusFirst) {
      menu.hidden = !open; wrap.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? '바로가기 메뉴 닫기' : '바로가기 메뉴 열기');
      if (open && focusFirst) items()[0].focus();
    }
    btn.addEventListener('click', function () { setOpen(menu.hidden, true); });
    document.addEventListener('click', function (e) { if (!menu.hidden && !wrap.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', function (e) {
      if (menu.hidden) return;
      if (e.key === 'Escape') { setOpen(false); btn.focus(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        var list = items(), i = list.indexOf(document.activeElement);
        e.preventDefault(); i = e.key === 'ArrowDown' ? (i + 1) % list.length : (i <= 0 ? list.length - 1 : i - 1); list[i].focus();
      }
    });
    wrap.addEventListener('focusout', function (e) { if (!menu.hidden && e.relatedTarget && !wrap.contains(e.relatedTarget)) setOpen(false); });
    window.addEventListener('hashchange', function () { setOpen(false); });
    menu.addEventListener('click', function (e) {
      var add = e.target.closest('[data-fab-add]');
      if (e.target.closest('a')) { setOpen(false); return; }
      if (!add) return;
      setOpen(false);
      var st = D._state(), it = st && st.layout.filter(function (i) { return i.type === 'ledger'; })[0];
      if (!it) { D.toast('상담고객 관리대장 모듈이 꺼져 있어요. 모듈 추가에서 켜 주세요'); return; }
      var target = '#/m/' + it.uid;
      if (location.hash === target) window.dispatchEvent(new Event('sh-ledger-add'));   // 이미 관리대장 화면: 폼만 열기
      else { if (S) S.pendingAdd = true; location.hash = target; }                      // 이동 후 폼 열기
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
