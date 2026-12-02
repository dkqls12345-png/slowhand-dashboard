/* 퍼널별 지표 — 시트 첫 탭('퍼널별 지표')의 지표와 계산식을 따라요. (사업자용)
 * 숫자는 '상담고객 관리대장' 모듈의 고객 데이터(예시 더미)에서 자동으로 계산해요. 시트가 COUNTUNIQUEIFS 로 하던 계산을 그대로 옮겼어요.
 *  · 매칭고객수 = 신청월 기준, 상태가 수락대기·상담거절이 아닌 고객(연락처 중복 제거)
 *  · 대면상담진행고객수 = 대면상담완료 + 계약실패 + 계약완료 / 대면상담진행률 = 진행 ÷ 매칭
 *  · 종합 계약 = 계약완료 & 계약가 1,000만원 이상 / 매칭대비·대면대비 계약률 / 계약금액(확인일=계약완료일 기준)
 *  · 가능 예상 계약수 = 매칭 고객수 × 최근 3개월 종합 매칭 대비 계약률 (계약까지 걸린 달 분포로 M-0 ~ M+3 나눔) */
(function () {
  var S = window.SH, openSec = { 0: 1 }, editStaff = false;
  function uniq(list, fn) { var m = {}; list.forEach(function (r) { m[(r.phone || ('id' + r.id))] = 1; }); return Object.keys(m).length; }
  function inKeys(s, keys) { return s && keys.indexOf(s.slice(0, 7)) >= 0; }
  var OUT = { '수락대기': 1, '상담거절': 1 };
  var NOCALL = { '연고': 1, '한샘 전시장': 1 };

  function calc(items, keys, owners) {
    var A = items.filter(function (r) { return inKeys(r.date, keys); });
    var D = items.filter(function (r) { return r.status === '계약완료' && inKeys(r.doneDate, keys); });
    var matched = A.filter(function (r) { return !OUT[r.status]; });
    function st(s) { return uniq(A.filter(function (r) { return r.status === s; })); }
    var o = { requests: uniq(A), match: uniq(matched), happyMatch: uniq(matched.filter(function (r) { return !NOCALL[r.channel]; })) };
    o.reject = st('상담거절'); o.noMeet = st('미대면종료'); o.matchDone = st('매칭완료'); o.plan = st('대면상담예정'); o.met = st('대면상담완료'); o.fail = st('계약실패'); o.won = st('계약완료');
    o.progress = o.met + o.fail + o.won;
    o.happyProgress = uniq(A.filter(function (r) { return (r.status === '대면상담완료' || r.status === '계약실패' || r.status === '계약완료') && !NOCALL[r.channel]; }));
    o.r1 = uniq(A.filter(function (r) { return r.round === S.ROUNDS[1]; })); o.r2 = uniq(A.filter(function (r) { return r.round === S.ROUNDS[2]; })); o.r3 = uniq(A.filter(function (r) { return r.round === S.ROUNDS[3]; }));
    var whole = A.filter(function (r) { return r.status === '계약완료' && r.price >= S.CONTRACT_MIN; });
    o.wholeWon = uniq(whole);
    o.wholeAmt = A.filter(function (r) { return r.price > S.CONTRACT_MIN; }).reduce(function (a, r) { return a + r.price; }, 0);
    o.confirmCnt = uniq(D.filter(function (r) { return r.price >= S.CONTRACT_MIN; }));
    o.confirmAmt = items.filter(function (r) { return inKeys(r.doneDate, keys); }).reduce(function (a, r) { return a + (r.price || 0); }, 0);
    o.confirmAll = uniq(D);
    o.avgPrice = o.confirmAll ? o.confirmAmt / o.confirmAll : null;
    o.progressRate = S.pct(o.progress, o.match); o.happyRate = S.pct(o.happyProgress, o.happyMatch);
    o.rate2 = S.pct(o.r2, o.progress); o.rate3 = S.pct(o.r3, o.r2);
    o.matchWin = S.pct(o.wholeWon, o.match); o.metWin = S.pct(o.wholeWon, o.progress);
    o.owner = {};
    owners.forEach(function (n) {
      var mine = function (r) { return r.owner === n; };
      var p = uniq(A.filter(function (r) { return mine(r) && (r.status === '대면상담완료' || r.status === '계약실패' || r.status === '계약완료'); }));
      var mt = uniq(matched.filter(mine)), ww = uniq(whole.filter(mine));
      o.owner[n] = { match: mt, progress: p, won: ww, rate: S.pct(ww, mt), metWin: S.pct(ww, p),
        confirmCnt: uniq(D.filter(function (r) { return mine(r) && r.price >= S.CONTRACT_MIN; })), confirmAmt: items.filter(function (r) { return mine(r) && inKeys(r.doneDate, keys); }).reduce(function (a, r) { return a + (r.price || 0); }, 0) };
    });
    return o;
  }
  function chanRate(items, key, ch) {
    var A = items.filter(function (r) { return r.date.slice(0, 7) === key && r.channel === ch; });
    var w = A.filter(function (r) { return r.status === '계약완료' && r.price >= S.CONTRACT_MIN; }).length;
    return S.pct(w, A.length);
  }

  Dashboard.registerModule({
    id: 'funnel',
    title: '퍼널별 지표',
    icon: 'chart',
    size: 'full',
    description: '상담 신청 → 매칭 → 대면상담 → 계약까지 단계별 수치와 전환율을 월별로 봐요. 상담고객 관리대장(예시)에서 자동 계산해요.',
    defaults: { month: '', series: 'match' },
    metric: function (ctx) {
      var items = S.getLedger(), keys = S.monthsBack(6), cur = keys[keys.length - 1];
      var c = calc(items, keys.slice(-3), []);
      return { label: '매칭 대비 계약률 · 최근 3개월 (예시)', value: c.matchWin == null ? '-' : c.matchWin, unit: c.matchWin == null ? '' : '%', note: '매칭 ' + c.match + '명 · 종합 계약 ' + c.wholeWon + '건' };
    },
    render: function (el, ctx) {
      var h = ctx.h, d = ctx.data, items = S.getLedger(), keys = S.monthsBack(6), cur = keys[keys.length - 1];
      var sel = keys.indexOf(d.month) >= 0 ? d.month : cur, si = keys.indexOf(sel), prevKey = si > 0 ? keys[si - 1] : null;
      var staffList = S.staff(), usedOwners = []; items.forEach(function (r) { if (r.owner && usedOwners.indexOf(r.owner) < 0) usedOwners.push(r.owner); });
      var owners = S.staffPlus(usedOwners);   // 담당자 목록(편집 가능) + 기록에 남아 있는 이름
      var per = {}; keys.forEach(function (k) { per[k] = calc(items, [k], owners); });
      var last3 = calc(items, keys.slice(-3), owners), C = per[sel], P = prevKey ? per[prevKey] : null;
      var SER = { match: ['매칭고객', function (o) { return o.match; }, '명'], progress: ['대면진행', function (o) { return o.progress; }, '명'], won: ['종합 계약(신청일)', function (o) { return o.wholeWon; }, '건'], amt: ['계약액(만원)', function (o) { return Math.round(o.wholeAmt / 10000); }, '만원'] };
      var ser = SER[d.series] ? d.series : 'match', sv = SER[ser];
      var vals = keys.map(function (k) { return sv[1](per[k]); }), max = Math.max.apply(null, vals.concat([1]));
      function mm(k) { return Number(k.slice(5, 7)) + '월'; }
      function delta(a, b) { if (b == null || !b) return ''; var x = Math.round((a - b) / b * 100); return '<span style="color:' + (x >= 0 ? 'var(--green)' : 'var(--red)') + '">' + (x >= 0 ? '▲' : '▼') + Math.abs(x) + '%</span>'; }
      function tile(label, val, sub) { return '<div style="background:#F7F9FC;border-radius:10px;padding:8px 10px;min-width:0"><div class="small muted">' + h(label) + '</div><div style="font-size:20px;font-weight:750;letter-spacing:-.02em;overflow-wrap:anywhere">' + val + '</div><div class="small muted">' + sub + '</div></div>'; }
      var n = function (v) { return v.toLocaleString('ko-KR'); };

      /* 월별 표 */
      var cols = [last3].concat(keys.map(function (k) { return per[k]; }));
      function tr(label, fn, o) {
        o = o || {}; return '<tr' + (o.strong ? ' style="font-weight:800;background:#F7F9FC"' : '') + '><th scope="row" style="padding-left:' + (o.ind ? 6 + o.ind * 10 : 6) + 'px">' + h(label) + '</th>' + cols.map(function (c) { var v = fn(c); return '<td>' + (v == null ? '-' : h(String(v))) + '</td>'; }).join('') + '</tr>';
      }
      var pc = function (v) { return v == null ? null : v + '%'; };
      var table = '<div class="sh-scroll"><table class="sh-table"><thead><tr><th></th><th>최근3개월</th>' + keys.map(function (k) { return '<th>' + mm(k) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        tr('상담 신청', function (c) { return c.requests; }) +
        tr('매칭고객수', function (c) { return c.match; }, { strong: 1 }) +
        tr('(해피콜 대상)매칭고객수', function (c) { return c.happyMatch; }, { ind: 1 }) +
        tr('대면상담진행률', function (c) { return pc(c.progressRate); }, { strong: 1 }) +
        tr('상담거절', function (c) { return c.reject; }, { ind: 1 }) + tr('미대면종료', function (c) { return c.noMeet; }, { ind: 1 }) +
        tr('매칭완료', function (c) { return c.matchDone; }, { ind: 1 }) + tr('대면상담예정', function (c) { return c.plan; }, { ind: 1 }) + tr('대면상담완료', function (c) { return c.met; }, { ind: 1 }) +
        tr('대면상담진행고객수', function (c) { return c.progress; }, { ind: 1 }) +
        tr('(해피콜) 대면상담완료율', function (c) { return pc(c.happyRate); }, { ind: 2 }) +
        tr('1차 대면상담완료', function (c) { return c.r1; }, { ind: 2 }) + tr('2차 대면상담완료', function (c) { return c.r2; }, { ind: 2 }) + tr('3차 대면상담완료', function (c) { return c.r3; }, { ind: 2 }) +
        tr('2차 대면상담완료율', function (c) { return pc(c.rate2); }, { ind: 2 }) + tr('3차 대면상담완료율', function (c) { return pc(c.rate3); }, { ind: 2 }) +
        tr('계약실패', function (c) { return c.fail; }, { ind: 1 }) + tr('계약완료(신청일 기준)', function (c) { return c.won; }, { ind: 1, strong: 1 }) +
        tr('계약완료(신청일/종합)', function (c) { return c.wholeWon; }, { ind: 2 }) + tr('계약액(신청일 기준)', function (c) { return S.won(c.wholeAmt); }, { ind: 1 }) +
        tr('매칭대비 계약률(신청일/종합)', function (c) { return pc(c.matchWin); }, { strong: 1 }) + tr('대면대비 계약률(신청일/종합)', function (c) { return pc(c.metWin); }, { strong: 1 }) +
        tr('계약수(종합/확인일)', function (c) { return c.confirmCnt; }) + tr('계약금액(확인일 기준)', function (c) { return S.won(c.confirmAmt); }) +
        tr('평균 객단가(확인일 기준)', function (c) { return c.avgPrice == null ? null : S.won(c.avgPrice); }) +
        '</tbody></table></div>';

      /* 담당자별 (선택 월 + 최근 2개월 전환) */
      var two = calc(items, keys.slice(-2), owners);
      var ownerTable = '<div class="sh-scroll"><table class="sh-table"><thead><tr><th>담당자</th><th>매칭</th><th>대면진행</th><th>계약(신청일)</th><th>계약율</th><th>계약수(확인일)</th><th>계약금액(확인일)</th><th>최근2개월 대면대비 전환</th></tr></thead><tbody>' +
        owners.map(function (nm) { var o = C.owner[nm]; return '<tr><th scope="row">' + h(nm) + '</th><td>' + o.match + '</td><td>' + o.progress + '</td><td>' + o.won + '</td><td>' + h(S.fpct(o.rate)) + '</td><td>' + o.confirmCnt + '</td><td>' + h(S.won(o.confirmAmt)) + '</td><td>' + h(S.fpct(two.owner[nm].metWin)) + '</td></tr>'; }).join('') + '</tbody></table></div>';

      /* 가능 예상 계약수 */
      var lagAll = [0, 0, 0, 0], lagN = 0;
      items.forEach(function (r) { if (r.status === '계약완료' && r.price >= S.CONTRACT_MIN && r.doneDate) { var g = Math.max(0, Math.min(3, S.monthDiff(r.date.slice(0, 7), r.doneDate.slice(0, 7)))); lagAll[g]++; lagN++; } });
      var dist = lagAll.map(function (x) { return lagN ? x / lagN : 0; });
      var rate3 = last3.match ? last3.wholeWon / last3.match : 0, expect = C.match * rate3;
      var fore = '<div class="sh-scroll"><table class="sh-table"><thead><tr><th></th><th>값</th></tr></thead><tbody>' +
        '<tr><th scope="row">' + mm(sel) + ' 매칭 고객수</th><td>' + C.match + '명</td></tr>' +
        '<tr><th scope="row">3개월 평균 종합공사 매칭 대비 계약률</th><td>' + h(S.fpct(S.pct(last3.wholeWon, last3.match))) + '</td></tr>' +
        '<tr style="font-weight:800;background:#F7F9FC"><th scope="row">Expectation 종합 계약수(신청일 기준)</th><td>' + (Math.round(expect * 10) / 10) + '건</td></tr>' +
        ['M-0(당월)', 'M+1(익월)', 'M+2(익익월)', 'M+3 이상(3개월 이상)'].map(function (lb, i) { return '<tr><th scope="row" style="padding-left:16px">' + lb + ' <span class="muted">(분포 ' + Math.round(dist[i] * 100) + '%)</span></th><td>' + (Math.round(expect * dist[i] * 10) / 10) + '건</td></tr>'; }).join('') +
        '<tr><th scope="row">Result 종합 계약수(신청일 기준)</th><td>' + C.wholeWon + '건</td></tr>' +
        '<tr><th scope="row">(신청일 기준) 기대 대비 계약 충족율</th><td>' + (expect ? Math.round(C.wholeWon / expect * 100) + '%' : '-') + '</td></tr></tbody></table></div>';

      /* 대면완료 고객 상태값 관리 */
      var LS = ['대면일자 미작성', '정상', '주의', '경고'], lsCount = {};
      owners.forEach(function (nm) { lsCount[nm] = { '대면일자 미작성': 0, '정상': 0, '주의': 0, '경고': 0 }; });
      items.forEach(function (r) { var s = S.leadState(r); if (s && lsCount[r.owner]) lsCount[r.owner][s]++; });
      var leadTable = '<div class="sh-scroll"><table class="sh-table"><thead><tr><th>담당자</th>' + LS.map(function (s) { return '<th>' + h(s) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        owners.map(function (nm) { var c = lsCount[nm]; return '<tr><th scope="row">' + h(nm) + '</th>' + LS.map(function (s) { return '<td' + ((s === '경고' || s === '대면일자 미작성') && c[s] ? ' style="color:var(--red);font-weight:800"' : '') + '>' + c[s] + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';

      /* 채널별 계약전환율 */
      var chSet = {}; S.CHANNELS.forEach(function (c) { chSet[c] = 1; }); items.forEach(function (r) { if (r.channel) chSet[r.channel] = 1; });
      var chTable = '<div class="sh-scroll"><table class="sh-table"><thead><tr><th>채널</th>' + keys.map(function (k) { return '<th>' + mm(k) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        Object.keys(chSet).map(function (c) { return '<tr><th scope="row">' + h(c) + '</th>' + keys.map(function (k) { return '<td>' + h(S.fpct(chanRate(items, k, c))) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';

      /* 퍼널 막대 (선택 월) */
      var steps = [['상담 신청', C.requests], ['매칭', C.match], ['대면상담 진행', C.progress], ['종합 계약', C.wholeWon]], base = Math.max(C.requests, 1);
      var funnel = steps.map(function (s, i) {
        var conv = i ? S.pct(s[1], steps[i - 1][1]) : null;
        return '<div style="display:flex;align-items:center;gap:8px;margin:5px 0"><div class="small" style="width:92px;flex:none">' + h(s[0]) + '</div><div style="flex:1;min-width:0;background:#EEF1F5;border-radius:6px;overflow:hidden"><div style="width:' + Math.max(3, s[1] / base * 100) + '%;background:' + (i === 3 ? 'var(--primary-dark)' : 'var(--primary)') + ';color:var(--on-primary);font-size:12px;font-weight:800;padding:3px 6px;white-space:nowrap">' + s[1] + '</div></div><div class="small muted" style="width:54px;flex:none;text-align:right">' + (conv == null ? '' : '↓ ' + conv + '%') + '</div></div>';
      }).join('');


      var staffPanel = editStaff ? '<div style="border:1px solid var(--ring);background:var(--tint);border-radius:10px;padding:10px 12px;margin:8px 0" data-staffpanel><b class="small">담당자 이름 편집</b><p class="small muted" style="margin:2px 0 8px">이름을 고치고 <b>저장</b>을 누르면 상담고객 관리대장·리뷰 체크·미팅룸 예약에 적힌 옛 이름도 함께 바뀌어요. 삭제하면 그 담당자의 기록은 \'담당자 미정\'이 돼요.</p>' +
        staffList.map(function (nm, i) { var u = S.staffUsage(nm); return '<form class="field" data-staff-rename="' + i + '" style="margin-bottom:6px;align-items:center"><input type="text" name="nm" maxlength="20" value="' + h(nm) + '" aria-label="담당자 이름" style="flex:1;min-width:100px"><button class="btn small primary">저장</button><button type="button" class="btn small danger" data-staff-del="' + i + '">삭제</button><span class="small muted">기록 ' + u.total + '건</span></form>'; }).join('') +
        '<form class="field" data-staff-add style="margin-top:8px"><input type="text" name="nm" maxlength="20" placeholder="새 담당자 이름" aria-label="새 담당자 이름" style="min-width:120px"><button class="btn small">추가</button></form>' +
        '<div style="margin-top:6px"><button type="button" class="btn small ghost" data-staff-toggle>닫기</button></div></div>' : '';
      el.innerHTML = '<div data-root>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><b class="small">' + mm(sel) + ' 한눈에 <span class="muted">(예시 데이터 기준)</span></b>' +
          '<span style="display:flex;gap:6px;align-items:center"><button type="button" class="btn small" data-staff-toggle>' + ctx.icon('edit') + '담당자 이름 편집</button><select data-month aria-label="월 선택" style="max-width:130px">' + keys.map(function (k) { return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select></span></div>' + staffPanel +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-top:8px">' +
          tile('매칭고객수', n(C.match) + '<small style="font-size:12px;font-weight:500"> 명</small>', P ? '전월 대비 ' + delta(C.match, P.match) : '&nbsp;') +
          tile('대면상담진행률', h(S.fpct(C.progressRate)), '진행 ' + C.progress + '명') +
          tile('종합 계약(신청일)', C.wholeWon + '<small style="font-size:12px;font-weight:500"> 건</small>', '계약액 ' + h(S.won(C.wholeAmt))) +
          tile('매칭대비 계약률', h(S.fpct(C.matchWin)), P ? '전월 ' + h(S.fpct(P.matchWin)) : '&nbsp;') +
          tile('대면대비 계약률', h(S.fpct(C.metWin)), P ? '전월 ' + h(S.fpct(P.metWin)) : '&nbsp;') +
          tile('평균 객단가(확인일)', h(C.avgPrice == null ? '-' : S.won(C.avgPrice)), '계약금액 ' + h(S.won(C.confirmAmt))) +
        '</div>' +
        '<div style="margin-top:14px"><b class="small">단계별 퍼널 (' + mm(sel) + ')</b>' + funnel + '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:14px"><b class="small">월별 추이</b><div class="segmented" role="group" aria-label="그래프 항목">' +
          Object.keys(SER).map(function (k) { return '<button type="button" data-series="' + k + '" class="' + (k === ser ? 'active' : '') + '" aria-pressed="' + (k === ser) + '">' + h(SER[k][0]) + '</button>'; }).join('') + '</div></div>' +
        '<div class="bars" role="img" aria-label="월별 ' + h(sv[0]) + ' 막대 그래프">' + keys.map(function (k, i) {
          return '<div class="bar-col"><div class="bar-val">' + n(vals[i]) + '</div><div class="bar-track"><i class="bar" style="height:' + Math.max(2, vals[i] / max * 100) + '%"></i></div><div class="bar-lab">' + mm(k) + '</div></div>'; }).join('') + '</div>' +
        '<details class="fold" data-sec="0"' + (openSec[0] ? ' open' : '') + '><summary>월별 전체 지표 표 (시트 \'퍼널별 지표\' 구조)</summary>' + table + '</details>' +
        '<details class="fold" data-sec="1"' + (openSec[1] ? ' open' : '') + '><summary>담당자별 지표 (' + mm(sel) + ')</summary><button type="button" class="btn small ghost" data-staff-toggle style="margin-top:4px">' + ctx.icon('edit') + '담당자 이름 편집</button>' + ownerTable + '</details>' +
        '<details class="fold" data-sec="2"' + (openSec[2] ? ' open' : '') + '><summary>가능 예상 계약수</summary>' + fore + '</details>' +
        '<details class="fold" data-sec="3"' + (openSec[3] ? ' open' : '') + '><summary>영업 담당자 대면완료 고객 상태값 관리 (리드타임)</summary>' + leadTable + '</details>' +
        '<details class="fold" data-sec="4"' + (openSec[4] ? ' open' : '') + '><summary>채널별 계약전환율 (신청일 기준)</summary>' + chTable + '</details>' +
        '<p class="data-note"><b>모든 숫자는 (예시) 더미 데이터</b>로 계산한 값이에요. 상담고객 관리대장에 고객을 추가·수정하면 여기도 바로 바뀌어요. 대면상담진행고객수 = 대면상담완료+계약실패+계약완료, 종합 계약 = 계약완료 & 계약가 1,000만원 이상, 확인일 = 계약완료일 기준이에요. 이 브라우저에만 저장돼요.</p></div>';

      var root = el.firstElementChild;
      root.addEventListener('toggle', function (e) { var t = e.target; if (t.dataset && t.dataset.sec) { if (t.open) openSec[t.dataset.sec] = 1; else delete openSec[t.dataset.sec]; } }, true);
      root.querySelector('[data-month]').addEventListener('change', function (e) { d.month = e.target.value; ctx.save(d); });
      root.addEventListener('click', function (e) { var b = e.target.closest('[data-series]'); if (b) { d.series = b.dataset.series; ctx.save(d); } });

      root.addEventListener('click', function (e) {
        if (e.target.closest('[data-staff-toggle]')) { editStaff = !editStaff; ctx.rerender(); if (editStaff) { var sp = el.querySelector('[data-staffpanel]'); if (sp && sp.scrollIntoView) sp.scrollIntoView({ block: 'center' }); } return; }
        var b = e.target.closest('[data-staff-del]'); if (!b) return;
        var nm = staffList[Number(b.dataset.staffDel)], u = S.staffUsage(nm);
        var msg = u.total ? '"' + nm + '" 담당자로 적힌 기록이 ' + u.total + '건 있어요 (관리대장 ' + u.ledger + ' · 리뷰 체크 ' + u.reviews + ' · 미팅룸 ' + u.rooms + ' · 계약현장 ' + u.contracts + ').\n삭제하면 이 기록들의 담당자가 \'미정\'으로 바뀌어요. 삭제할까요?' : '"' + nm + '" 담당자를 삭제할까요?';
        if (confirm(msg)) { var r = S.removeStaff(nm); if (!r.ok) ctx.toast(r.msg); else ctx.toast('담당자를 삭제했어요'); }
      });
      root.addEventListener('submit', function (e) {
        var f = e.target; if (!f.matches || !(f.matches('[data-staff-rename]') || f.matches('[data-staff-add]'))) return; e.preventDefault(); e.stopPropagation();
        var v = f.elements.namedItem('nm').value, r;
        if (f.matches('[data-staff-add]')) { r = S.addStaff(v); if (r.ok) ctx.toast('담당자를 추가했어요'); }
        else { r = S.renameStaff(staffList[Number(f.dataset.staffRename)], v); if (r.ok) ctx.toast(r.same ? '바뀐 내용이 없어요' : '이름을 바꿨어요. 다른 모듈에도 반영했어요'); }
        if (!r.ok) ctx.toast(r.msg);
      });
      var onChange = function () { ctx.rerender(); };
      window.addEventListener('sh-ledger-changed', onChange);
      ctx.onCleanup(function () { window.removeEventListener('sh-ledger-changed', onChange); });
    }
  });
})();
