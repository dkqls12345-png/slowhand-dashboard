# 슬로우핸드 대시보드 — 천천히, 정성껏

슬로우핸드 동탄점 대표 아빈의 개인 대시보드예요. **견적·계약 현황 · 리뷰·마케팅 현황 · 매출 KPI · 동탄 날씨 · 캘린더 · 할 일 · 회의 노트 · 프로젝트**를 한 화면에서 봐요.
HTML·CSS·JavaScript 파일만으로 돌아가고, GitHub Pages(GitHub Actions)로 배포돼요. 바탕은 [dashboard-reference](https://github.com/aihubos/dashboard-reference) 예요.

- 화면의 현장·고객·금액·일정·회의 내용은 모두 **(예시) 가짜 데이터**예요.
- **실제 매출·고객 정보는 이 저장소 파일에 넣지 마세요(공개 저장소예요).** 화면에서 직접 입력한 내용은 **그 기기 브라우저(localStorage)에만** 저장돼요.
- 백업: 화면의 설정·백업에서 **JSON 내보내기**로 받아 두세요. 다른 기기에서는 **가져오기**로 불러와요.
- 날씨는 키 없이 공개 자료(Open-Meteo)를 써요. 이 저장소에는 비밀 키가 없어요. 키를 넣지 마세요.

## 켜진 모듈
날씨(동탄) · 견적·계약 현황(`modules/contracts.js`) · 리뷰·마케팅 현황(`modules/marketing.js`) · 매출·KPI · 캘린더 · 할 일 · 회의·미팅 노트 · 프로젝트 · 즐겨찾기 · 메모

꺼 둔 모듈: 루틴, 뉴스, 시계, 지출 요약, 집중 타이머 (`config.js`에서 `on: true`로 켜고 `version`을 1 올려요)

## 새 모듈
- **견적·계약 현황**: 현장/고객명·견적금액(만원)·상태(견적발송/협의중/계약완료/시공중/완료)·일자·메모. 상태별 건수·합계, 계약 전환율 자동 계산. 추가·수정·삭제.
- **리뷰·마케팅 현황**: 오늘의집 별점·리뷰 수, 네이버 플레이스 방문·블로그 조회·문의 건수를 월별로 직접 입력 → 막대 그래프. 이번 달 마케팅 할 일 체크리스트.

## 내용 고치기
- 모듈 켜기/끄기·순서·날씨 지역: `config.js` (고친 뒤 `version` 올리기)
- 새 모듈 추가: `modules/`에 파일을 만들고 `index.html`에 `<script>` 한 줄, `config.js`에 한 줄 (글자는 `ctx.h()`로 감싸고, 저장은 `ctx.save()`)
- 뉴스를 다시 켜려면: `config.js`의 news를 `on: true`로 + `.github/workflows/pages.yml`에 `python3 scripts/fetch_news.py data/news` 단계와 30분 `schedule`을 되돌려요.

## 배포
Settings → Pages → Source: **GitHub Actions**. `main`에 올리면 자동 배포돼요.
