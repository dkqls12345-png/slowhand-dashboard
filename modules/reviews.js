/* 리뷰 체크 — 시트 '리뷰 체크' 탭('완료현장 리뷰진행상황')을 따라요. (사업자용)
 * 컬럼: 코드 · 현장명 · 담당자 · 사진촬영여부(O/X) · 사진촬영 기한 · 리뷰진행여부(O/X) · 리뷰진행 기한 · 비고
 * 오른쪽 요약표: 담당자별 현장갯수 · 사진촬영(O 개수) · 리뷰(O 개수) — 시트의 COUNTIF/COUNTIFS 와 같은 계산이에요.
 * 현장명·담당자·메모는 전부 '(예시)' 더미예요. 직접 적은 내용은 이 브라우저(localStorage)에만 저장돼요. */
(function () {
  var S = window.SH, editingId = null;
  function dday(due, tdy) { if (!due) return null; return S.diffDays(tdy, due); }

  Dashboard.registerModule({
    id: 'reviews',
    title: '리뷰 체크',
    icon: 'check',
    size: 'full',
    description: '완료 현장의 사진촬영 → 리뷰 요청·작성 진행을 O/X 로 체크하고, 기한이 지난 건을 알려줘요. 계약현장현황에서 공사완료를 체크하면 현장이 자동으로 올라와요 (예시 데이터).',
    defaults: function () {
      return { v: 2, sample: true, owner: 'all', onlyOpen: false, items: [] };   // 예시 현장은 계약현장현황의 공사완료 현장에서 자동으로 생겨요
    },
    metric: function (ctx) {
      S.syncAll();
      var it = ctx.data.items || [], open = it.filter(function (x) { return x.review !== 'O'; }).length;
      return { label: '리뷰 미진행 현장' + (ctx.data.sample ? ' (예시)' : ''), value: open, unit: '건', note: '전체 ' + it.length + '건 중 리뷰 완료 ' + (it.length - open) + '건' };
    },
    render: function (el, ctx) {
      S.syncAll();   // (예전 예시 현장 정리도 여기서 먼저 해요)
      var h = ctx.h, d = ctx.data, items = d.items || [], tdy = ctx.today();
      var edit = null; items.forEach(function (x) { if (editingId != null && x.id === editingId) edit = x; });
      var owners = {}; items.forEach(function (x) { if (x.owner) owners[x.owner] = 1; }); var stf = S.staff(); var ownerList = Object.keys(owners).sort(function (a, b) { var i = stf.indexOf(a), j = stf.indexOf(b); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); });
      var rows = items.filter(function (x) { return (d.owner === 'all' || x.owner === d.owner) && (!d.onlyOpen || x.photo !== 'O' || x.review !== 'O'); }).sort(function (a, b) { return a.code - b.code; });
      var sum = ownerList.map(function (o) { var m = items.filter(function (x) { return x.owner === o; }); return { o: o, n: m.length, p: m.filter(function (x) { return x.photo === 'O'; }).length, r: m.filter(function (x) { return x.review === 'O'; }).length }; });
      var late = items.filter(function (x) { return (x.photo !== 'O' && x.photoDue && x.photoDue < tdy) || (x.review !== 'O' && x.reviewDue && x.reviewDue < tdy); }).length;
      var ex = edit || { code: '', site: '', owner: '', photo: 'X', photoDue: '', review: 'X', reviewDue: '', note: '' };
      var mx = 0; items.forEach(function (x) { if (x.code > mx) mx = x.code; });
      function step(x, key, dueKey, label) {
        var ok = x[key] === 'O', dd = dday(x[dueKey], tdy), over = !ok && dd != null && dd < 0;
        return '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><button type="button" class="btn small ' + (ok ? 'on' : '') + '" data-flip="' + x.id + ':' + key + '" aria-pressed="' + ok + '" style="min-width:96px">' + (ok ? '✓ ' : '○ ') + h(label) + ' ' + h(x[key]) + '</button>' +
          (x[dueKey] ? '<span class="small ' + (over ? 'check-bad' : 'muted') + '">' + h(x[dueKey].slice(5)) + (ok ? '' : (dd === 0 ? ' · 오늘 마감' : (dd < 0 ? ' · ' + (-dd) + '일 지남' : ' · D-' + dd))) + '</span>' : '') + '</div>';
      }
      el.innerHTML = '<div data-root>' +
        '<div class="sh-scroll"><table class="sh-table"><thead><tr><th>담당자</th><th>현장갯수</th><th>사진촬영</th><th>리뷰</th></tr></thead><tbody>' +
          (sum.length ? sum.map(function (s) { return '<tr><th scope="row">' + h(s.o) + '</th><td>' + s.n + '</td><td>' + s.p + '</td><td>' + s.r + '</td></tr>'; }).join('') : '<tr><td colspan="4" style="text-align:center">현장을 추가해 보세요</td></tr>') + '</tbody></table></div>' +
        (late ? '<p class="small check-bad" style="margin:4px 0">기한이 지난 미완료 현장 ' + late + '건</p>' : '') +
        '<div class="field" style="margin-top:8px"><select data-owner aria-label="담당자 필터" style="max-width:160px"><option value="all">전체 담당자</option>' + ownerList.map(function (o) { return '<option value="' + h(o) + '"' + (d.owner === o ? ' selected' : '') + '>' + h(o) + '</option>'; }).join('') + '</select>' +
          '<label class="inline small"><input type="checkbox" data-open' + (d.onlyOpen ? ' checked' : '') + '> 미완료만</label></div>' +
        (rows.length ? '<ul class="list" style="margin-top:4px">' + rows.map(function (x) {
          return '<li style="align-items:flex-start;flex-wrap:wrap"><span class="chip gray" style="margin-top:3px">#' + h(String(x.code)) + '</span><div class="grow" style="flex-basis:180px;display:grid;gap:5px"><div style="font-weight:700">' + h(x.site) + ' <span class="small muted">· ' + h(x.owner || '담당자 미정') + '</span>' + (x.link ? ' <span class="chip' + (x.orphan ? ' amber' : '') + '" title="계약현장현황의 공사완료 현장에서 자동으로 생긴 행이에요">' + (x.orphan ? '공사완료 해제됨' : '계약현장 연동') + '</span>' : '') + '</div>' +
            step(x, 'photo', 'photoDue', '사진촬영') + step(x, 'review', 'reviewDue', '리뷰') + (x.note ? '<div class="small muted" style="overflow-wrap:anywhere">' + h(x.note) + '</div>' : '') + '</div>' +
            '<button class="icon-btn" data-edit="' + x.id + '" aria-label="' + h(x.site) + ' 수정" title="수정">' + ctx.icon('edit') + '</button>' +
            '<button class="icon-btn" data-del="' + x.id + '" aria-label="' + h(x.site) + ' 삭제" title="삭제">' + ctx.icon('trash') + '</button></li>';
        }).join('') + '</ul>' : '<p class="empty" style="margin-top:8px">조건에 맞는 현장이 없어요.</p>') +
        '<details class="fold"' + (edit ? ' open' : '') + '><summary>' + (edit ? '현장 수정하기' : '현장 추가하기') + '</summary><form class="stack" data-form>' +
          '<div class="field"><input type="number" name="code" min="1" step="1" value="' + h(String(edit ? ex.code : mx + 1)) + '" aria-label="코드" placeholder="코드" style="max-width:90px"><input type="text" name="site" maxlength="60" required value="' + h(ex.site) + '" placeholder="현장명" aria-label="현장명" style="min-width:150px">' +
            '<select name="owner" aria-label="담당자" style="min-width:110px"><option value="">담당자 미정</option>' + S.staffPlus([ex.owner]).map(function (o) { return '<option value="' + h(o) + '"' + (o === ex.owner ? ' selected' : '') + '>' + h(o) + '</option>'; }).join('') + '</select></div>' +
          '<div class="field small" style="align-items:center"><label class="inline">사진촬영 <select name="photo"><option value="X"' + (ex.photo === 'X' ? ' selected' : '') + '>X</option><option value="O"' + (ex.photo === 'O' ? ' selected' : '') + '>O</option></select></label><input type="date" name="photoDue" value="' + h(ex.photoDue) + '" aria-label="사진촬영 기한" style="min-width:140px"></div>' +
          '<div class="field small" style="align-items:center"><label class="inline">리뷰진행 <select name="review"><option value="X"' + (ex.review === 'X' ? ' selected' : '') + '>X</option><option value="O"' + (ex.review === 'O' ? ' selected' : '') + '>O</option></select></label><input type="date" name="reviewDue" value="' + h(ex.reviewDue) + '" aria-label="리뷰진행 기한" style="min-width:140px"></div>' +
          '<input type="text" name="note" maxlength="120" value="' + h(ex.note) + '" placeholder="비고" aria-label="비고">' +
          '<div class="btn-row" style="justify-content:flex-start"><button class="btn primary small">' + (edit ? '수정 저장' : '추가') + '</button>' + (edit ? '<button type="button" class="btn small ghost" data-cancel>취소</button>' : '') + '</div></form></details>' +
        '<p class="data-note">' + (d.sample ? '지금 보이는 현장·담당자는 <b>(예시) 더미</b>예요. ' : '') + '버튼을 누르면 O/X가 바뀌고, 기한이 지났는데 X면 빨간색으로 알려줘요. 이 브라우저에만 저장돼요.</p></div>';

      var root = el.firstElementChild;
      var onSync = function () { ctx.rerender(); };
      window.addEventListener('sh-sync-reviews', onSync);
      ctx.onCleanup(function () { window.removeEventListener('sh-sync-reviews', onSync); });
      function find(id) { var r = null; items.forEach(function (x) { if (String(x.id) === String(id)) r = x; }); return r; }
      root.querySelector('[data-owner]').addEventListener('change', function (e) { d.owner = e.target.value; (ctx.save(d), window.dispatchEvent(new Event('sh-reviews-changed'))); });
      root.querySelector('[data-open]').addEventListener('change', function (e) { d.onlyOpen = e.target.checked; (ctx.save(d), window.dispatchEvent(new Event('sh-reviews-changed'))); });
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-flip]'))) { var k = b.dataset.flip.split(':'), x = find(k[0]); if (x) { x[k[1]] = x[k[1]] === 'O' ? 'X' : 'O'; x.touched = true; d.sample = false; (ctx.save(d), window.dispatchEvent(new Event('sh-reviews-changed'))); } }
        else if ((b = e.target.closest('[data-edit]'))) { var y = find(b.dataset.edit); editingId = y ? y.id : null; (ctx.save(d), window.dispatchEvent(new Event('sh-reviews-changed'))); }
        else if ((b = e.target.closest('[data-del]'))) { var z = find(b.dataset.del); if (z && confirm('"' + z.site + '" 현장을 지울까요?')) { d.items = items.filter(function (v) { return v !== z; }); editingId = null; d.sample = false; (ctx.save(d), window.dispatchEvent(new Event('sh-reviews-changed'))); } }
        else if (e.target.closest('[data-cancel]')) { editingId = null; (ctx.save(d), window.dispatchEvent(new Event('sh-reviews-changed'))); }
      });
      root.querySelector('[data-form]').addEventListener('submit', function (e) {
        e.preventDefault(); e.stopPropagation(); var fm = e.target, g = function (n) { return fm.elements.namedItem(n); };
        var site = g('site').value.trim(); if (!site) { ctx.toast('현장명을 적어 주세요'); return; }
        var rec = { code: Math.max(1, Math.round(Number(g('code').value) || mx + 1)), site: site, owner: g('owner').value.trim(), photo: g('photo').value === 'O' ? 'O' : 'X', photoDue: g('photoDue').value, review: g('review').value === 'O' ? 'O' : 'X', reviewDue: g('reviewDue').value, note: g('note').value.trim() };
        if (edit) { Object.keys(rec).forEach(function (k) { edit[k] = rec[k]; }); edit.touched = true; editingId = null; }
        else { var id = 0; items.forEach(function (v) { if (v.id > id) id = v.id; }); rec.id = id + 1; items.push(rec); }
        d.sample = false; (ctx.save(d), window.dispatchEvent(new Event('sh-reviews-changed')));
      });
    }
  });
})();
