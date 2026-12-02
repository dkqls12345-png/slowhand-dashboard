/* 테마(포인트 색) — 파랑(기본)·핑크·연두·노랑.
 * 선택은 html[data-theme] 로 적용하고, 새로고침해도 유지되도록 localStorage('sh-theme') 에 저장해요.
 * (index.html <head> 의 작은 스크립트가 먼저 적용해서 깜빡이지 않아요.)
 * 같은 값을 대시보드 저장소(state.theme)에도 넣어서 '설정·백업'의 JSON 내보내기·가져오기에 따라가요.
 * 색 값은 css/app.css 의 html[data-theme=...] 블록에 있어요. */
(function () {
  'use strict';
  var KEY = 'sh-theme';
  var THEMES = [
    { id: 'blue', name: '파랑', color: '#177BFF' },
    { id: 'pink', name: '핑크', color: '#D12C7C' },
    { id: 'green', name: '연두', color: '#86CC3A' },
    { id: 'yellow', name: '노랑', color: '#FFC107' }
  ];
  var CHK = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7"/></svg>';
  function valid(t) { return THEMES.some(function (x) { return x.id === t; }); }
  function current() { var t = document.documentElement.getAttribute('data-theme'); return valid(t) ? t : 'blue'; }
  function apply(t) {
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem(KEY, t); } catch (e) {}
  }
  function mark() {
    var cur = current();
    [].forEach.call(document.querySelectorAll('[data-theme-pick]'), function (b) { b.setAttribute('aria-pressed', b.dataset.themePick === cur ? 'true' : 'false'); });
  }
  function set(t) {
    if (!valid(t)) return;
    apply(t);
    try { var st = window.Dashboard._state(); st.theme = t; window.Dashboard.persist(); } catch (e) {}
    mark();
  }
  window.ShTheme = {
    THEMES: THEMES, current: current, set: set,
    /* 시작·가져오기 때: 저장소에 테마가 있으면 따르고, 없으면 지금 테마를 적어 둬요 */
    fromState: function (st) {
      if (st && valid(st.theme)) apply(st.theme); else if (st) st.theme = current();
    },
    cardHtml: function () {
      var cur = current(), ic = window.Dashboard.icon;
      return '<section class="card pad size-full"><div class="card-title"><h2>' + ic('settings') + '테마</h2></div>' +
        '<p class="small muted">화면의 포인트 색을 골라요. 누르면 바로 바뀌고, 이 브라우저에 저장돼요.</p>' +
        '<div class="theme-swatches" role="group" aria-label="테마 색상">' +
        THEMES.map(function (t) {
          return '<button type="button" class="theme-swatch" data-theme-pick="' + t.id + '" aria-pressed="' + (t.id === cur ? 'true' : 'false') + '"><span class="sw" style="background:' + t.color + ';color:' + (t.id === 'yellow' || t.id === 'green' ? '#2B2100' : '#fff') + '">' + CHK + '</span><span>' + t.name + '</span></button>';
        }).join('') + '</div></section>';
    }
  };
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-theme-pick]'); if (b) set(b.dataset.themePick); });
})();
