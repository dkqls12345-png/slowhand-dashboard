/* 리뷰·마케팅 현황 — 오늘의집 별점·리뷰, 네이버 플레이스·블로그 월별 숫자, 이번 달 마케팅 할 일 (사업자용)
 * 처음 보이는 숫자는 모두 '예시'(가짜)예요. 내가 직접 입력하면 예시 표시가 사라져요.
 * 내가 적은 숫자는 이 브라우저(localStorage)에만 저장돼요. */
(function () {
  var SERIES = [
    { k: 'naver', label: '플레이스 방문', unit: '회' },
    { k: 'blog', label: '블로그 조회', unit: '회' },
    { k: 'inq', label: '문의', unit: '건' }
  ];
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ym(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
  function fmt(n) { return (Number(n) || 0).toLocaleString('ko-KR'); }
  function defaultTasks() {
    return [
      { id: 1, text: '오늘의집 신규 리뷰 요청 보내기 (예시)', done: false },
      { id: 2, text: '네이버 플레이스 시공 사진 업데이트 (예시)', done: false },
      { id: 3, text: '블로그 시공 사례 2건 발행 (예시)', done: false },
      { id: 4, text: '완공 고객께 후기 부탁드리기 (예시)', done: false }
    ];
  }

  Dashboard.registerModule({
    id: 'marketing',
    title: '리뷰·마케팅 현황',
    icon: 'target',
    size: 'full',
    description: '오늘의집 별점·리뷰 수, 네이버 플레이스·블로그 월별 숫자와 이번 달 마케팅 할 일을 직접 입력해 관리해요 (예시 숫자).',
    defaults: function () {
      var now = new Date(), months = [], sample = [[310, 420, 6], [350, 390, 7], [420, 510, 9], [390, 480, 8], [460, 560, 11], [510, 620, 12]];
      for (var i = 5; i >= 0; i--) {
        var d = new Date(now.getFullYear(), now.getMonth() - i, 1), s = sample[5 - i];
        months.push({ ym: ym(d), naver: s[0], blog: s[1], inq: s[2] });
      }
      var t = {}; t[ym()] = defaultTasks();
      return { sample: true, ohou: { rating: 5.0, reviews: 35 }, months: months, series: 'naver', tasks: t };
    },
    metric: function (ctx) {
      var o = ctx.data.ohou || {};
      return { label: '오늘의집 별점' + (ctx.data.sample ? ' (예시)' : ''), value: (Number(o.rating) || 0).toFixed(1), unit: '점', note: '리뷰 ' + fmt(o.reviews) + '건' };
    },
    render: function (el, ctx) {
      var h = ctx.h, d = ctx.data, cur = ym();
      d.ohou = d.ohou || { rating: 0, reviews: 0 }; d.months = d.months || []; d.tasks = d.tasks || {};
      if (!d.tasks[cur]) { d.tasks[cur] = defaultTasks(); ctx.saveQuiet(d); }   // 새 달이 되면 할 일 목록을 새로 시작
      var tasks = d.tasks[cur], left = tasks.filter(function (x) { return !x.done; }).length;
      var ser = SERIES[0]; SERIES.forEach(function (s) { if (s.k === d.series) ser = s; });
      var rows = d.months.slice().sort(function (a, b) { return a.ym < b.ym ? -1 : 1; }).slice(-6);
      var max = Math.max.apply(null, rows.map(function (x) { return Number(x[ser.k]) || 0; }).concat([1]));
      var last = rows[rows.length - 1], prev = rows[rows.length - 2];
      var diff = last && prev && Number(prev[ser.k]) ? Math.round(((Number(last[ser.k]) || 0) - Number(prev[ser.k])) / Number(prev[ser.k]) * 100) : null;
      var o = d.ohou;

      el.innerHTML = '<div data-root>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px">' +
          '<div style="background:#F7F9FC;border-radius:10px;padding:10px 12px"><div class="small muted">오늘의집 별점' + (d.sample ? ' (예시)' : '') + '</div><div class="metric-value">★ ' + (Number(o.rating) || 0).toFixed(1) + '</div></div>' +
          '<div style="background:#F7F9FC;border-radius:10px;padding:10px 12px"><div class="small muted">오늘의집 리뷰 수' + (d.sample ? ' (예시)' : '') + '</div><div class="metric-value">' + fmt(o.reviews) + '<small>건</small></div></div>' +
          '<div style="background:#F7F9FC;border-radius:10px;padding:10px 12px"><div class="small muted">' + (last ? h(last.ym) : '이번 달') + ' 문의</div><div class="metric-value">' + (last ? fmt(last.inq) : 0) + '<small>건</small></div></div>' +
        '</div>' +
        '<details class="fold"><summary>오늘의집 별점·리뷰 수 고치기</summary><form class="field" data-ohou>' +
          '<input type="number" name="rating" min="0" max="5" step="0.1" value="' + h(String(o.rating)) + '" aria-label="별점(0~5)" placeholder="별점" style="min-width:90px">' +
          '<input type="number" name="reviews" min="0" step="1" value="' + h(String(o.reviews)) + '" aria-label="리뷰 수" placeholder="리뷰 수" style="min-width:90px">' +
          '<button class="btn primary small">저장</button></form></details>' +

        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:14px"><b class="small">월별 추이 (최근 ' + rows.length + '개월)</b>' +
          '<div class="segmented" role="group" aria-label="그래프 항목">' + SERIES.map(function (s) { return '<button type="button" data-series="' + s.k + '" class="' + (s.k === ser.k ? 'active' : '') + '" aria-pressed="' + (s.k === ser.k) + '">' + h(s.label) + '</button>'; }).join('') + '</div></div>' +
        (rows.length ? '<div class="bars" role="img" aria-label="월별 ' + h(ser.label) + ' 막대 그래프">' + rows.map(function (x, i) {
          var v = Number(x[ser.k]) || 0;
          return '<div class="bar-col"><div class="bar-val">' + fmt(v) + '</div><div class="bar-track"><i class="bar" style="height:' + Math.max(2, v / max * 100) + '%"></i></div><div class="bar-lab">' + Number(x.ym.slice(5, 7)) + '월</div></div>';
        }).join('') + '</div>' : '<p class="empty">아직 입력한 달이 없어요. 아래에서 추가해 보세요.</p>') +
        (diff == null ? '' : '<p class="small">' + h(ser.label) + ' 전월 대비 <b style="color:' + (diff >= 0 ? 'var(--green)' : 'var(--red)') + '">' + (diff >= 0 ? '▲ ' : '▼ ') + Math.abs(diff) + '%</b></p>') +
        '<details class="fold"><summary>월별 숫자 입력·수정 (네이버 플레이스·블로그·문의)</summary><form class="stack" data-month>' +
          '<div class="field"><input type="month" name="ym" value="' + cur + '" required aria-label="월" style="min-width:140px"></div>' +
          '<div class="field"><input type="number" name="naver" min="0" step="1" placeholder="플레이스 방문" aria-label="네이버 플레이스 방문 수" style="min-width:110px">' +
            '<input type="number" name="blog" min="0" step="1" placeholder="블로그 조회" aria-label="네이버 블로그 조회 수" style="min-width:110px">' +
            '<input type="number" name="inq" min="0" step="1" placeholder="문의 건수" aria-label="문의 건수" style="min-width:110px"></div>' +
          '<p class="small muted" style="margin:0">같은 달을 다시 저장하면 덮어써요. 비워 둔 칸은 기존 값을 유지해요.</p>' +
          '<div><button class="btn primary small">저장</button></div></form></details>' +

        '<div style="display:flex;justify-content:space-between;align-items:center;margin:16px 0 4px;gap:8px;flex-wrap:wrap"><b class="small">' + Number(cur.slice(5, 7)) + '월 마케팅 할 일</b><span class="small muted">남은 일 ' + left + '개 / 전체 ' + tasks.length + '개</span></div>' +
        (tasks.length ? '<ul class="list">' + tasks.map(function (x) {
          return '<li><input type="checkbox" data-toggle="' + x.id + '"' + (x.done ? ' checked' : '') + ' aria-label="' + h(x.text) + ' 완료"><span class="grow ' + (x.done ? 'done-text' : '') + '" style="overflow-wrap:anywhere">' + h(x.text) + '</span>' +
            '<button class="icon-btn" data-del="' + x.id + '" aria-label="삭제" title="삭제">' + ctx.icon('trash') + '</button></li>';
        }).join('') + '</ul>' : '<p class="empty">이번 달 할 일이 없어요. 아래에 적어 보세요.</p>') +
        '<form class="field" data-add style="margin-top:8px"><input type="text" name="text" maxlength="100" placeholder="마케팅 할 일을 적고 Enter" aria-label="새 마케팅 할 일"><button class="btn primary small">추가</button></form>' +
        '<p class="data-note">' + (d.sample ? '지금 보이는 숫자는 모두 <b>예시</b>예요. 직접 입력하면 내 숫자로 바뀌어요. ' : '') + '숫자는 사람이 직접 입력해요(자동 연동 아님) · 이 브라우저에만 저장돼요. 매달 할 일 목록은 새로 시작해요.</p></div>';

      var root = el.firstElementChild;   // 카드(el)는 다시 그려도 그대로라서, 이벤트는 매번 새로 만든 root 에 걸어요
      function num(v, lo, hi) { var n = Number(v); if (!isFinite(n)) return null; return Math.min(hi, Math.max(lo, n)); }
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-series]'))) { d.series = b.dataset.series; ctx.save(d); }
        else if ((b = e.target.closest('[data-del]'))) { d.tasks[cur] = tasks.filter(function (x) { return String(x.id) !== b.dataset.del; }); ctx.save(d); }
      });
      root.addEventListener('change', function (e) {
        var b = e.target.closest('[data-toggle]'); if (!b) return;
        tasks.forEach(function (x) { if (String(x.id) === b.dataset.toggle) x.done = b.checked; }); ctx.save(d);
      });
      root.querySelector('[data-ohou]').addEventListener('submit', function (e) {
        e.preventDefault(); e.stopPropagation(); var fm = e.target;
        var r = num(fm.elements.namedItem('rating').value, 0, 5), n = num(fm.elements.namedItem('reviews').value, 0, 1000000);
        if (r == null || n == null) { ctx.toast('별점(0~5)과 리뷰 수를 확인해 주세요'); return; }
        d.ohou = { rating: Math.round(r * 10) / 10, reviews: Math.round(n) }; d.sample = false; ctx.save(d);
      });
      root.querySelector('[data-month]').addEventListener('submit', function (e) {
        e.preventDefault(); e.stopPropagation(); var fm = e.target, m = fm.elements.namedItem('ym').value;
        if (!/^\d{4}-\d{2}$/.test(m)) { ctx.toast('월을 선택해 주세요'); return; }
        var rec = null; d.months.forEach(function (x) { if (x.ym === m) rec = x; });
        if (!rec) { rec = { ym: m, naver: 0, blog: 0, inq: 0 }; d.months.push(rec); }
        SERIES.forEach(function (s) { var raw = fm.elements.namedItem(s.k).value; if (raw === '') return; var n = num(raw, 0, 100000000); if (n != null) { rec[s.k] = Math.round(n); } });
        d.sample = false; ctx.save(d);
      });
      root.querySelector('[data-add]').addEventListener('submit', function (e) {
        e.preventDefault(); e.stopPropagation(); var t = e.target.text.value.trim(); if (!t) return;
        tasks.push({ id: Date.now(), text: t, done: false }); ctx.save(d);
        var inp = el.querySelector('input[name=text]'); if (inp) inp.focus();
      });
    }
  });
})();
