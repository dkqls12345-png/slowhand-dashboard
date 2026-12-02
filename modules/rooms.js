/* 미팅룸 예약 — 시트 '미팅룸 예약' 탭(가로: 날짜 / 세로: 미팅룸·자재존·테이블)의 구조를 따라요. (사업자용)
 * 시트의 칸에는 "시간 이름 (목적)" 형식(예: 11:00 ○○○ (초도))으로 적어요. 여기서는 날짜·시간·공간·예약자·목적(초도/견적/자재/계약)·메모로 나눠 관리해요.
 * 공간: 미팅룸1·2·3 / 자재존 A·B / 매니저님 테이블 / 직원 테이블. 같은 공간·같은 시간이 겹치면 경고해요.
 * 담당자·고객명은 전부 '(예시)' 더미예요(고객명 칸이 없던 예전 저장 데이터는 빈 값으로 보여요). 직접 적은 내용은 이 브라우저(localStorage)에만 저장돼요. */
(function () {
  var S = window.SH, editingId = null;
  var ROOMS = ['미팅룸1', '미팅룸2', '미팅룸3', '자재존 A', '자재존 B', '매니저님 테이블', '직원 테이블'];
  var PURPOSE = ['초도', '견적', '자재', '계약', '기타'];
  var PTONE = { '초도': '', '견적': 'amber', '자재': 'gray', '계약': 'green', '기타': 'gray' };
  var PCLS = { '초도': 'first', '견적': 'quote', '자재': 'mat', '계약': 'deal', '기타': 'etc' };
  var DUR = [30, 60, 90, 120, 180];
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  function toMin(t) { var p = (t || '00:00').split(':'); return (+p[0]) * 60 + (+p[1] || 0); }
  function hhmm(m) { return S.pad(Math.floor(m / 60) % 24) + ':' + S.pad(m % 60); }
  function dlabel(s) { var p = s.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]); return (+p[1]) + '월 ' + (+p[2]) + '일 [' + DOW[d.getDay()] + ']'; }
  function overlaps(a, b) { return a.date === b.date && a.room === b.room && a.id !== b.id && toMin(a.time) < toMin(b.time) + b.dur && toMin(b.time) < toMin(a.time) + a.dur; }
  function conflictsOf(list, x) { return list.filter(function (y) { return overlaps(x, y); }); }

  function makeDefaults() {
      var t = S.today(), mk = function (n, time, room, who, purpose, memo, dur, cust) { return { id: 0, date: S.addDays(t, n), time: time, dur: dur || 60, room: room, who: who, customer: cust || '', purpose: purpose, memo: memo || '' }; };
      var items = [mk(0, '10:00', '미팅룸1', '담당자A', '초도', '', 60, '예시고객 01'), mk(0, '13:00', '미팅룸1', '담당자B', '견적', '', 60, '예시고객 02'), mk(0, '11:00', '미팅룸2', '담당자C', '계약', '', 90, '예시고객 03'), mk(0, '14:30', '자재존 A', '담당자A', '자재', '', 60, '예시고객 01'),
        mk(1, '11:00', '미팅룸1', '담당자D', '초도', '', 60, '예시고객 04'), mk(1, '15:00', '미팅룸3', '담당자B', '견적', '', 60, '예시고객 05'), mk(1, '16:00', '자재존 B', '담당자C', '자재', '', 60, '예시고객 03'),
        mk(2, '10:30', '미팅룸2', '담당자A', '초도', '', 60, '예시고객 06'), mk(2, '14:00', '미팅룸2', '담당자E', '견적', '', 60, '예시고객 07'), mk(3, '13:00', '미팅룸1', '담당자F', '계약', '(예시) 계약서 준비', 90, '예시고객 08'), mk(4, '11:00', '매니저님 테이블', '담당자B', '기타', '', 60, '예시고객 09'),
        mk(-1, '15:00', '미팅룸3', '담당자D', '초도', '', 60, '예시고객 10'), mk(-2, '11:00', '미팅룸1', '담당자C', '견적', '', 60, '예시고객 11')];
      items.forEach(function (x, i) { x.id = i + 1; });
      return { sample: true, day: '', purpose: 'all', items: items };
    }

  Dashboard.registerModule({
    id: 'rooms',
    title: '미팅룸 예약',
    icon: 'calendar',
    size: 'full',
    description: '미팅룸·자재존·테이블의 날짜·시간별 예약을 관리하고, 같은 시간이 겹치면 경고해요 (예시 예약자).',
    defaults: makeDefaults,
    metric: function (ctx) {
      var t = ctx.today(), n = (ctx.data.items || []).filter(function (x) { return x.date === t; }).length;
      return { label: '오늘 미팅룸 예약' + (ctx.data.sample ? ' (예시)' : ''), value: n, unit: '건', note: '이번 주 ' + (ctx.data.items || []).filter(function (x) { return x.date >= t && x.date <= S.addDays(t, 6); }).length + '건' };
    },
    render: function (el, ctx) {
      var h = ctx.h, d = ctx.data, items = d.items || [], tdy = ctx.today(), day = d.day || tdy;
      // 예전에 저장된 '예시 그대로' 데이터에는 고객명이 없어요 → 고객명이 든 새 예시로 바꿔요 (직접 입력한 데이터는 그대로 둬요)
      var staffNow = S.staff(), fixed = false; items.forEach(function (x) { var bn = S.baseName(x.who); if (bn !== x.who && staffNow.indexOf(bn) >= 0) { x.who = bn; fixed = true; } }); if (fixed) ctx.saveQuiet(d);
      if (d.sample && items.length && !items.some(function (x) { return x.customer; })) { d.items = items = makeDefaults().items; ctx.saveQuiet(d); }
      var edit = null; items.forEach(function (x) { if (editingId != null && x.id === editingId) edit = x; });
      var week = []; for (var i = 0; i < 7; i++) week.push(S.addDays(day, i));   // 선택한 날부터 7일 (오늘을 고르면 오늘이 맨 왼쪽)
      var dayItems = items.filter(function (x) { return x.date === day && (d.purpose === 'all' || x.purpose === d.purpose); }).sort(function (a, b) { return toMin(a.time) - toMin(b.time); });
      var conflictN = 0; dayItems.forEach(function (x) { if (conflictsOf(items, x).length) conflictN++; });
      var ex = edit || { date: day, time: '10:00', dur: 60, room: ROOMS[0], who: '', customer: '', purpose: '초도', memo: '' };
      function opt(list, sel) { return list.map(function (s) { return '<option value="' + h(String(s)) + '"' + (String(s) === String(sel) ? ' selected' : '') + '>' + h(String(s)) + '</option>'; }).join(''); }

      el.innerHTML = '<div data-root>' +
        '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><button class="btn small" data-day="-1" aria-label="전날">‹</button><input type="date" data-date value="' + h(day) + '" aria-label="날짜 선택" style="max-width:150px"><button class="btn small" data-day="1" aria-label="다음 날">›</button><button class="btn small ghost" data-today>오늘</button>' +
          '<select data-purpose aria-label="목적 필터" style="max-width:120px;margin-left:auto"><option value="all">전체 목적</option>' + opt(PURPOSE, d.purpose) + '</select></div>' +
        '<p class="small muted" style="margin:8px 0 2px">주간 한눈에 · 예약을 누르면 수정할 수 있어요 (옆으로 밀어 보세요)</p>' +
        '<div class="sh-scroll"><table class="sh-table rm-week" aria-label="주간 예약 현황"><thead><tr><th>공간</th>' + week.map(function (w) { var p = w.split('-'); return '<th class="' + (w === tdy ? 'rm-today' : '') + '"><button type="button" data-pick="' + w + '" style="border:0;background:' + (w === day ? 'var(--soft)' : 'transparent') + ';border-radius:6px;padding:2px 6px;font-weight:' + (w === tdy ? 800 : 700) + ';cursor:pointer;color:inherit;text-decoration:' + (w === day ? 'underline' : 'none') + '">' + (+p[1]) + '/' + (+p[2]) + '(' + DOW[new Date(+p[0], +p[1] - 1, +p[2]).getDay()] + ')' + (w === tdy ? ' 오늘' : '') + '</button></th>'; }).join('') + '</tr></thead><tbody>' +
          ROOMS.map(function (r) { return '<tr><th scope="row">' + h(r) + '</th>' + week.map(function (w) {
            var cell = items.filter(function (x) { return x.room === r && x.date === w && (d.purpose === 'all' || x.purpose === d.purpose); }).sort(function (a, b) { return toMin(a.time) - toMin(b.time); });
            return '<td class="rm-cell ' + (w === tdy ? 'rm-today' : '') + '">' + (cell.length ? cell.map(function (x) {
              var cf = conflictsOf(items, x).length;
              return '<button type="button" class="rm-chip p-' + h(PCLS[x.purpose] || 'etc') + (cf ? ' conflict' : '') + '" data-edit="' + x.id + '" title="눌러서 수정"><b>' + h(x.time) + '–' + h(hhmm(toMin(x.time) + x.dur)) + '</b><span>' + h(x.who || '담당자 미정') + '</span>' + (x.customer ? '<span class="rm-cust">' + h(x.customer) + '</span>' : '') + '<em>' + h(x.purpose) + (cf ? ' · 겹침' : '') + '</em></button>';
            }).join('') : '<span class="rm-empty">·</span>') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0 2px"><b>' + h(dlabel(day)) + (day === tdy ? ' · 오늘' : '') + '</b><span class="small muted">예약 ' + dayItems.length + '건</span></div>' +
        (conflictN ? '<p class="small check-bad" style="margin:2px 0 6px">⚠ 시간이 겹치는 예약이 있어요 (' + conflictN + '건)</p>' : '') +
        (dayItems.length ? ROOMS.concat(items.map(function (x) { return x.room; }).filter(function (r) { return ROOMS.indexOf(r) < 0; }).filter(function (r, i, a) { return a.indexOf(r) === i; })).map(function (r) {
          var list = dayItems.filter(function (x) { return x.room === r; }); if (!list.length) return '';
          return '<div style="margin:6px 0"><div class="small muted" style="font-weight:700">' + h(r) + '</div><ul class="list">' + list.map(function (x) {
            var cf = conflictsOf(items, x).length;
            return '<li style="align-items:flex-start"><span style="font-weight:800;font-variant-numeric:tabular-nums;min-width:92px;flex:none">' + h(x.time) + '–' + h(hhmm(toMin(x.time) + x.dur)) + '</span><div class="grow"><b>' + h(x.who || '담당자 미정') + '</b>' + (x.customer ? ' <span class="small">· 고객 ' + h(x.customer) + '</span>' : '') + ' <span class="chip ' + (PTONE[x.purpose] || 'gray') + '">' + h(x.purpose) + '</span>' + (cf ? ' <span class="chip red">시간 겹침</span>' : '') + (x.memo ? '<div class="small muted" style="overflow-wrap:anywhere">' + h(x.memo) + '</div>' : '') + '</div>' +
              '<button class="icon-btn" data-edit="' + x.id + '" aria-label="예약 수정" title="수정">' + ctx.icon('edit') + '</button><button class="icon-btn" data-del="' + x.id + '" aria-label="예약 삭제" title="삭제">' + ctx.icon('trash') + '</button></li>';
          }).join('') + '</ul></div>';
        }).join('') : '<p class="empty" style="margin-top:6px">이 날은 예약이 없어요.</p>') +
        '<details class="fold"' + (edit ? ' open' : '') + '><summary>' + (edit ? '예약 수정하기' : '예약 추가하기') + '</summary><form class="stack" data-form>' +
          '<div class="field"><input type="date" name="date" required value="' + h(ex.date) + '" aria-label="날짜" style="min-width:140px"><input type="time" name="time" required value="' + h(ex.time) + '" aria-label="시작 시간" style="min-width:110px">' +
            '<select name="dur" aria-label="이용 시간(분)" style="min-width:90px">' + DUR.map(function (m) { return '<option value="' + m + '"' + (m === ex.dur ? ' selected' : '') + '>' + m + '분</option>'; }).join('') + '</select></div>' +
          '<div class="field"><select name="room" aria-label="공간" style="min-width:130px">' + opt(ROOMS.indexOf(ex.room) < 0 ? ROOMS.concat([ex.room]) : ROOMS, ex.room) + '</select><select name="purpose" aria-label="목적" style="min-width:90px">' + opt(PURPOSE, ex.purpose) + '</select></div>' +
          '<div class="field"><select name="who" required aria-label="담당자" style="min-width:140px"><option value="">담당자 선택</option>' + opt(S.staffPlus([ex.who]), ex.who) + '</select><input type="text" name="customer" maxlength="30" value="' + h(ex.customer || '') + '" placeholder="고객명 (더미 이름만)" aria-label="고객명" style="min-width:140px"></div><input type="text" name="memo" maxlength="100" value="' + h(ex.memo) + '" placeholder="메모 (선택)" aria-label="메모">' +
          '<div class="btn-row" style="justify-content:flex-start"><button class="btn primary small">' + (edit ? '수정 저장' : '예약') + '</button>' + (edit ? '<button type="button" class="btn small ghost" data-cancel>취소</button>' : '') + '</div></form></details>' +
        '<p class="data-note">' + (d.sample ? '지금 보이는 예약자·예약은 <b>(예시) 더미</b>예요. ' : '') + '같은 공간에서 이용 시간이 겹치면 빨간 표시와 확인 창이 떠요. 이 브라우저에만 저장돼요.</p></div>';

      var root = el.firstElementChild;
      function find(id) { var r = null; items.forEach(function (x) { if (String(x.id) === String(id)) r = x; }); return r; }
      function go(s) { d.day = s; ctx.save(d); }
      root.querySelector('[data-date]').addEventListener('change', function (e) { if (e.target.value) go(e.target.value); });
      root.querySelector('[data-purpose]').addEventListener('change', function (e) { d.purpose = e.target.value; ctx.save(d); });
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-day]'))) go(S.addDays(day, Number(b.dataset.day)));
        else if (e.target.closest('[data-today]')) go(tdy);
        else if ((b = e.target.closest('[data-pick]'))) go(b.dataset.pick);
        else if ((b = e.target.closest('[data-edit]'))) { var y = find(b.dataset.edit); editingId = y ? y.id : null; if (y) d.day = y.date; ctx.save(d); var fw = el.querySelector('[data-form]'); if (fw && fw.scrollIntoView) fw.scrollIntoView({ block: 'center' }); }
        else if ((b = e.target.closest('[data-del]'))) { var z = find(b.dataset.del); if (z && confirm(z.time + ' ' + z.room + ' 예약을 지울까요?')) { d.items = items.filter(function (v) { return v !== z; }); editingId = null; d.sample = false; ctx.save(d); } }
        else if (e.target.closest('[data-cancel]')) { editingId = null; ctx.save(d); }
      });
      root.querySelector('[data-form]').addEventListener('submit', function (e) {
        e.preventDefault(); e.stopPropagation(); var fm = e.target, g = function (n) { return fm.elements.namedItem(n); };
        var who = g('who').value; if (!who) { ctx.toast('담당자를 선택해 주세요'); return; }
        var rec = { date: g('date').value, time: g('time').value, dur: Number(g('dur').value) || 60, room: g('room').value, who: who, customer: g('customer').value.trim(), purpose: PURPOSE.indexOf(g('purpose').value) >= 0 ? g('purpose').value : '기타', memo: g('memo').value.trim(), id: edit ? edit.id : -1 };
        if (!rec.date || !rec.time) { ctx.toast('날짜와 시간을 확인해 주세요'); return; }
        var cf = conflictsOf(items, rec);
        if (cf.length && !confirm('⚠ ' + rec.room + ' ' + cf[0].time + ' 예약(' + (cf[0].who || '담당자 미정') + ')과 시간이 겹쳐요. 그래도 저장할까요?')) return;
        if (edit) { Object.keys(rec).forEach(function (k) { if (k !== 'id') edit[k] = rec[k]; }); editingId = null; }
        else { var id = 0; items.forEach(function (v) { if (v.id > id) id = v.id; }); rec.id = id + 1; items.push(rec); }
        d.day = rec.date; d.sample = false; ctx.save(d);
      });
    }
  });
})();
