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
  function changed() { try { syncAll(); window.dispatchEvent(new Event('sh-ledger-changed')); } catch (e) {} }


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
    recordsOf('contracts').forEach(function (d) { (d.items || []).forEach(function (r) { add(r.owner); }); });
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
    var n = { ledger: 0, reviews: 0, rooms: 0, contracts: 0 };
    recordsOf('ledger').forEach(function (d) { (d.items || []).forEach(function (r) { if (r.owner === name) n.ledger++; }); });
    recordsOf('reviews').forEach(function (d) { (d.items || []).forEach(function (r) { if (r.owner === name) n.reviews++; }); });
    recordsOf('rooms').forEach(function (d) { (d.items || []).forEach(function (r) { if (baseName(r.who) === name) n.rooms++; }); });
    recordsOf('contracts').forEach(function (d) { (d.items || []).forEach(function (r) { if (r.owner === name) n.contracts++; }); });
    n.total = n.ledger + n.reviews + n.rooms + n.contracts; return n;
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
    recordsOf('contracts').forEach(function (d) { (d.items || []).forEach(function (r) { if (r.owner === oldName) r.owner = name; }); });
    commit(); return { ok: true };
  }
  /* 삭제: 목록에서 빼고, 그 담당자로 적힌 기록은 '담당자 미정'(빈 값)으로 바꿔요. 호출하는 쪽에서 먼저 usage() 로 경고해 주세요. */
  function removeStaff(name) {
    var s = dstate(), list = staff(), i = list.indexOf(name); if (i < 0) return { ok: false, msg: '담당자를 찾지 못했어요' };
    list.splice(i, 1); s.data[SKEY].list = list;
    recordsOf('ledger').forEach(function (d) { (d.items || []).forEach(function (r) { if (r.owner === name) r.owner = ''; }); if (d.f && d.f.owner === name) d.f.owner = 'all'; });
    recordsOf('reviews').forEach(function (d) { (d.items || []).forEach(function (r) { if (r.owner === name) r.owner = ''; }); if (d.owner === name) d.owner = 'all'; });
    recordsOf('rooms').forEach(function (d) { (d.items || []).forEach(function (r) { if (baseName(r.who) === name) r.who = ''; }); });
    recordsOf('contracts').forEach(function (d) { (d.items || []).forEach(function (r) { if (r.owner === name) r.owner = ''; }); });
    commit(); return { ok: true };
  }
  /* 목록 + (목록에 없지만 기록에 쓰인 이름: 가져오기 등으로 생길 수 있어요) */
  function staffPlus(extra) {
    var list = staff(); (extra || []).forEach(function (n) { n = (n || '').trim(); if (n && list.indexOf(n) < 0) list.push(n); }); return list;
  }


  /* ---- 연동: 상담고객 관리대장 → 계약현장현황 → 리뷰 체크 ----
   * ① 관리대장 상태값이 '계약완료'인 고객 = 계약현장현황의 현장 행 (관리대장 고객 id 로 연결, 중복 생성 없음)
   * ② 계약현장현황에서 '공사완료'를 체크한 현장 = 리뷰 체크의 현장 행 (연결 id 'c:<현장 id>'; 사진촬영 기한 완료일+7일, 리뷰 기한 완료일+14일)
   * 되돌릴 때: 손대지 않은 자동 행은 지우고, 직접 고쳤거나 이미 진행한 행은 남겨 두고 표시만 해요. */
  /* 예전(견적·계약 현황) 저장 데이터 → 새 형식. 계약 이상 상태는 현장 행으로, 계약 전 견적은 legacy 로 보관(지우지 않아요) */
  function migrateContracts(d) {
    if (d.v === 2) return false;
    var old = Array.isArray(d.items) ? d.items : [], fresh = [], legacy = [];
    if (d.sample) { fresh = []; d.seeded = false; }
    else old.forEach(function (x) {
      if (x.status === '계약완료' || x.status === '시공중' || x.status === '완료') {
        var a = Math.round(Number(x.amount) || 0);
        fresh.push({ id: x.id, site: x.site, ledgerId: null, owner: '', first: a, final: a, date: x.date || '', doneDate: '', done: x.status === '완료', memo: x.memo || '', edited: { first: true, final: true, date: true }, manual: true });
      } else legacy.push({ site: x.site, amount: x.amount, status: x.status, date: x.date, memo: x.memo });
    });
    d.items = fresh; d.legacy = legacy; d.v = 2; d.filter = 'all'; d.editId = null; d.limit = 10; return true;
  }

  function migrateReviews(d) {   // 예전 예시 현장 7건은 정리(예시 데이터일 때만). 직접 입력한 데이터는 그대로
    if (d.v) return false; if (d.sample) d.items = []; d.v = 2; return true;
  }
  var PHOTO_DAYS = 7, REVIEW_DAYS = 14;
  var syncing = false;
  function modData(type) {   // 레이아웃에 있는 모듈의 데이터(아직 안 그려졌으면 기본 데이터를 만들어서)
    var s = dstate(); if (!s) return null; var uid = null;
    s.layout.forEach(function (i) { if (i.type === type && uid == null) uid = i.uid; });
    if (uid == null) return null;
    var dd = null; try { dd = window.Dashboard.moduleData(uid); } catch (e) {} return dd || s.data[uid] || null;
  }
  function nextNum(items, key) { var m = 0; items.forEach(function (x) { if (Number(x[key]) > m) m = Number(x[key]); }); return m + 1; }
  function syncAll() {
    if (syncing) return { cC: false, rC: false, msgs: [] };
    syncing = true;
    var res = { cC: false, rC: false, msgs: [] };
    try {
      var T = today(), cd = modData('contracts'), ld = modData('ledger'), rd = modData('reviews');
      var mg = false;
      if (cd) { mg = migrateContracts(cd) || mg; if (!Array.isArray(cd.items)) cd.items = []; }
      if (rd) { mg = migrateReviews(rd) || mg; if (!Array.isArray(rd.items)) rd.items = []; }
      if (mg) res.cC = res.rC = true;
      /* ① 관리대장 → 계약현장 */
      if (cd && ld && Array.isArray(ld.items)) {
        var byLink = {}, seen = {}; cd.items.forEach(function (x) { if (x.ledgerId != null) byLink[x.ledgerId] = x; });
        var created = [];
        ld.items.forEach(function (l) {
          if (l.status !== '계약완료') return; seen[l.id] = 1;
          var first = Math.round((Number(l.price) || 0) / 10000), date = l.doneDate || l.date || T, x = byLink[l.id];
          if (!x) {
            x = { id: nextNum(cd.items, 'id'), site: l.name || '(이름 없음)', ledgerId: l.id, owner: l.owner || '', first: first, final: first, date: date, doneDate: '', done: false, memo: '', edited: {}, manual: false };
            cd.items.push(x); byLink[l.id] = x; created.push(x); res.cC = true;
          } else {
            var ed = x.edited || (x.edited = {}), before = JSON.stringify([x.site, x.owner, x.first, x.final, x.date, x.orphan]);
            x.site = l.name || x.site; x.owner = l.owner || '';
            if (!ed.first) x.first = first;
            if (!ed.final) x.final = x.first;
            if (!ed.date) x.date = date;
            if (x.orphan) x.orphan = false;
            if (before !== JSON.stringify([x.site, x.owner, x.first, x.final, x.date, x.orphan])) res.cC = true;
          }
        });
        /* 처음 한 번 예시 흐름: 가장 오래된 계약 2건은 공사완료(오늘 기준 9일 전·3일 전), 3건은 추가공사/감액으로 최종금액이 달라요 */
        if (cd.sample && !cd.seeded && created.length >= 3) {
          cd.seeded = true;
          var old = created.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
          [[0, 180], [1, -60]].forEach(function (p) { var x = old[p[0]]; x.final = x.first + p[1]; x.edited.final = true; x.done = true; x.doneDate = addDays(T, -9 + p[0] * 6); });   // 예시: 9일 전·3일 전에 공사완료 → 리뷰 체크에 사진 기한 지난 건/남은 건이 같이 보여요
          var lx = old[old.length - 1]; lx.final = lx.first + 300; lx.edited.final = true;
        }
        cd.items.forEach(function (x) {
          if (x.ledgerId == null || seen[x.ledgerId]) return;
          if (!x.manual) { x._drop = true; res.cC = true; }
          else if (!x.orphan) { x.orphan = true; res.cC = true; res.msgs.push('"' + x.site + '"은(는) 관리대장에서 계약완료가 풀렸지만, 직접 고친 내용이 있어 현장 행은 남겨 뒀어요'); }
        });
        cd.items = cd.items.filter(function (x) { return !x._drop; });
      }
      /* ② 공사완료 → 리뷰 체크 */
      if (cd && rd) {
        var byC = {}, rByLink = {};
        cd.items.forEach(function (x) { byC['c:' + x.id] = x; });
        rd.items.forEach(function (r) { if (r.link) rByLink[r.link] = r; });
        cd.items.forEach(function (x) {
          var key = 'c:' + x.id, r = rByLink[key];
          if (!x.done) return;
          var dd = x.doneDate || T, pd = addDays(dd, PHOTO_DAYS), rv = addDays(dd, REVIEW_DAYS);
          if (!r) {
            rd.items.push({ id: nextNum(rd.items, 'id'), code: nextNum(rd.items, 'code'), site: x.site, owner: x.owner || '', photo: 'X', photoDue: pd, review: 'X', reviewDue: rv, note: '(자동) 계약현장현황 공사완료 · 완료일 ' + dd, link: key, auto: true, touched: false });
            res.rC = true;
          } else {
            if (r.orphan) { r.orphan = false; res.rC = true; }
            if (r.auto && !r.touched) {
              var b = JSON.stringify([r.site, r.owner, r.photoDue, r.reviewDue]);
              r.site = x.site; r.owner = x.owner || ''; r.photoDue = pd; r.reviewDue = rv; r.note = '(자동) 계약현장현황 공사완료 · 완료일 ' + dd;
              if (b !== JSON.stringify([r.site, r.owner, r.photoDue, r.reviewDue])) res.rC = true;
            }
          }
        });
        rd.items = rd.items.filter(function (r) {
          if (!r.link) return true;
          var x = byC[r.link]; if (x && x.done) return true;
          if (r.auto && !r.touched && r.photo !== 'O' && r.review !== 'O') { res.rC = true; return false; }   // 손대지 않은 자동 행은 지움
          if (!r.orphan) { r.orphan = true; res.rC = true; res.msgs.push('"' + r.site + '" 리뷰 체크 행은 이미 진행됐거나 고쳐서 남겨 뒀어요 (공사완료가 해제됨)'); }
          return true;
        });
      }
      if (res.cC || res.rC) { try { window.Dashboard.persist(); } catch (e) {} }
    } catch (err) { if (window.console) console.error('sync', err); }
    syncing = false;
    if (res.msgs.length) { try { window.Dashboard.toast(res.msgs[0]); } catch (e) {} }
    if (res.cC || res.rC) setTimeout(function () {
      if (res.cC) window.dispatchEvent(new CustomEvent('sh-contracts-changed', { detail: { src: 'sync' } }));
      if (res.rC) { window.dispatchEvent(new Event('sh-sync-reviews')); window.dispatchEvent(new Event('sh-reviews-changed')); }
    }, 0);
    return res;
  }
  /* 계약현장현황 카드에서 고친 뒤: 리뷰 체크까지 맞추고, 리뷰 현황 같은 다른 카드에 알려요 */
  function contractsChanged() {
    var r = syncAll();
    setTimeout(function () { window.dispatchEvent(new CustomEvent('sh-contracts-changed', { detail: { src: 'contracts' } })); if (!r.rC) window.dispatchEvent(new Event('sh-reviews-changed')); }, 0);
    return r;
  }

  window.SH = { STATUS: STATUS, ROUNDS: ROUNDS, CHANNELS: CHANNELS, OWNERS: OWNERS, CONTRACT_MIN: CONTRACT_MIN,
    pad: pad, ymd: ymd, today: today, addDays: addDays, diffDays: diffDays, ym: ym, monthsBack: monthsBack, monthDiff: monthDiff, won: won, pct: pct, fpct: fpct,
    lead: lead, leadState: leadState, baseName: baseName, staff: staff, staffPlus: staffPlus, staffUsage: usage, addStaff: addStaff, renameStaff: renameStaff, removeStaff: removeStaff, sampleLedger: sampleLedger, syncAll: syncAll, contractsChanged: contractsChanged, modData: modData, getLedger: getLedger, changed: changed };
})();
