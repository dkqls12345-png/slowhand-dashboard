/* 견적·계약 현황 — 인테리어 현장별 견적 금액과 진행 상태를 한눈에 봐요. (사업자용)
 * 처음 보이는 현장·고객·금액은 모두 '예시'(가짜)예요. 직접 추가·수정하면 예시 표시가 사라져요.
 * 내가 적은 내용은 이 브라우저(localStorage)에만 저장돼요. 파일에 실제 고객 정보를 적지 마세요(저장소가 공개예요). */
(function () {
  var STATUS = ['견적발송', '협의중', '계약완료', '시공중', '완료'];
  var TONE = { '견적발송': 'gray', '협의중': 'amber', '계약완료': 'green', '시공중': '', '완료': 'green' };
  var CONTRACTED = { '계약완료': 1, '시공중': 1, '완료': 1 };   // 계약 전환으로 세는 상태
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function plus(n) { var d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function fmt(n) { return (Number(n) || 0).toLocaleString('ko-KR'); }

  Dashboard.registerModule({
    id: 'contracts',
    title: '견적·계약 현황',
    icon: 'note',
    size: 'full',
    description: '현장별 견적 금액·진행 상태를 관리하고, 상태별 합계와 계약 전환율을 자동 계산해요 (예시 데이터).',
    defaults: function () {
      return { sample: true, filter: 'all', editId: null, items: [
        { id: 1, site: '예시 A아파트 32평 전체 리모델링', amount: 4200, status: '시공중', date: plus(-20), memo: '(예시) 철거 완료, 목공 진행 중' },
        { id: 2, site: '예시 B빌라 24평 부분 인테리어', amount: 1800, status: '계약완료', date: plus(-6), memo: '(예시) 착공일 협의 필요' },
        { id: 3, site: '예시 C상가 카페 인테리어', amount: 3500, status: '협의중', date: plus(-3), memo: '(예시) 견적 조정 요청' },
        { id: 4, site: '예시 D아파트 욕실 2곳', amount: 950, status: '견적발송', date: plus(-1), memo: '(예시) 회신 대기' },
        { id: 5, site: '예시 E주택 주방·거실', amount: 2600, status: '견적발송', date: plus(0), memo: '(예시) 현장 실측 완료' },
        { id: 6, site: '예시 F아파트 28평 올수리', amount: 3900, status: '완료', date: plus(-60), memo: '(예시) 하자 점검 끝' }
      ] };
    },
    metric: function (ctx) {
      var it = ctx.data.items || [], c = it.filter(function (x) { return CONTRACTED[x.status]; }).length;
      return { label: '계약 전환율' + (ctx.data.sample ? ' (예시)' : ''), value: it.length ? Math.round(c / it.length * 100) : 0, unit: '%', note: '견적 ' + it.length + '건 중 계약 ' + c + '건' };
    },
    render: function (el, ctx) {
      var h = ctx.h, d = ctx.data, items = d.items || [], f = d.filter || 'all';
      var edit = null; items.forEach(function (x) { if (d.editId != null && String(x.id) === String(d.editId)) edit = x; });
      var cnt = {}, sum = {}; STATUS.forEach(function (s) { cnt[s] = 0; sum[s] = 0; });
      items.forEach(function (x) { if (cnt[x.status] != null) { cnt[x.status]++; sum[x.status] += Number(x.amount) || 0; } });
      var total = items.length, won = STATUS.reduce(function (a, s) { return a + (CONTRACTED[s] ? cnt[s] : 0); }, 0);
      var rate = total ? Math.round(won / total * 100) : 0;
      var amtAll = items.reduce(function (a, x) { return a + (Number(x.amount) || 0); }, 0);
      var amtWon = STATUS.reduce(function (a, s) { return a + (CONTRACTED[s] ? sum[s] : 0); }, 0);
      var shown = items.filter(function (x) { return f === 'all' || x.status === f; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
      function opts(sel) { return STATUS.map(function (s) { return '<option value="' + h(s) + '"' + (s === sel ? ' selected' : '') + '>' + h(s) + '</option>'; }).join(''); }
      var ex = edit || { site: '', amount: '', status: '견적발송', date: ctx.today(), memo: '' };

      el.innerHTML = '<div data-root>' +
        '<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-end">' +
          '<div><div class="small muted">계약 전환율' + (d.sample ? ' (예시)' : '') + '</div><div class="metric-value">' + rate + '<small>%</small></div></div>' +
          '<div class="small">견적 ' + total + '건 중 계약 이상 <b>' + won + '건</b><br>견적 합계 <b>' + fmt(amtAll) + '만원</b> · 계약 이상 <b>' + fmt(amtWon) + '만원</b></div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(88px,1fr));gap:6px;margin-top:12px;text-align:center;font-size:12px">' +
          STATUS.map(function (s) { return '<div style="background:#F7F9FC;border-radius:8px;padding:6px 2px"><span class="chip ' + TONE[s] + '">' + h(s) + '</span><b style="display:block;font-size:14px;margin-top:4px">' + cnt[s] + '건</b><span class="muted">' + fmt(sum[s]) + '만원</span></div>'; }).join('') +
        '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin:14px 0 4px"><b class="small">현장 목록</b>' +
          '<select data-filter aria-label="상태 필터" style="max-width:150px"><option value="all">전체 상태</option>' + STATUS.map(function (s) { return '<option value="' + h(s) + '"' + (f === s ? ' selected' : '') + '>' + h(s) + '</option>'; }).join('') + '</select></div>' +
        (shown.length ? '<ul class="list">' + shown.map(function (x) {
          return '<li style="flex-wrap:wrap;align-items:flex-start;gap:6px"><div class="grow" style="min-width:0;flex-basis:150px"><div style="font-weight:700;overflow-wrap:anywhere">' + h(x.site) + '</div>' +
            '<div class="small muted" style="overflow-wrap:anywhere">' + fmt(x.amount) + '만원 · ' + h(x.date) + (x.memo ? ' · ' + h(x.memo) : '') + '</div></div>' +
            '<select data-status="' + h(String(x.id)) + '" aria-label="' + h(x.site) + ' 상태" style="max-width:104px;min-height:32px;padding:2px 6px;font-size:13px">' + opts(x.status) + '</select>' +
            '<button class="icon-btn" data-edit="' + h(String(x.id)) + '" aria-label="' + h(x.site) + ' 수정" title="수정">' + ctx.icon('edit') + '</button>' +
            '<button class="icon-btn" data-del="' + h(String(x.id)) + '" aria-label="' + h(x.site) + ' 삭제" title="삭제">' + ctx.icon('trash') + '</button></li>';
        }).join('') + '</ul>' : '<p class="empty" style="margin-top:8px">이 상태의 현장이 없어요.</p>') +
        '<details class="fold"' + (edit ? ' open' : '') + '><summary>' + (edit ? '현장 수정하기' : '현장 추가하기') + '</summary>' +
          '<form class="stack" data-form>' +
            '<input type="text" name="site" maxlength="60" required placeholder="현장 / 고객명 (예: ○○아파트 32평)" aria-label="현장 또는 고객명" value="' + h(ex.site) + '">' +
            '<div class="field"><input type="number" name="amount" min="0" step="1" required placeholder="견적금액(만원)" aria-label="견적금액(만원)" value="' + h(String(ex.amount)) + '" style="min-width:120px">' +
              '<select name="status" aria-label="상태" style="min-width:110px">' + opts(ex.status) + '</select>' +
              '<input type="date" name="date" aria-label="계약(견적)일" value="' + h(ex.date) + '" style="min-width:140px"></div>' +
            '<input type="text" name="memo" maxlength="100" placeholder="메모 (선택)" aria-label="메모" value="' + h(ex.memo || '') + '">' +
            '<div class="btn-row" style="justify-content:flex-start"><button class="btn primary small">' + (edit ? '수정 저장' : '추가') + '</button>' + (edit ? '<button type="button" class="btn small ghost" data-cancel>취소</button>' : '') + '</div>' +
          '</form></details>' +
        '<p class="data-note">' + (d.sample ? '지금 보이는 현장·금액은 모두 <b>예시</b>예요. 현장을 추가·수정하면 내 데이터 기준으로 바뀌어요. ' : '') + '금액 단위는 만원 · 계약 전환율 = (계약완료+시공중+완료) ÷ 전체 견적 건수 · 이 브라우저에만 저장돼요. 실제 고객 정보는 공개 저장소 파일에 적지 마세요.</p></div>';

      var root = el.firstElementChild;   // 카드(el)는 다시 그려도 그대로라서, 이벤트는 매번 새로 만든 root 에 걸어요
      function find(id) { var r = null; items.forEach(function (x) { if (String(x.id) === String(id)) r = x; }); return r; }
      el.querySelector('[data-filter]').addEventListener('change', function (e) { d.filter = e.target.value; ctx.save(d); });
      root.addEventListener('change', function (e) {
        var s = e.target.closest('[data-status]'); if (!s) return; var x = find(s.dataset.status); if (!x) return;
        x.status = s.value; d.sample = false; ctx.save(d);
      });
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-edit]'))) { d.editId = b.dataset.edit; ctx.save(d); }
        else if ((b = e.target.closest('[data-del]'))) { var x = find(b.dataset.del); if (x && confirm('"' + x.site + '" 현장을 지울까요?')) { d.items = items.filter(function (y) { return y !== x; }); d.editId = null; d.sample = false; ctx.save(d); } }
        else if (e.target.closest('[data-cancel]')) { d.editId = null; ctx.save(d); }
      });
      el.querySelector('[data-form]').addEventListener('submit', function (e) {
        e.preventDefault(); e.stopPropagation(); var fm = e.target;
        var site = fm.elements.namedItem('site').value.trim(), amt = Number(fm.elements.namedItem('amount').value);
        if (!site) { ctx.toast('현장/고객명을 적어 주세요'); return; }
        if (!isFinite(amt) || amt < 0) { ctx.toast('견적금액을 확인해 주세요'); return; }
        var st = fm.elements.namedItem('status').value; if (STATUS.indexOf(st) < 0) st = '견적발송';
        var rec = { site: site, amount: Math.round(amt), status: st, date: fm.elements.namedItem('date').value || ctx.today(), memo: fm.elements.namedItem('memo').value.trim() };
        if (edit) { edit.site = rec.site; edit.amount = rec.amount; edit.status = rec.status; edit.date = rec.date; edit.memo = rec.memo; d.editId = null; }
        else { rec.id = Date.now(); items.push(rec); }
        d.sample = false; ctx.save(d);
      });
    }
  });
})();
