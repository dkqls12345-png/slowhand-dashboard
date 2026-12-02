/* 상담고객 관리대장 — 시트 '상담고객 관리대장' 탭의 컬럼 구조를 그대로 따라요. (사업자용)
 * 컬럼: 상담신청일 · 고객명 · 연락처 · 주소 · 상태값 · 담당자 · 예산 · 견적가 · 계약가(vat+) · 대면상담차수 · 계약완료일 · 공사시작일 ·
 *       대면예정(해피콜완료) · 1차 대면예정(명함전송) · 2차 대면완료 후(동영상전송) · AS-IS 대면완료일 · TO-BE 다음차수 대면일 ·
 *       리드타임(자동) · 상태 결과값(자동) · 진행상황 · 상권(주소 앞 7글자, 자동) · 평형 · 채널
 * 고객명·연락처·주소는 전부 '(예시)' 더미예요. 직접 적은 내용은 이 브라우저(localStorage)에만 저장돼요. 실제 고객 정보를 파일에 적지 마세요(공개 저장소). */
(function () {
  var S = window.SH, openIds = {}, editingId = null;
  var TONE = { '수락대기': 'gray', '상담거절': 'gray', '미대면종료': 'gray', '매칭완료': '', '대면상담예정': 'amber', '대면상담완료': 'amber', '계약실패': 'red', '계약완료': 'green' };
  var LTONE = { '정상': 'green', '주의': 'amber', '경고': 'red', '대면일자 미작성': 'red' };
  function mw(n) { return n ? Math.round(n / 10000).toLocaleString('ko-KR') + '만원' : '-'; }
  function toWon(v) { var n = Number(v); return isFinite(n) && v !== '' ? Math.round(n * 10000) : 0; }
  function toMan(n) { return n ? String(Math.round(n / 10000)) : ''; }

  Dashboard.registerModule({
    id: 'ledger',
    title: '상담고객 관리대장',
    icon: 'note',
    size: 'full',
    description: '상담 신청 고객(예시)의 상태·담당자·견적/계약가·대면 일정과 리드타임을 관리해요. 퍼널별 지표가 이 데이터로 계산돼요.',
    defaults: function () { return { sample: true, f: { status: 'all', owner: 'all', channel: 'all', q: '' }, limit: 12, items: S.sampleLedger() }; },
    render: function (el, ctx) {
      var h = ctx.h, d = ctx.data, items = d.items || [], f = d.f || (d.f = { status: 'all', owner: 'all', channel: 'all', q: '' });
      var owners = {}, chans = {}; S.staff().forEach(function (o) { owners[o] = 1; }); S.CHANNELS.forEach(function (c) { chans[c] = 1; });
      items.forEach(function (r) { if (r.owner) owners[r.owner] = 1; if (r.channel) chans[r.channel] = 1; });
      var ownerList = Object.keys(owners), chanList = Object.keys(chans);
      var q = (f.q || '').trim().toLowerCase();
      var rows = items.filter(function (r) {
        return (f.status === 'all' || r.status === f.status) && (f.owner === 'all' || r.owner === f.owner) && (f.channel === 'all' || r.channel === f.channel) &&
          (!q || (r.name + ' ' + r.addr + ' ' + r.memo + ' ' + r.phone).toLowerCase().indexOf(q) >= 0);
      }).sort(function (a, b) { return a.date < b.date ? 1 : (a.date > b.date ? -1 : b.id - a.id); });
      var shown = rows.slice(0, d.limit || 12);
      var cnt = {}; S.STATUS.forEach(function (s) { cnt[s] = 0; }); items.forEach(function (r) { if (cnt[r.status] != null) cnt[r.status]++; });
      if (S.pendingAdd) editingId = null;   // 플로팅 버튼의 '상담 고객 추가'로 왔으면 수정 중이던 건 접고 새 입력 폼으로
      var edit = null; items.forEach(function (r) { if (editingId != null && r.id === editingId) edit = r; });
      var ex = edit || { date: ctx.today(), name: '', phone: '', addr: '', status: '수락대기', owner: '', budget: 0, quote: 0, price: 0, round: '', doneDate: '', startDate: '', callDone: false, cardSent: false, videoSent: false, asis: '', tobe: '', memo: '', size: '', channel: '' };
      function opt(list, sel, blank) { return (blank ? '<option value="">' + h(blank) + '</option>' : '') + list.map(function (s) { return '<option value="' + h(s) + '"' + (s === sel ? ' selected' : '') + '>' + h(s) + '</option>'; }).join(''); }
      function fld(label, inner) { return '<label class="small" style="display:grid;gap:3px;min-width:0"><span class="muted">' + h(label) + '</span>' + inner + '</label>'; }
      function inp(name, type, val, extra) { return '<input type="' + type + '" name="' + name + '" value="' + h(String(val == null ? '' : val)) + '" ' + (extra || '') + '>'; }
      var warn = items.filter(function (r) { var l = S.leadState(r); return l === '경고' || l === '대면일자 미작성'; }).length;

      el.innerHTML = '<div data-root>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><span class="small">전체 <b>' + items.length + '</b>건</span>' +
          S.STATUS.filter(function (s) { return cnt[s]; }).map(function (s) { return '<span class="chip ' + TONE[s] + '">' + h(s) + ' ' + cnt[s] + '</span>'; }).join('') +
          (warn ? '<span class="chip red">대면 후 지연 ' + warn + '건</span>' : '') + '</div>' +
        '<div class="field" style="margin-top:10px">' +
          '<select data-f="status" aria-label="상태 필터" style="min-width:110px"><option value="all">전체 상태</option>' + opt(S.STATUS, f.status) + '</select>' +
          '<select data-f="owner" aria-label="담당자 필터" style="min-width:110px"><option value="all">전체 담당자</option>' + opt(ownerList, f.owner) + '</select>' +
          '<select data-f="channel" aria-label="채널 필터" style="min-width:110px"><option value="all">전체 채널</option>' + opt(chanList, f.channel) + '</select>' +
          '<input type="search" data-f="q" value="' + h(f.q || '') + '" placeholder="이름·주소·메모 검색 후 Enter" aria-label="검색" style="min-width:150px;min-height:36px;padding:6px 10px;border:1px solid var(--line);border-radius:8px"></div>' +
        '<p class="small muted" style="margin:8px 0 2px">' + rows.length + '건 중 ' + shown.length + '건 표시</p>' +
        (shown.length ? '<div>' + shown.map(function (r) {
          var l = S.lead(r), ls = S.leadState(r);
          return '<details class="meeting" data-id="' + r.id + '"' + (openIds[r.id] ? ' open' : '') + ' style="border-bottom:1px solid #EEF1F5;padding:4px 0">' +
            '<summary style="cursor:pointer;display:flex;gap:6px;flex-wrap:wrap;align-items:center;min-height:40px"><b style="overflow-wrap:anywhere">' + h(r.name) + '</b>' +
              '<span class="chip ' + TONE[r.status] + '">' + h(r.status) + '</span><span class="small muted">' + h(r.date) + ' · ' + h(r.owner || '담당자 미정') + (r.channel ? ' · ' + h(r.channel) : '') + '</span>' +
              (ls ? '<span class="chip ' + (LTONE[ls] || 'gray') + '">' + (typeof l === 'number' ? h(l + '일 · ' + ls) : h(ls)) + '</span>' : '') + '</summary>' +
            '<div class="small" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:4px 12px;padding:6px 2px 8px">' +
              '<div><span class="muted">연락처</span> ' + h(r.phone) + '</div><div style="overflow-wrap:anywhere"><span class="muted">주소</span> ' + h(r.addr) + '</div>' +
              '<div><span class="muted">상권</span> ' + h((r.addr || '').slice(0, 7)) + '</div><div><span class="muted">평형</span> ' + h(r.size || '-') + '</div>' +
              '<div><span class="muted">예산</span> ' + mw(r.budget) + '</div><div><span class="muted">견적가</span> ' + mw(r.quote) + '</div>' +
              '<div><span class="muted">계약가(vat+)</span> ' + mw(r.price) + '</div><div><span class="muted">대면차수</span> ' + h(r.round || '-') + '</div>' +
              '<div><span class="muted">계약완료일</span> ' + h(r.doneDate || '-') + '</div><div><span class="muted">공사시작일</span> ' + h(r.startDate || '-') + '</div>' +
              '<div><span class="muted">AS-IS 대면완료</span> ' + h(r.asis || '-') + '</div><div><span class="muted">TO-BE 다음 대면</span> ' + h(r.tobe || '-') + '</div>' +
              '<div style="grid-column:1/-1;overflow-wrap:anywhere"><span class="muted">진행상황</span> ' + h(r.memo || '-') + '</div></div>' +
            '<div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center" class="small">' +
              [['callDone', '해피콜 완료'], ['cardSent', '명함 전송'], ['videoSent', '동영상 전송']].map(function (c) { return '<label class="inline" style="min-height:32px"><input type="checkbox" data-chk="' + c[0] + '" data-id="' + r.id + '"' + (r[c[0]] ? ' checked' : '') + '> ' + c[1] + '</label>'; }).join('') +
              '<span style="flex:1"></span><button class="btn small" data-edit="' + r.id + '">수정</button><button class="btn small danger" data-del="' + r.id + '">삭제</button></div></details>';
        }).join('') + '</div>' : '<p class="empty" style="margin-top:8px">조건에 맞는 고객이 없어요.</p>') +
        (rows.length > shown.length ? '<button class="btn small ghost" data-more style="margin-top:6px">더 보기 (+12)</button>' : '') +
        '<details class="fold" data-formwrap' + (edit ? ' open' : '') + '><summary>' + (edit ? '고객 수정하기' : '고객 추가하기') + '</summary>' +
          '<form class="stack" data-form><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px">' +
            fld('상담신청일', inp('date', 'date', ex.date, 'required')) + fld('고객명(더미)', inp('name', 'text', ex.name, 'required maxlength="30"')) +
            fld('연락처(더미)', inp('phone', 'text', ex.phone, 'maxlength="20"')) + fld('상태값', '<select name="status">' + opt(S.STATUS, ex.status) + '</select>') +
            fld('담당자', '<select name="owner"><option value="">담당자 미정</option>' + opt(S.staffPlus([ex.owner]), ex.owner) + '</select>') + fld('채널', inp('channel', 'text', ex.channel, 'maxlength="20" list="ledger-chans"')) +
            fld('평형', inp('size', 'text', ex.size, 'maxlength="10"')) + fld('대면상담차수', '<select name="round">' + opt(S.ROUNDS.slice(1), ex.round, '없음') + '</select>') +
            fld('예산(만원)', inp('budget', 'number', toMan(ex.budget), 'min="0" step="1"')) + fld('견적가(만원)', inp('quote', 'number', toMan(ex.quote), 'min="0" step="1"')) +
            fld('계약가 vat+(만원)', inp('price', 'number', toMan(ex.price), 'min="0" step="1"')) + fld('계약완료일', inp('doneDate', 'date', ex.doneDate)) +
            fld('공사시작일', inp('startDate', 'date', ex.startDate)) + fld('AS-IS 대면완료일', inp('asis', 'date', ex.asis)) + fld('TO-BE 다음 대면일', inp('tobe', 'date', ex.tobe)) +
          '</div>' +
          '<div style="display:flex;gap:12px;flex-wrap:wrap" class="small">' + [['callDone', '해피콜 완료'], ['cardSent', '명함 전송'], ['videoSent', '동영상 전송']].map(function (c) { return '<label class="inline"><input type="checkbox" name="' + c[0] + '"' + (ex[c[0]] ? ' checked' : '') + '> ' + c[1] + '</label>'; }).join('') + '</div>' +
          inp('addr', 'text', ex.addr, 'maxlength="80" placeholder="주소(더미)" aria-label="주소"') + inp('memo', 'text', ex.memo, 'maxlength="200" placeholder="진행상황 메모" aria-label="진행상황"') +
          '<datalist id="ledger-chans">' + chanList.map(function (o) { return '<option value="' + h(o) + '">'; }).join('') + '</datalist>' +
          '<div class="btn-row" style="justify-content:flex-start"><button class="btn primary small">' + (edit ? '수정 저장' : '추가') + '</button>' + (edit ? '<button type="button" class="btn small ghost" data-cancel>취소</button>' : '') + '</div></form></details>' +
        '<p class="data-note">' + (d.sample ? '지금 보이는 고객·연락처·주소·금액은 <b>모두 (예시) 더미</b>예요. ' : '') + '리드타임·상태 결과값은 시트 계산식 그대로 자동 계산해요(대면상담완료 고객만: 8일 미만 정상 · 14일 미만 주의 · 그 이상 경고). 입력한 내용은 이 브라우저에만 저장돼요. <b>실제 고객 정보는 공개 저장소 파일에 넣지 마세요.</b></p></div>';

      var root = el.firstElementChild;
      var openAdd = function () { var fw = el.querySelector('[data-formwrap]'); if (!fw) return; fw.open = true; if (fw.scrollIntoView) fw.scrollIntoView({ block: 'center' }); var nm = fw.querySelector('input[name=name]'); if (nm) nm.focus({ preventScroll: true }); };
      if (S.pendingAdd) { S.pendingAdd = false; setTimeout(openAdd, 60); }
      var onAdd = function () { if (editingId != null) { S.pendingAdd = true; ctx.rerender(); } else openAdd(); };
      window.addEventListener('sh-ledger-add', onAdd);
      ctx.onCleanup(function () { window.removeEventListener('sh-ledger-add', onAdd); });   // 카드(el)는 다시 그려도 그대로라서, 이벤트는 매번 새로 만든 root 에 걸어요
      function find(id) { var r = null; items.forEach(function (x) { if (String(x.id) === String(id)) r = x; }); return r; }
      function done() { d.sample = false; ctx.save(d); S.changed(); }
      root.addEventListener('toggle', function (e) { var dt = e.target; if (dt.dataset && dt.dataset.id) { if (dt.open) openIds[dt.dataset.id] = 1; else delete openIds[dt.dataset.id]; } }, true);
      root.querySelectorAll('[data-f]').forEach(function (n) {
        n.addEventListener('change', function () { f[n.dataset.f] = n.value; d.limit = 12; ctx.save(d); });
      });
      root.addEventListener('change', function (e) {
        var c = e.target.closest('[data-chk]'); if (!c) return; var r = find(c.dataset.id); if (r) { r[c.dataset.chk] = c.checked; d.sample = false; ctx.save(d); }
      });
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-edit]'))) { editingId = items.filter(function (x) { return String(x.id) === b.dataset.edit; })[0].id; ctx.save(d); var fw = el.querySelector('[data-formwrap]'); if (fw && fw.scrollIntoView) fw.scrollIntoView({ block: 'center' }); }
        else if ((b = e.target.closest('[data-del]'))) { var r = find(b.dataset.del); if (r && confirm('"' + r.name + '" 고객을 지울까요?')) { d.items = items.filter(function (x) { return x !== r; }); editingId = null; done(); } }
        else if (e.target.closest('[data-cancel]')) { editingId = null; ctx.save(d); }
        else if (e.target.closest('[data-more]')) { d.limit = (d.limit || 12) + 12; ctx.save(d); }
      });
      root.querySelector('[data-form]').addEventListener('submit', function (e) {
        e.preventDefault(); e.stopPropagation(); var fm = e.target, g = function (n) { return fm.elements.namedItem(n); };
        var name = g('name').value.trim(); if (!name) { ctx.toast('고객명을 적어 주세요'); return; }
        var rec = { date: g('date').value || ctx.today(), name: name, phone: g('phone').value.trim(), addr: g('addr').value.trim(), status: g('status').value, owner: g('owner').value.trim(), channel: g('channel').value.trim(), size: g('size').value.trim(),
          round: g('round').value, budget: toWon(g('budget').value), quote: toWon(g('quote').value), price: toWon(g('price').value), doneDate: g('doneDate').value, startDate: g('startDate').value, asis: g('asis').value, tobe: g('tobe').value,
          callDone: g('callDone').checked, cardSent: g('cardSent').checked, videoSent: g('videoSent').checked, memo: g('memo').value.trim() };
        if (S.STATUS.indexOf(rec.status) < 0) rec.status = '수락대기';
        if (edit) { Object.keys(rec).forEach(function (k) { edit[k] = rec[k]; }); editingId = null; }
        else { var mx = 0; items.forEach(function (x) { if (x.id > mx) mx = x.id; }); rec.id = mx + 1; if (!rec.phone) rec.phone = '010-0000-' + (1000 + rec.id); items.push(rec); }
        done();
      });
    }
  });
})();
