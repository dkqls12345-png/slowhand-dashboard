/* 리뷰 현황 — 완료 현장 수 · 리뷰 수 · 완료 대비 리뷰 작성률(%) (사업자용)
 * 처음 보이는 숫자는 모두 '예시'(가짜)예요. 내가 직접 입력하면 예시 표시가 사라져요.
 * 월별 숫자는 '완료 현장 수'와 '리뷰 수' 두 값만 적으면 작성률(리뷰 ÷ 완료 현장)은 자동 계산돼요.
 * 자동 집계를 켜면 완료 현장 = 계약현장현황 공사완료 건수, 리뷰 = 리뷰 체크의 리뷰진행 O 건수로 계산해요.
 * 내가 적은 숫자는 이 브라우저(localStorage)에만 저장돼요. (모듈 id 는 예전 그대로 'marketing' 이라 저장된 데이터가 이어져요) */
(function () {
  var SERIES = [
    { k: 'sites', label: '완료 현장', unit: '건' },
    { k: 'reviews', label: '리뷰', unit: '건' },
    { k: 'rate', label: '작성률', unit: '%' }
  ];
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ym(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
  function fmt(n) { return (Number(n) || 0).toLocaleString('ko-KR'); }
  function rateOf(sites, reviews) { sites = Number(sites) || 0; return sites > 0 ? Math.round((Number(reviews) || 0) / sites * 100) : 0; }   // 0으로 나누기 방지
  function valOf(x, k) { return k === 'rate' ? rateOf(x.sites, x.reviews) : (Number(x[k]) || 0); }
  function defaultTasks() {
    return [
      { id: 1, text: '오늘의집 리뷰 요청 보내기 (예시)', done: false },
      { id: 2, text: '완공 고객께 후기 부탁드리기 (예시)', done: false },
      { id: 3, text: '사진 촬영 끝난 현장 리뷰 작성 확인 (예시)', done: false }
    ];
  }
  function sampleMonths() {
    var now = new Date(), out = [], s = [[9, 4], [11, 5], [14, 8], [12, 6], [15, 9], [16, 10]];
    for (var i = 5; i >= 0; i--) { var d = new Date(now.getFullYear(), now.getMonth() - i, 1); out.push({ ym: ym(d), sites: s[5 - i][0], reviews: s[5 - i][1] }); }
    return out;
  }
  /* 자동 집계: 완료 현장 = 계약현장현황의 공사완료 건수(없으면 리뷰 체크의 현장 수), 리뷰 = 리뷰 체크의 리뷰진행 O 건수.
   * 월별 = 공사완료일 기준(리뷰는 연결된 현장의 완료월, 직접 추가한 행은 리뷰 기한월)로 나눠요. */
  function autoFrom() {
    window.SH.syncAll();   // 계약현장현황·리뷰 체크가 아직 안 그려졌어도 최신으로 맞춰요
    var rd = window.SH.modData('reviews'), cd = window.SH.modData('contracts'), rItems = rd ? (rd.items || []) : [], cItems = cd ? (cd.items || []) : [];
    var found = !!(rd || cd), months = {}, byC = {};
    function mo(k) { return months[k] || (months[k] = { sites: 0, reviews: 0 }); }
    var sites, reviews = rItems.filter(function (x) { return x.review === 'O'; }).length;
    if (cd) {
      var done = cItems.filter(function (x) { return x.done; });
      sites = done.length; done.forEach(function (x) { byC['c:' + x.id] = x; var k = (x.doneDate || '').slice(0, 7); if (k) mo(k).sites++; });
    } else sites = rItems.length;
    rItems.forEach(function (x) { if (x.review !== 'O') return; var c = x.link && byC[x.link], k = c ? (c.doneDate || '').slice(0, 7) : (x.reviewDue || '').slice(0, 7); if (k) mo(k).reviews++; });
    if (!cd) rItems.forEach(function (x) { var k = (x.reviewDue || '').slice(0, 7); if (k) mo(k).sites++; });
    return { found: found, sites: sites, reviews: reviews, months: months, viaContracts: !!cd };
  }
  function monthRows(d) { return (d.months || []).filter(function (x) { return x && x.ym && x.sites != null; }).sort(function (a, b) { return a.ym < b.ym ? -1 : 1; }).slice(-6); }
  /* 맨 위 3칸 숫자: 자동이면 리뷰 체크 현황, 아니면 표시 중인 최근 6개월 합계 */
  function totals(d) {
    if (d.auto) { var a = autoFrom(); if (a.found) return { sites: a.sites, reviews: a.reviews, rate: rateOf(a.sites, a.reviews), basis: a.viaContracts ? '계약현장현황(공사완료) · 리뷰 체크 자동 집계, 전체' : '리뷰 체크 모듈 자동 집계, 전체', auto: true }; }
    var rows = monthRows(d), s = 0, r = 0; rows.forEach(function (x) { s += Number(x.sites) || 0; r += Number(x.reviews) || 0; });
    return { sites: s, reviews: r, rate: rateOf(s, r), basis: '최근 ' + rows.length + '개월 합계', auto: false };
  }

  Dashboard.registerModule({
    id: 'marketing',
    title: '리뷰 현황',
    icon: 'target',
    size: 'full',
    description: '완료 현장 수, 리뷰 수, 완료 대비 리뷰 작성률(%)을 월별로 보고 관리해요. 월별 숫자는 직접 입력하거나 계약현장현황·리뷰 체크에서 자동 집계해요 (예시 숫자).',
    defaults: function () { var t = {}; t[ym()] = defaultTasks(); return { v: 2, sample: true, auto: false, months: sampleMonths(), series: 'rate', tasks: t }; },
    metric: function (ctx) {
      var d = ctx.data, t = totals(d);
      return { label: '리뷰 작성률' + (d.sample ? ' (예시)' : ''), value: t.rate, unit: '%', note: '완료 ' + fmt(t.sites) + '건 · 리뷰 ' + fmt(t.reviews) + '건' };
    },
    render: function (el, ctx) {
      var h = ctx.h, d = ctx.data, cur = ym();
      if (d.v !== 2) {   // 예전(리뷰 현황) 저장 데이터 → 새 형식. 예시 숫자면 새 예시로, 내가 입력한 숫자는 건드리지 않아요(옛 값은 그대로 남겨 둠)
        d.v = 2; d.months = d.months || [];
        if (d.sample) { d.months = sampleMonths(); d.tasks = {}; d.series = 'rate'; }
        else if (SERIES.every(function (s) { return s.k !== d.series; })) d.series = 'rate';
        ctx.saveQuiet(d);
      }
      d.months = d.months || []; d.tasks = d.tasks || {};
      if (SERIES.every(function (s) { return s.k !== d.series; })) d.series = 'rate';
      if (!d.tasks[cur]) { d.tasks[cur] = defaultTasks(); ctx.saveQuiet(d); }   // 새 달이 되면 할 일 목록을 새로 시작
      var tasks = d.tasks[cur], left = tasks.filter(function (x) { return !x.done; }).length;
      var ser = SERIES[2]; SERIES.forEach(function (s) { if (s.k === d.series) ser = s; });
      var tot = totals(d), wantAuto = !!d.auto, autoOk = autoFrom().found;
      var rows = monthRows(d);
      if (tot.auto) {   // 자동일 때 월별 막대도 계약현장현황·리뷰 체크에서 계산(최근 6개월)
        var am = autoFrom().months, nowD = new Date(); rows = [];
        for (var i = 5; i >= 0; i--) { var dd = new Date(nowD.getFullYear(), nowD.getMonth() - i, 1), k = ym(dd), v = am[k] || { sites: 0, reviews: 0 }; rows.push({ ym: k, sites: v.sites, reviews: v.reviews }); }
      }
      var maxv = Math.max.apply(null, rows.map(function (x) { return valOf(x, ser.k); }).concat([ser.k === 'rate' ? 100 : 1]));
      var last = rows[rows.length - 1], prev = rows[rows.length - 2];
      var dv = last && prev ? valOf(last, ser.k) - valOf(prev, ser.k) : null;
      var diffTxt = dv == null ? '' : (ser.k === 'rate' ? Math.abs(dv) + '%p' : Math.abs(dv) + '건');
      var tile = function (label, value, unit) { return '<div style="background:#F7F9FC;border-radius:10px;padding:10px 12px"><div class="small muted">' + label + '</div><div class="metric-value">' + value + '<small>' + unit + '</small></div></div>'; };
      var sm = d.sample ? ' (예시)' : '';

      el.innerHTML = '<div data-root>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px">' +
          tile('완료 현장' + sm, fmt(tot.sites), '건') + tile('리뷰' + sm, fmt(tot.reviews), '건') +
          tile('완료 대비 리뷰 작성률' + sm, '<span style="color:var(--primary-ink)">' + tot.rate + '</span>', '%') +
        '</div>' +
        '<p class="small muted" style="margin:6px 0 0">기준: ' + h(tot.basis) + ' · 작성률 = 리뷰 ÷ 완료 현장</p>' +
        '<label class="small" style="display:flex;gap:8px;align-items:center;margin-top:8px;min-height:36px"><input type="checkbox" data-auto' + (wantAuto ? ' checked' : '') + (autoOk ? '' : ' disabled') + '> 계약현장현황·리뷰 체크에서 자동 집계' + (autoOk ? '' : ' <span class="muted">(계약현장현황·리뷰 체크 모듈이 꺼져 있어요)</span>') + '</label>' +

        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:14px"><b class="small">월별 추이 (최근 ' + rows.length + '개월)</b>' +
          '<div class="segmented" role="group" aria-label="그래프 항목">' + SERIES.map(function (s) { return '<button type="button" data-series="' + s.k + '" class="' + (s.k === ser.k ? 'active' : '') + '" aria-pressed="' + (s.k === ser.k) + '">' + h(s.label) + '</button>'; }).join('') + '</div></div>' +
        (rows.length ? '<div class="bars" role="img" aria-label="월별 ' + h(ser.label) + ' 막대 그래프">' + rows.map(function (x) {
          var v = valOf(x, ser.k);
          return '<div class="bar-col"><div class="bar-val">' + fmt(v) + (ser.k === 'rate' ? '%' : '') + '</div><div class="bar-track"><i class="bar" style="height:' + Math.max(2, v / maxv * 100) + '%"></i></div><div class="bar-lab">' + Number(x.ym.slice(5, 7)) + '월</div></div>';
        }).join('') + '</div>' : '<p class="empty">아직 입력한 달이 없어요. 아래에서 추가해 보세요.</p>') +
        (dv == null ? '' : '<p class="small">' + h(ser.label) + ' 전월 대비 <b style="color:' + (dv >= 0 ? 'var(--green)' : 'var(--red)') + '">' + (dv >= 0 ? '▲ ' : '▼ ') + diffTxt + '</b></p>') +
        '<details class="fold"><summary>월별 숫자 입력·수정 (완료 현장 수 · 리뷰 수)</summary><form class="stack" data-month>' +
          '<div class="field"><input type="month" name="ym" value="' + cur + '" required aria-label="월" style="min-width:140px">' +
            '<input type="number" name="sites" min="0" step="1" placeholder="완료 현장 수" aria-label="완료 현장 수" style="min-width:110px">' +
            '<input type="number" name="reviews" min="0" step="1" placeholder="리뷰 수" aria-label="리뷰 수" style="min-width:110px"></div>' +
          '<p class="small muted" style="margin:0">작성률(%)은 리뷰 ÷ 완료 현장으로 자동 계산돼요. 같은 달을 다시 저장하면 덮어쓰고, 비워 둔 칸은 기존 값을 유지해요(새 달이면 0).</p>' +
          '<div><button class="btn primary small">저장</button></div></form></details>' +

        '<div style="display:flex;justify-content:space-between;align-items:center;margin:16px 0 4px;gap:8px;flex-wrap:wrap"><b class="small">' + Number(cur.slice(5, 7)) + '월 리뷰 요청 할 일</b><span class="small muted">남은 일 ' + left + '개 / 전체 ' + tasks.length + '개</span></div>' +
        (tasks.length ? '<ul class="list">' + tasks.map(function (x) {
          return '<li><input type="checkbox" data-toggle="' + x.id + '"' + (x.done ? ' checked' : '') + ' aria-label="' + h(x.text) + ' 완료"><span class="grow ' + (x.done ? 'done-text' : '') + '" style="overflow-wrap:anywhere">' + h(x.text) + '</span>' +
            '<button class="icon-btn" data-del="' + x.id + '" aria-label="삭제" title="삭제">' + ctx.icon('trash') + '</button></li>';
        }).join('') + '</ul>' : '<p class="empty">이번 달 할 일이 없어요. 아래에 적어 보세요.</p>') +
        '<form class="field" data-add style="margin-top:8px"><input type="text" name="text" maxlength="100" placeholder="리뷰 요청 할 일을 적고 Enter" aria-label="새 리뷰 요청 할 일"><button class="btn primary small">추가</button></form>' +
        '<p class="data-note">' + (d.sample ? '지금 보이는 숫자는 모두 <b>예시</b>예요. 직접 입력하면 내 숫자로 바뀌어요. ' : '') + '월별 숫자는 사람이 직접 입력해요(위 자동 집계를 켜면 맨 위 3칸과 월별 그래프가 자동 계산) · 이 브라우저에만 저장돼요. 매달 할 일 목록은 새로 시작해요.</p></div>';

      var root = el.firstElementChild;   // 카드(el)는 다시 그려도 그대로라서, 이벤트는 매번 새로 만든 root 에 걸어요
      function num(v, lo, hi) { var n = Number(v); if (!isFinite(n)) return null; return Math.min(hi, Math.max(lo, n)); }
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-series]'))) { d.series = b.dataset.series; ctx.save(d); }
        else if ((b = e.target.closest('[data-del]'))) { d.tasks[cur] = tasks.filter(function (x) { return String(x.id) !== b.dataset.del; }); ctx.save(d); }
      });
      root.addEventListener('change', function (e) {
        var b = e.target.closest('[data-toggle]');
        if (b) { tasks.forEach(function (x) { if (String(x.id) === b.dataset.toggle) x.done = b.checked; }); ctx.save(d); return; }
        if (e.target.matches('[data-auto]')) { d.auto = e.target.checked; ctx.save(d); }
      });
      root.querySelector('[data-month]').addEventListener('submit', function (e) {
        e.preventDefault(); e.stopPropagation(); var fm = e.target, m = fm.elements.namedItem('ym').value;
        if (!/^\d{4}-\d{2}$/.test(m)) { ctx.toast('월을 선택해 주세요'); return; }
        var rec = null; d.months.forEach(function (x) { if (x.ym === m) rec = x; });
        var vals = {};
        for (var i = 0; i < 2; i++) { var k = ['sites', 'reviews'][i], raw = fm.elements.namedItem(k).value; if (raw === '') continue; var n = num(raw, 0, 1000000); if (n == null) { ctx.toast('숫자를 확인해 주세요'); return; } vals[k] = Math.round(n); }
        if (!rec) { if (!Object.keys(vals).length) { ctx.toast('완료 현장 수와 리뷰 수를 적어 주세요'); return; } rec = { ym: m, sites: 0, reviews: 0 }; d.months.push(rec); }
        if (rec.sites == null) rec.sites = 0; if (rec.reviews == null) rec.reviews = 0;   // 예전 형식(숫자 없는 달)도 이어서 쓸 수 있게
        Object.keys(vals).forEach(function (k) { rec[k] = vals[k]; });
        d.sample = false; ctx.save(d);
      });
      root.querySelector('[data-add]').addEventListener('submit', function (e) {
        e.preventDefault(); e.stopPropagation(); var t = e.target.text.value.trim(); if (!t) return;
        tasks.push({ id: Date.now(), text: t, done: false }); ctx.save(d);
        var inp = el.querySelector('input[name=text]'); if (inp) inp.focus();
      });
      var onRv = function () { if (d.auto) ctx.rerender(); };
      window.addEventListener('sh-reviews-changed', onRv); window.addEventListener('sh-contracts-changed', onRv);
      ctx.onCleanup(function () { window.removeEventListener('sh-reviews-changed', onRv); window.removeEventListener('sh-contracts-changed', onRv); });
    }
  });
})();
