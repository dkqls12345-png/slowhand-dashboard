/* 계약현장현황 — 계약한 현장의 최초계약공사금액·최종공사금액·증감, 공사완료일자와 공사완료 체크 (사업자용)
 * ● 상담고객 관리대장에서 상태값이 '계약완료'인 고객이 자동으로 현장 행으로 들어와요 (관리대장 고객 id 로 연결 → 중복 없음).
 *   최초계약공사금액 = 관리대장 계약가(만원), 최종공사금액은 따로 고치기 전까지 최초와 같아요. 금액·날짜는 고칠 수 있어요.
 * ● 공사완료를 체크하면 리뷰 체크에 그 현장이 자동으로 생겨요 (연동 규칙은 js/sh-util.js 의 syncAll).
 * ● 현장을 직접 추가할 수도 있어요. 처음 보이는 현장·고객·금액은 모두 '예시'(가짜)예요.
 * 내가 적은 내용은 이 브라우저(localStorage)에만 저장돼요. 파일에 실제 고객 정보를 적지 마세요(저장소가 공개예요). 모듈 id 는 예전 그대로 'contracts'. */
(function () {
  var S = window.SH;
  var FILTERS = [['all', '전체'], ['ing', '공사중'], ['done', '공사완료']];
  function fmt(n) { return (Number(n) || 0).toLocaleString('ko-KR'); }
  function sgn(n) { return n > 0 ? '+' + fmt(n) : n < 0 ? '-' + fmt(-n) : '±0'; }
  function stats(items) {
    var r = { n: items.length, done: 0, first: 0, final: 0 };
    items.forEach(function (x) { if (x.done) r.done++; r.first += Number(x.first) || 0; r.final += Number(x.final) || 0; });
    r.ing = r.n - r.done; r.diff = r.final - r.first; r.rate = r.n ? Math.round(r.done / r.n * 100) : 0; return r;
  }
  Dashboard.registerModule({
    id: 'contracts',
    title: '계약현장현황',
    icon: 'note',
    size: 'full',
    description: '상담고객 관리대장의 계약완료 고객이 자동으로 들어와요. 최초·최종 공사금액, 증감, 공사완료일자를 보고 공사완료를 체크하면 리뷰 체크에 현장이 자동으로 생겨요 (예시 데이터).',
    defaults: function () { return { v: 2, sample: true, seeded: false, filter: 'all', limit: 10, editId: null, items: [], legacy: [] }; },
    metric: function (ctx) {
      S.syncAll();
      var st = stats(ctx.data.items || []);
      return { label: '공사 완료율' + (ctx.data.sample ? ' (예시)' : ''), value: st.rate, unit: '%', note: '계약 현장 ' + st.n + '건 중 완료 ' + st.done + '건' };
    },
    render: function (el, ctx) {
      var h = ctx.h, d = ctx.data;
      S.syncAll();   // (예전 데이터 변환도 여기서 먼저 해요)
      var items = d.items || [], f = d.filter;
      if (['all', 'ing', 'done'].indexOf(f) < 0) f = d.filter = 'all';
      var st = stats(items), limit = d.limit || 10;
      var edit = null; items.forEach(function (x) { if (d.editId != null && String(x.id) === String(d.editId)) edit = x; });
      var shownAll = items.filter(function (x) { return f === 'all' || (f === 'ing' ? !x.done : x.done); }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
      var shown = shownAll.slice(0, limit);
      var tile = function (label, val, unit, extra) { return '<div style="background:#F7F9FC;border-radius:10px;padding:10px 12px"><div class="small muted">' + label + '</div><div class="metric-value"' + (extra || '') + '>' + val + '<small>' + unit + '</small></div></div>'; };
      var sm = d.sample ? ' (예시)' : '';
      var ex = edit || { site: '', owner: '', memo: '' };
      var linked = !!(edit && edit.ledgerId != null);
      var fld = function (label, inner) { return '<label class="small muted" style="display:grid;gap:2px;min-width:0">' + label + inner + '</label>'; };
      var inpStyle = 'style="min-height:34px;padding:4px 8px;font-size:14px;color:var(--ink);width:100%;min-width:0"';

      el.innerHTML = '<div data-root>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:8px">' +
          tile('계약 현장' + sm, st.n, '건') + tile('공사중', st.ing, '건') + tile('공사완료', st.done, '건') +
          tile('완료율', '<span style="color:var(--primary-ink)">' + st.rate + '</span>', '%') + '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;margin-top:8px">' +
          tile('최초계약 합계', fmt(st.first), '만원') + tile('최종공사 합계', fmt(st.final), '만원') +
          tile('증감 합계 (최종-최초)', sgn(st.diff), '만원', ' style="color:' + (st.diff > 0 ? 'var(--green)' : st.diff < 0 ? 'var(--red)' : 'inherit') + '"') + '</div>' +

        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin:14px 0 4px"><b class="small">계약 현장 목록 (' + shownAll.length + '건)</b>' +
          '<select data-filter aria-label="공사 상태 필터" style="max-width:140px">' + FILTERS.map(function (p) { return '<option value="' + p[0] + '"' + (f === p[0] ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + '</select></div>' +
        (shown.length ? '<ul class="list">' + shown.map(function (x) {
          var diff = (Number(x.final) || 0) - (Number(x.first) || 0), id = h(String(x.id)), orphan = x.orphan;
          return '<li style="display:block" data-row="' + id + '">' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
              '<label style="display:inline-flex;align-items:center;gap:6px;font-weight:700;min-height:36px"><input type="checkbox" data-done="' + id + '"' + (x.done ? ' checked' : '') + ' aria-label="' + h(x.site) + ' 공사완료"> 공사완료</label>' +
              '<b class="grow" style="min-width:120px;overflow-wrap:anywhere">' + h(x.site) + '</b>' +
              (x.ledgerId != null ? '<span class="chip" title="상담고객 관리대장의 계약완료 고객과 연결돼 있어요">관리대장 연동</span>' : '<span class="chip gray">직접 추가</span>') +
              '<span class="chip ' + (x.done ? 'green' : 'amber') + '">' + (x.done ? '공사완료' : '공사중') + '</span>' +
              (x.owner ? '<span class="small muted">' + h(x.owner) + '</span>' : '') +
              '<button class="icon-btn" data-edit="' + id + '" aria-label="' + h(x.site) + ' 수정" title="이름·담당자·메모 수정">' + ctx.icon('edit') + '</button>' +
              ((x.ledgerId == null || orphan) ? '<button class="icon-btn" data-del="' + id + '" aria-label="' + h(x.site) + ' 삭제" title="삭제">' + ctx.icon('trash') + '</button>' : '') +
            '</div>' +
            (orphan ? '<p class="small check-bad" style="margin:2px 0">관리대장에서 계약완료 상태가 풀렸어요. 직접 고친 내용이 있어 행을 남겨 뒀어요. 필요 없으면 삭제하세요.</p>' : '') +
            '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(128px,1fr));gap:6px;margin-top:4px">' +
              fld('최초계약공사금액(만원)', '<input type="number" min="0" step="1" data-f="first" data-id="' + id + '" value="' + h(String(x.first)) + '" ' + inpStyle + '>') +
              fld('최종공사금액(만원)', '<input type="number" min="0" step="1" data-f="final" data-id="' + id + '" value="' + h(String(x.final)) + '" ' + inpStyle + '>') +
              fld('증감액(최종-최초)', '<div style="min-height:34px;display:flex;align-items:center;font-size:14px;font-weight:800;color:' + (diff > 0 ? 'var(--green)' : diff < 0 ? 'var(--red)' : 'var(--muted)') + '">' + sgn(diff) + '만원</div>') +
              fld('계약일', '<input type="date" data-f="date" data-id="' + id + '" value="' + h(x.date || '') + '" ' + inpStyle + '>') +
              fld('공사완료일자', '<input type="date" data-f="doneDate" data-id="' + id + '" value="' + h(x.doneDate || '') + '" ' + inpStyle + '>') +
            '</div>' + (x.memo ? '<div class="small muted" style="overflow-wrap:anywhere;margin-top:3px">' + h(x.memo) + '</div>' : '') + '</li>';
        }).join('') + '</ul>' + (shownAll.length > shown.length ? '<div style="text-align:center;margin-top:6px"><button type="button" class="btn small" data-more>더 보기 (' + (shownAll.length - shown.length) + '건 남음)</button></div>' : '')
          : '<p class="empty" style="margin-top:8px">' + (items.length ? '이 상태의 현장이 없어요.' : '아직 계약 현장이 없어요. 상담고객 관리대장에서 상태값을 \'계약완료\'로 바꾸면 자동으로 들어와요.') + '</p>') +

        '<details class="fold"' + (edit ? ' open' : '') + '><summary>' + (edit ? '현장 수정하기' : '현장 직접 추가하기') + '</summary>' +
          '<form class="stack" data-form>' +
            '<input type="text" name="site" maxlength="60" required placeholder="현장 / 고객명 (예: ○○아파트 32평)" aria-label="현장 또는 고객명" value="' + h(ex.site) + '"' + (linked ? ' readonly' : '') + '>' +
            '<div class="field"><select name="owner" aria-label="담당자"' + (linked ? ' disabled' : '') + ' style="min-width:130px"><option value="">담당자 미정</option>' + S.staffPlus([ex.owner]).map(function (o) { return '<option value="' + h(o) + '"' + (o === ex.owner ? ' selected' : '') + '>' + h(o) + '</option>'; }).join('') + '</select>' +
              (edit ? '' : '<input type="number" name="first" min="0" step="1" required placeholder="최초계약공사금액(만원)" aria-label="최초계약공사금액(만원)" style="min-width:170px"><input type="date" name="date" aria-label="계약일" value="' + h(ctx.today()) + '" style="min-width:140px">') + '</div>' +
            '<input type="text" name="memo" maxlength="100" placeholder="메모 (선택)" aria-label="메모" value="' + h(ex.memo || '') + '">' +
            (linked ? '<p class="small muted" style="margin:0">관리대장 연동 현장의 이름·담당자는 관리대장에서 바꿔요. 금액·날짜는 위 목록에서 바로 고쳐요.</p>' : '') +
            '<div class="btn-row" style="justify-content:flex-start"><button class="btn primary small">' + (edit ? '수정 저장' : '추가') + '</button>' + (edit ? '<button type="button" class="btn small ghost" data-cancel>취소</button>' : '') + '</div>' +
          '</form></details>' +
        ((d.legacy || []).length ? '<details class="fold"><summary>이전 견적 기록 ' + d.legacy.length + '건 (계약 전 단계로 남아 있던 것)</summary><ul class="list">' + d.legacy.map(function (x, i) {
          return '<li><span class="grow small" style="overflow-wrap:anywhere"><b>' + h(x.site) + '</b> · ' + fmt(x.amount) + '만원 · ' + h(x.status) + ' · ' + h(x.date || '') + '</span><button class="icon-btn" data-ldel="' + i + '" aria-label="' + h(x.site) + ' 기록 삭제" title="삭제">' + ctx.icon('trash') + '</button></li>';
        }).join('') + '</ul></details>' : '') +
        '<p class="data-note">' + (d.sample ? '지금 보이는 현장·고객·금액은 모두 <b>예시</b>예요. ' : '') + '금액 단위는 만원 · 증감 = 최종공사금액 - 최초계약공사금액 · 완료율 = 공사완료 ÷ 계약 현장 · 공사완료를 체크하면 리뷰 체크에 자동으로 올라가요(사진촬영 기한 완료일+7일, 리뷰 기한 +14일) · 이 브라우저에만 저장돼요.</p></div>';

      var root = el.firstElementChild;   // 카드(el)는 다시 그려도 그대로라서, 이벤트는 매번 새로 만든 root 에 걸어요
      function find(id) { var r = null; (d.items || []).forEach(function (x) { if (String(x.id) === String(id)) r = x; }); return r; }
      function commit(x) { if (x) x.manual = true; d.sample = false; S.contractsChanged(); ctx.save(d); }
      el.querySelector('[data-filter]').addEventListener('change', function (e) { d.filter = e.target.value; d.limit = 10; ctx.save(d); });
      root.addEventListener('change', function (e) {
        var t = e.target, x;
        if (t.matches('[data-done]')) {
          x = find(t.dataset.done); if (!x) return;
          x.done = t.checked;
          if (x.done && !x.doneDate) x.doneDate = ctx.today();      // 비어 있으면 오늘 날짜로 (고칠 수 있어요)
          if (!x.done) x.doneDate = '';                              // 체크를 풀면 완료일도 비워요
          commit(x); return;
        }
        if (!t.matches('[data-f]')) return;
        x = find(t.dataset.id); if (!x) return; var k = t.dataset.f, ed = x.edited || (x.edited = {});
        if (k === 'first' || k === 'final') {
          var n = Number(t.value); if (t.value === '' || !isFinite(n) || n < 0) { ctx.toast('금액을 확인해 주세요 (0 이상 숫자)'); ctx.save(d); return; }
          n = Math.round(n);
          if (k === 'first') { x.first = n; ed.first = true; if (!ed.final) x.final = n; } else { x.final = n; ed.final = true; }
        } else if (k === 'date') { x.date = t.value; ed.date = true; }
        else if (k === 'doneDate') { x.doneDate = t.value; }
        commit(x);
      });
      root.addEventListener('click', function (e) {
        var b, x;
        if ((b = e.target.closest('[data-edit]'))) { d.editId = b.dataset.edit; ctx.save(d); var fw = el.querySelector('details.fold'); if (fw && fw.scrollIntoView) fw.scrollIntoView({ block: 'center' }); }
        else if ((b = e.target.closest('[data-del]'))) { x = find(b.dataset.del); if (x && confirm('"' + x.site + '" 현장을 지울까요?' + (x.done ? '\n(이 현장으로 자동 생성된 리뷰 체크 행은 손대지 않았으면 같이 지워지고, 이미 진행했으면 남아요)' : ''))) { d.items = (d.items || []).filter(function (y) { return y !== x; }); d.editId = null; d.sample = false; S.contractsChanged(); ctx.save(d); } }
        else if (e.target.closest('[data-cancel]')) { d.editId = null; ctx.save(d); }
        else if (e.target.closest('[data-more]')) { d.limit = (d.limit || 10) + 10; ctx.save(d); }
        else if ((b = e.target.closest('[data-ldel]'))) { var i = Number(b.dataset.ldel); if (confirm('이 이전 견적 기록을 지울까요?')) { d.legacy.splice(i, 1); ctx.save(d); } }
      });
      el.querySelector('[data-form]').addEventListener('submit', function (e) {
        e.preventDefault(); e.stopPropagation(); var fm = e.target, g = function (n) { return fm.elements.namedItem(n); };
        var site = g('site').value.trim(); if (!site) { ctx.toast('현장/고객명을 적어 주세요'); return; }
        if (edit) {
          if (!linked) { edit.site = site; edit.owner = g('owner').value; }
          edit.memo = g('memo').value.trim(); d.editId = null; commit(edit); return;
        }
        var amt = Number(g('first').value); if (g('first').value === '' || !isFinite(amt) || amt < 0) { ctx.toast('최초계약공사금액을 확인해 주세요'); return; }
        var mx = 0; (d.items || []).forEach(function (y) { if (Number(y.id) > mx) mx = Number(y.id); });
        var rec = { id: mx + 1, site: site, ledgerId: null, owner: g('owner').value, first: Math.round(amt), final: Math.round(amt), date: g('date').value || ctx.today(), doneDate: '', done: false, memo: g('memo').value.trim(), edited: {}, manual: true };
        d.items = d.items || []; d.items.push(rec); commit(rec);
      });
      var onC = function (e) { if (e.detail && e.detail.src === 'contracts') return; ctx.rerender(); };
      window.addEventListener('sh-contracts-changed', onC);
      ctx.onCleanup(function () { window.removeEventListener('sh-contracts-changed', onC); });
    }
  });
})();
