/*
 * ★ 여기가 내 대시보드의 "설정 파일"이에요. (코딩을 몰라도 고칠 수 있어요)
 *
 * 1) modules 목록: 위에서부터 화면에 나오는 순서예요.
 *      on: true  → 보여요 / on: false → 숨겨요
 *      size: 'half' → 반 칸 / 'full' → 한 줄 전체
 *    줄을 위아래로 옮기면 순서가 바뀌어요.
 * 2) settings: 모듈마다 처음 값을 정할 수 있어요 (예: 날씨 지역).
 * 3) 고친 뒤에는 version 숫자를 1 올리세요. 그래야 이미 열어 본 브라우저에도 새 배치가 적용돼요.
 *
 * 화면에서 직접 하는 방법도 있어요: [모듈 추가] 버튼 → 추가·빼기·순서 바꾸기 (내 브라우저에만 저장).
 */
window.DASHBOARD_CONFIG = {
  version: 3,

  // 브라우저 탭 제목 (검색 결과에 보이는 제목은 index.html 의 <title> 을 고치세요)
  title: '슬로우핸드 대시보드 · 슬로우핸드 동탄점',
  siteName: '슬로우핸드 대시보드',
  tagline: '천천히, 정성껏',

  // 왼쪽 아래에 보이는 프로필 (내 이름으로 바꿔 보세요)
  profile: { name: '아빈', role: '슬로우핸드 동탄점 대표' },

  // 홈 화면 맨 위 안내 문구 (지워도 돼요. HTML 가능)
  intro: '<b>슬로우핸드 동탄점 대표 아빈</b>의 대시보드예요. 견적·계약, 리뷰·마케팅, 매출을 한눈에 봐요. 화면의 일정·숫자·고객·회의 내용은 모두 <b>(예시)</b>이고, 직접 적은 내용은 <b>이 브라우저에만</b> 저장돼요.',

  modules: [
    // ── 오늘 ──
    { id: 'weather',   on: true,  size: 'full', settings: { place: 'dongtan' } },   // 지역: dongtan, seoul, suwon, pangyo, busan ...

    // ── 회사 매출·계약·고객 ──
    { id: 'contracts', on: true,  size: 'full' },  // 견적·계약 현황 (새 모듈)
    { id: 'marketing', on: true,  size: 'full' },  // 리뷰·마케팅 현황 (새 모듈)
    { id: 'kpi',       on: true,  size: 'half' },   // 매출·KPI (예시 숫자)

    // ── 일정·업무 ──
    { id: 'calendar',  on: true,  size: 'full' },  // 월간 달력
    { id: 'todo',      on: true,  size: 'half' },
    { id: 'meetings',  on: true,  size: 'half' },   // 회의·미팅 노트
    { id: 'projects',  on: true,  size: 'full' },

    // ── 도구 ──
    { id: 'links',     on: true,  size: 'half' },
    { id: 'memo',      on: true,  size: 'half' },

    // ── 꺼 둔 모듈 (필요하면 on: true 로 바꾸고 version 을 올리세요) ──
    { id: 'routine',   on: false, size: 'half' },
    { id: 'news',      on: false, size: 'half', settings: { category: 'general', feed: 'all', count: 8 } },  // 켜려면 .github/workflows/pages.yml 에 뉴스 갱신 단계도 되돌려야 해요
    { id: 'clock',     on: false, size: 'half' },
    { id: 'expenses',  on: false, size: 'half' },
    { id: 'pomodoro',  on: false, size: 'half' }
  ]
};
