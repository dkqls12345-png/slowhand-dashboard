/* 슬로우핸드 공용 도구 — 상담고객 관리대장·퍼널별 지표가 같이 쓰는 계산/예시 데이터
 * ※ 이 파일의 고객·연락처·주소·담당자·금액은 전부 규칙으로 만든 '(예시) 가짜 데이터'예요. 실제 정보가 아니에요. */
(function () {
  var STATUS = ['수락대기', '상담거절', '미대면종료', '매칭완료', '대면상담예정', '대면상담완료', '계약실패', '계약완료'];
  var ROUNDS = ['', '1차 대면완료', '2차 대면완료', '3차 대면완료'];
  var CHANNELS = ['오늘의집', '연고', '한샘 전시장', '기타'];
  var CONTRACT_MIN = 10000000;   // 종합 공사 기준(1,000만원 이상) — 시트의 계약 판단 기준
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function today() { return ymd(new Date()); }
  function addDays(s, n) { var p = s.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2] + n); return ymd(d); }
  function diffDays(a, b) { var p = a.split('-'), q = b.split('-'); return Math.round((new Date(+q[0], +q[1] - 1, +q[2]) - new Date(+p[0], +p[1] - 1, +p[2])) / 86400000); }
  function ym(s) { return (s || '').slice(0, 7); }
  function monthsBack(n) { var now = new Date(), out = []; for (var i = n - 1; i >= 0; i--) { var d = new Date(now.getFullYear(), now.getMonth() - i, 1); out.push(d.getFullYear() + '-' + pad(d.getMonth() + 1)); } return out; }
  function monthDiff(a, b) { return (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7)); }
  function won(n) { n = Number(n) || 0; if (n >= 100000000) return (n / 100000000).toFixed(2).replace(/\.?0+$/, '') + '억'; return Math.round(n / 10000).toLocaleString('ko-KR') + '만'; }
  function pct(a, b) { return b ? Math.round(a / b * 1000) / 10 : null; }
  function fpct(v) { return v == null ? '-' : v + '%'; }

  /* 시트의 '리드타임'(R열)·'상태 결과값'(S열) 계산식 그대로:
   * 상태가 대면상담완료가 아니면 '미대상' / AS-IS 대면완료일이 없으면 '대면일자 미작성' / TO-BE 가 없으면 오늘-AS-IS / 둘 다 있으면 TO-BE - AS-IS
   * 결과값: 8일 미만 정상, 14일 미만 주의, 그 이상 경고 */
  function lead(r) {
    if (r.status !== '대면상담완료') return '미대상';
    if (!r.asis) return '대면일자 미작성';
    return r.tobe ? diffDays(r.asis, r.tobe) : diffDays(r.asis, today());
  }
  function leadState(r) { var l = lead(r); if (l === '미대상') return ''; if (l === '대면일자 미작성') return '대면일자 미작성'; return l < 8 ? '정상' : (l < 14 ? '주의' : '경고'); }

  /* ---- 예시 상담고객 관리대장 (규칙으로 만든 가짜 데이터) ---- */
  var OWNERS = ['담당자A', '담당자B', '담당자C', '담당자D', '담당자E', '담당자F', '담당자G', '담당자H'];
  var cache = null;
  function sampleLedger() {
    if (cache) return JSON.parse(JSON.stringify(cache));
    var seed = 20260101, T = today();
    function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
    function pick(a) { return a[Math.floor(rnd() * a.length)]; }
    var months = monthsBack(6), items = [], id = 1, nowD = new Date();
    months.forEach(function (m, mi) {
      var n = 16 + Math.floor(rnd() * 10), age = months.length - 1 - mi;
      for (var k = 0; k < n; k++) {
        var maxDay = age === 0 ? Math.max(1, nowD.getDate()) : 28, day = 1 + Math.floor(rnd() * maxDay);
        var date = m + '-' + pad(day), u = rnd(), status;
        if (age === 0) status = u < .12 ? '수락대기' : u < .22 ? '상담거절' : u < .45 ? '미대면종료' : u < .6 ? '매칭완료' : u < .75 ? '대면상담예정' : u < .88 ? '대면상담완료' : u < .95 ? '계약실패' : '계약완료';
        else if (age === 1) status = u < .06 ? '상담거절' : u < .38 ? '미대면종료' : u < .46 ? '대면상담예정' : u < .56 ? '대면상담완료' : u < .8 ? '계약실패' : '계약완료';
        else status = u < .05 ? '상담거절' : u < .4 ? '미대면종료' : u < .46 ? '대면상담완료' : u < .76 ? '계약실패' : '계약완료';
        var cu = rnd(), ch = cu < .72 ? '오늘의집' : cu < .84 ? '연고' : cu < .94 ? '한샘 전시장' : '기타';
        var rec = { id: id, date: date, name: '예시고객 ' + pad(id), phone: '010-0000-' + (1000 + id), addr: '예시시 예시구 예시아파트 ' + (101 + Math.floor(rnd() * 8)) + '동 ' + (100 + Math.floor(rnd() * 15) * 100 + 1 + Math.floor(rnd() * 4)) + '호',
          status: status, owner: pick(OWNERS), budget: 0, quote: 0, price: 0, round: '', doneDate: '', startDate: '', callDone: false, cardSent: false, videoSent: false, asis: '', tobe: '', memo: '(예시) 상담 메모', size: pick(['24평', '28평', '32평', '34평', '38평']), channel: ch };
        var met = ['대면상담완료', '계약실패', '계약완료'].indexOf(status) >= 0;
        if (status !== '수락대기' && status !== '상담거절') rec.callDone = rnd() < .9;
        if (met) {
          var r2 = rnd(); rec.round = status === '계약완료' ? (r2 < .2 ? ROUNDS[1] : r2 < .6 ? ROUNDS[2] : ROUNDS[3]) : (r2 < .45 ? ROUNDS[1] : r2 < .8 ? ROUNDS[2] : ROUNDS[3]);
          rec.cardSent = true; rec.videoSent = rec.round !== ROUNDS[1];
          var a = Math.min(diffDays(date, T) - 0, 3 + Math.floor(rnd() * 8)); a = Math.max(0, a);
          rec.asis = addDays(date, a); if (rec.asis > T) rec.asis = T;
          if (status === '대면상담완료') { if (rnd() < .55) { rec.tobe = addDays(rec.asis, 2 + Math.floor(rnd() * 16)); } }
          else rec.tobe = addDays(rec.asis, 2 + Math.floor(rnd() * 9));
          rec.budget = (3 + Math.floor(rnd() * 50)) * 1000000;
          if (status !== '대면상담완료' && rnd() < .8) rec.quote = Math.round(rec.budget * (.85 + rnd() * .3) / 100000) * 100000;
        }
        if (status === '계약완료') {
          var whole = rnd() < .72;
          rec.price = whole ? (1500 + Math.floor(rnd() * 4800)) * 10000 : (300 + Math.floor(rnd() * 650)) * 10000;
          if (whole) rec.quote = rec.price;
          var kd = addDays(rec.asis, 3 + Math.floor(rnd() * 30)); rec.doneDate = kd > T ? T : kd;
          var sd = addDays(rec.doneDate, 7 + Math.floor(rnd() * 14)); rec.startDate = sd;
        }
        items.push(rec); id++;
      }
    });
    cache = items; return JSON.parse(JSON.stringify(cache));
  }

  /* 대시보드 저장소에서 상담고객 관리대장 데이터를 읽어요(읽기만). 아직 한 번도 안 그려졌으면 예시를 써요. */
  function getLedger() {
    try {
      var st = window.Dashboard && window.Dashboard._state && window.Dashboard._state();
      if (st) {
        var it = null; st.layout.forEach(function (x) { if (x.type === 'ledger') it = x; });
        if (it && st.data[it.uid] && Array.isArray(st.data[it.uid].items)) return st.data[it.uid].items;
      }
    } catch (e) {}
    return sampleLedger();
  }
  function changed() { try { window.dispatchEvent(new Event('sh-ledger-changed')); } catch (e) {} }


  /* ---- 담당자 목록 (한 곳에서 관리) ----
   * 목록은 대시보드 저장소(state.data['__staff'])에 들어 있어서 '설정·백업'의 JSON 내보내기/가져오기에 함께 들어가요.
   * 이름을 바꾸면 상담고객 관리대장·리뷰 체크·미팅룸 예약에 저장된 옛 이름도 새 이름으로 같이 바뀌어요. */
  var SKEY = '__staff';
  function dstate() { try { return window.Dashboard._state(); } catch (e) { return null; } }
  function recordsOf(type) { var s = dstate(), out = []; if (!s) return out; s.layout.forEach(function (i) { if (i.type !== type) return; var dd = null; try { dd = window.Dashboard.moduleData(i.uid); } catch (e) {} dd = dd || s.data[i.uid]; if (dd) out.push(dd); }); return out; }   // 아직 한 번도 그려지지 않은 모듈도 기본 데이터를 만들어 함께 바꿔요
  function baseName(n) { var m = /^(.*\S)\s*\(예시\)$/.exec(n || ''); return m ? m[1] : (n || ''); }
  function usedNames() {
    var seen = {}, out = [];
    function add(n) { n = baseName((n || '').trim()); if (n && !seen[n]) { seen[n] = 1; out.push(n); } }
    recordsOf('ledger').forEach(function (d) { (d.items || []).forEach(function (r) { add(r.owner); }); });
    recordsOf('reviews').forEach(function (d) { (d.items || []).forEach(function (r) { add(r.owner); }); });
    recordsOf('rooms').forEach(function (d) { (d.items || []).forEach(function (r) { add(r.who); }); });
    return out;
  }
  function staff() {
    var s = dstate(); if (!s) return OWNERS.slice();
    var d = s.data[SKEY];
    if (!d || !Array.isArray(d.list)) {   // 처음이거나 예전 데이터: 기본 담당자 + 이미 쓰고 있던 이름
      var list = OWNERS.slice(); usedNames().forEach(function (n) { if (list.indexOf(n) < 0) list.push(n); });
      d = s.data[SKEY] = { list: list };
    }
    return d.list.slice();
  }
  function usage(name) {
    var n = { ledger: 0, reviews: 0, rooms: 0 };
    recordsOf('ledger').forEach(function (d) { (d.items || []).forEach(function (r) { if (r.owner === name) n.ledger++; }); });
    recordsOf('reviews').forEach(function (d) { (d.items || []).forEach(function (r) { if (r.owner === name) n.reviews++; }); });
    recordsOf('rooms').forEach(function (d) { (d.items || []).forEach(function (r) { if (baseName(r.who) === name) n.rooms++; }); });
    n.total = n.ledger + n.reviews + n.rooms; return n;
  }
  function commit() { try { window.Dashboard.persist(); window.Dashboard.rerender(); } catch (e) {} }
  function clean(n) { return (n || '').replace(/\s+/g, ' ').trim(); }
  function dup(list, name, except) { return list.some(function (x) { return x !== except && x.toLowerCase() === name.toLowerCase(); }); }
  function addStaff(name) {
    name = clean(name); var list = staff();
    if (!name) return { ok: false, msg: '이름을 적어 주세요' };
    if (name.length > 20) return { ok: false, msg: '이름은 20자 이하로 적어 주세요' };
    if (dup(list, name)) return { ok: false, msg: '이미 있는 이름이에요' };
    dstate().data[SKEY].list.push(name); commit(); return { ok: true };
  }
  function renameStaff(oldName, name) {
    name = clean(name); var list = staff(), i = list.indexOf(oldName);
    if (i < 0) return { ok: false, msg: '담당자를 찾지 못했어요' };
    if (!name) return { ok: false, msg: '이름은 비워 둘 수 없어요' };
    if (name.length > 20) return { ok: false, msg: '이름은 20자 이하로 적어 주세요' };
    if (name === oldName) return { ok: true, same: true };
    if (dup(list, name, oldName)) return { ok: false, msg: '이미 있는 이름이에요' };
    dstate().data[SKEY].list[i] = name;
    recordsOf('ledger').forEach(function (d) { (d.items || []).forEach(function (r) { if (r.owner === oldName) r.owner = name; }); if (d.f && d.f.owner === oldName) d.f.owner = name; });
    recordsOf('reviews').forEach(function (d) { (d.items || []).forEach(function (r) { if (r.owner === oldName) r.owner = name; }); if (d.owner === oldName) d.owner = name; });
    recordsOf('rooms').forEach(function (d) { (d.items || []).forEach(function (r) { if (baseName(r.who) === oldName) r.who = name; }); });
    commit(); return { ok: true };
  }
  /* 삭제: 목록에서 빼고, 그 담당자로 적힌 기록은 '담당자 미정'(빈 값)으로 바꿔요. 호출하는 쪽에서 먼저 usage() 로 경고해 주세요. */
  function removeStaff(name) {
    var s = dstate(), list = staff(), i = list.indexOf(name); if (i < 0) return { ok: false, msg: '담당자를 찾지 못했어요' };
    list.splice(i, 1); s.data[SKEY].list = list;
    recordsOf('ledger').forEach(function (d) { (d.items || []).forEach(function (r) { if (r.owner === name) r.owner = ''; }); if (d.f && d.f.owner === name) d.f.owner = 'all'; });
    recordsOf('reviews').forEach(function (d) { (d.items || []).forEach(function (r) { if (r.owner === name) r.owner = ''; }); if (d.owner === name) d.owner = 'all'; });
    recordsOf('rooms').forEach(function (d) { (d.items || []).forEach(function (r) { if (baseName(r.who) === name) r.who = ''; }); });
    commit(); return { ok: true };
  }
  /* 목록 + (목록에 없지만 기록에 쓰인 이름: 가져오기 등으로 생길 수 있어요) */
  function staffPlus(extra) {
    var list = staff(); (extra || []).forEach(function (n) { n = (n || '').trim(); if (n && list.indexOf(n) < 0) list.push(n); }); return list;
  }

  window.SH = { STATUS: STATUS, ROUNDS: ROUNDS, CHANNELS: CHANNELS, OWNERS: OWNERS, CONTRACT_MIN: CONTRACT_MIN,
    pad: pad, ymd: ymd, today: today, addDays: addDays, diffDays: diffDays, ym: ym, monthsBack: monthsBack, monthDiff: monthDiff, won: won, pct: pct, fpct: fpct,
    lead: lead, leadState: leadState, baseName: baseName, staff: staff, staffPlus: staffPlus, staffUsage: usage, addStaff: addStaff, renameStaff: renameStaff, removeStaff: removeStaff, sampleLedger: sampleLedger, getLedger: getLedger, changed: changed };
})();
