@AGENTS.md

# 국가자격 시험일정 사이트

국가기술자격(기능사·산업기사·기사·기능장·기술사)과 국가전문자격(세무사·공인노무사 등 100종목) 시험일정을 종목별로 보여주는 정적 사이트.
Next.js 16 (App Router, 정적 내보내기 `output: "export"` → `out/`) + TypeScript + Tailwind v4.
호스팅은 Cloudflare 무료 플랜 정적 파일(`wrangler.jsonc`, Worker 코드 없음), 주소 https://exammoa.kr (www도 같은 사이트, canonical은 exammoa.kr).
데이터는 GitHub Actions가 매일 확인해 `data/snapshot.json`에 커밋하고, 사이트는 그 파일만 읽는다.

## 명령어

| 명령 | 용도 |
|---|---|
| `npm run dev` | 개발 서버 |
| `npm run build` | 프로덕션 빌드 (스냅샷으로 전 종목 생성, API 호출 없음) |
| `npm run snapshot` | 스냅샷 갱신: 바뀐 (구분, 연도)만 다시 받음 (`-- --force`로 전부 강제, **호출 한도 소모**) |
| `npm run stats` | 응시자 통계 갱신: 새 기준년도일 때만 전 종목, 실행당 900회 상한으로 이어 받기 (**호출 한도 소모**) |
| `npm test` | Vitest 단위 테스트 (fixtures 사용, 네트워크 없음) |
| `npm run test:live` | 실제 API 확인 (`.env.local` 필요, 호출 한도 소모) |
| `npm run test:e2e` | Playwright E2E (먼저 `npm run build`, `wrangler dev`로 Cloudflare와 같은 정적 호스팅 재현, 모바일·데스크톱) |
| `npm start` | `out/`을 Cloudflare 로컬 환경(`wrangler dev`)으로 띄움 |
| `npm run check:free-tier` | 과금 방어선 검사 (배포 직전 Actions에서도 실행) |
| `npm run lint` / `npx tsc --noEmit` | 린트 / 타입 검사 |
| `npx next typegen` | `PageProps<"/route">` 같은 라우트 타입 생성 |

## 절대 규칙

- 로그인·회원가입·DB·개인정보 수집 없음.
- 데이터는 공공데이터포털 공식 API만 사용. **큐넷 등 웹페이지 크롤링 금지.**
  - 예외 하나(사용자 결정 2026-12-21): 큐넷 국가기술자격 **시행계획 공고**(연 1회 PDF)를 사람이 옮긴 `data/announced-plan.json`. 시험일정 API에 그해 회차가 들어오기 전까지만 씀(아래 "시행계획 공고"). 같은 방식으로 큐넷 **국가전문자격시험 시행일정 사전 공고**(연 1회 HWP)를 옮긴 `data/announced-plan-professional.json`도 허용(사용자 결정 2026-12-29).
- 인증키는 `DATA_GO_KR_API_KEY` 환경변수로만 받음. 코드·fixtures·커밋에 키를 넣지 않음.
- 모든 날짜는 Asia/Seoul 기준. 날짜는 `'YYYY-MM-DD'` 문자열(`IsoDate`)로 다루고 `Date`는 경계에서만 씀.
- **과금 절대 없음**: 무료 플랜만 씀. `wrangler.jsonc`에 Worker 코드(`main`)·KV·R2·D1 등 유료 가능 기능을 넣지 않음(`src/lib/hosting/freeTier.ts` 테스트와 배포 전 검사가 막음). 카드 등록·유료 플랜·자동 연장 결제가 필요한 방법은 쓰지 않음.
- API 문서에 없는 동작은 추측하지 말고 실제로 호출해 확인한 뒤 `docs/API.md`와 `fixtures/`에 남김.

## 구조

```
src/lib/data/       API 응답 → 도메인 타입 (types, schedule, qualifications, ymd, errors, api, repository)
src/lib/http/       fetchText(재시도) · rateLimiter(동시성·간격 제한)
src/lib/schedule/   날짜·상태 배지·D-day·회차 묶음·메인 섹션 순수 로직 (+ useSeoulToday 클라이언트 훅)
src/lib/search/     한글 초성 검색
src/lib/favorites/  즐겨찾기 저장·색인 훅
src/lib/stats/      응시자 통계: XML 파싱·이어 받기 갱신·순위 계산
src/lib/calendar/   캘린더 일정·.ics(RFC 5545)·구글 캘린더 링크
src/lib/seo/        페이지 메타데이터(OG)·JSON-LD·OG 이미지 렌더러
src/components/     shell/(화면 틀), ui/(제목), exam/(상세), home/(메인), calendar/(연간 달력), ranking/(순위), favorites/(내 종목), freshness/(데이터 상태), search/(검색), ads/(광고 자리), common/(공용)
src/app/            라우트
fixtures/           실제 API 응답 원문 (테스트 입력)
docs/API.md         API 실제 동작 기록
```

- 데이터 흐름(갱신): Actions `refresh-data.yml` → `scripts/refresh-snapshot.ts` → `refresh.ts`(변경 감지·전체 갱신) → `api.ts` → `schedule.ts`/`qualifications.ts`(정규화) → `data/snapshot.json` 커밋 → `deploy-cloudflare.yml`(갱신 성공 후 `workflow_run`)이 빌드·방어선 검사·`wrangler deploy`.
- 데이터 흐름(통계): 같은 Actions에서 `scripts/refresh-stats.ts` → `stats/refresh.ts` → `data/stats.json`. 순위는 `displayYear`(전 종목 수집을 마친 해)만 보여주고, 새 해 수집 중엔 예전 해를 유지함.
- 데이터 흐름(사이트): `repository.ts`가 스냅샷을 읽음 → 페이지. **사이트 코드에서 API를 직접 부르지 말 것.**
- 상태 배지·D-day는 **클라이언트에서** 현재 날짜로 계산함(`useSeoulToday`). 페이지는 하루 동안 캐시되므로 서버에서 계산하면 자정 경계가 틀림.
- **페이지 무게**: 종목 페이지 600여 개를 사람이 열 때마다 받으므로 가볍게 유지함. 전 종목 목록처럼 큰 데이터를 레이아웃·공용 컴포넌트에 넣지 말고 정적 JSON(`/api/search-index` 등)으로 빼서 필요할 때 받음(`useStaticJson`). `e2e/page-weight.spec.ts`가 종목 페이지의 압축 크기 상한(보통 종목 31KB: 정보처리기사·전기기사 등 무거운 인기 종목 기준, 2026-12-30 상호 소개 광고 한 줄로 30KB→31KB, 상시 시험 종목 40KB)을 지킴. 회차표는 표 하나만 그리고 모바일은 CSS로 카드 모양(`RoundTable`, 카드·표 두 벌로 그리지 말 것). 원본 크기는 HTML+RSC로 두 배로 보이므로 기준으로 쓰지 않음.
- **링크 미리 받기 끔**: 링크는 항상 `@/components/common/Link`(prefetch 기본 false)를 씀. `next/link` 직접 import는 린트가 막음. 켜 두면 페이지 하나 열 때 보이는 링크들의 페이지 데이터를 수백 KB~1MB 더 받음(측정 2026-12-11). 대신 손가락이 닿거나 마우스를 올린·포커스한 링크 하나만 그 순간 미리 받고(`router.prefetch`), 누른 뒤 기다리는 동안은 맨 위 진행 막대(`shell/NavigationProgress`, 80ms 안에 넘어가면 안 보임)와 메뉴·탭 아이콘의 회전 고리(`NavPendingHint`, `useLinkStatus`)로 보여 줌. 기다리는 동안 본문은 카드 모양 로딩 화면(`shell/PageLoading`)으로 바뀜: 정적 내보내기는 `loading.tsx`를 지원하지 않아 직접 그리고, 공용 Link의 `onNavigate`가 보내는 신호(`lib/navigation/navigationStart`)로만 켬(클릭만 보면 onClick에서 이동을 막는 링크에 멈춰 있음). 페이지 HTML엔 넣지 않고 이동 중에만 portal로 그림(무게). 하위 페이지 맨 위 "‹ 상위 페이지"는 `PageHeader`의 `back`(브라우저 기록 말고 상위 주소, 검색으로 바로 들어와도 갈 곳이 있게).
- 홈 무게(gzip 30KB 상한, `page-weight.spec`): 전 종목 링크 613개는 `/exams`(전체 종목 페이지)에만 두고 홈·사이드바는 그리로 연결(검색엔진 내부 링크 경로 유지). 홈의 "오늘 한눈에" 타일은 아래 목록의 탭이라 고른 목록 하나만 그림(같은 숫자 중복 제거).
- 홈은 빌드한 달 1일 전에 끝난 회차 묶음을 보내지 않음(`groupsStillShown`). 그래서 홈 E2E는 날짜를 하드코딩하지 말고 `e2e/homeData.ts`로 스냅샷에서 홈에 남는 회차를 골라 시계를 맞춤.
- 검색 제목 연도: 올해 회차가 모두 끝나면 종목 페이지 제목·H1·OG가 내년을 앞세우고, 내년이 공고 전이면 "2027 예상·2026"으로 예상임을 밝힘(`seo/searchYear.ts`).
- 연도별 시험일정(`/schedule/[year]`, `/schedule/[year]/[grade]`): 스냅샷의 해(작년·올해·내년)마다 만든다. `schedule/season.ts`가 정기 회차 묶음과 상시 시험 종목(한 해 8회 이상)을 나누고, 공고 전 등급은 전년도 일정을 "참고"로 표시함. E2E는 연도를 하드코딩하지 말고 메인 링크를 따라감.
- 지난해 보관: 매일 확인은 올해·내년만 하고, 해가 바뀌면 작년 일정은 API 호출 없이 예전 스냅샷에서 옮김(`refresh.ts`의 `ARCHIVED_PAST_YEARS = 1`). 종목 페이지·메인·달력은 계속 올해·내년만 보여 줌.
- 정적 생성: 페이지·`/api/ics/[slug]` 피드·종목별 OG 이미지 모두 `generateStaticParams` + `dynamicParams = false`로 빌드 때 만든다. 정적 내보내기라 라우트 핸들러·메타데이터 파일(아이콘·robots·sitemap·OG)은 `dynamic = "force-static"`이 필요하고, 요청을 읽는 기능(쿠키·헤더·검색 파라미터 서버 처리·ISR·미들웨어)은 쓸 수 없음. 응답 헤더(Content-Type·캐시)는 라우트가 아니라 `public/_headers`에서 정함.
- 본문 글꼴: Pretendard 동적 서브셋을 `scripts/copy-fonts.ts`가 dev·build 전에 `public/fonts/pretendard-<버전>/`로 복사(저장소 제외)하고, layout이 화면을 막지 않게 불러옴(`lib/brand/fontAssets.ts`). CSS 번들에 글꼴 선언을 import하지 말 것(첫 화면을 막는 CSS가 3배가 됨).
- 클라이언트에서 그리는 영역(오늘 날짜 필요)은 자리표시를 실제와 같은 크기로 잡아 CLS를 막는다. 밝은 화면만 지원함(다크 모드 없음, `dark:` 클래스 쓰지 말 것). 로고는 `src/lib/brand/logo.ts`의 SVG 하나를 헤더·아이콘·OG 이미지가 같이 씀.
- 디자인 시스템(자체 제작, 특정 서비스 UI·폰트·로고를 복제하지 않음): 색은 `globals.css` `@theme` 토큰만 씀 — `ink/sub/faint/line/canvas`, 민트·초록 `brand/brand-strong/brand-soft/brand-bright`, `info/warn/bad`(+`-soft`). Tailwind 기본 회색·색상 팔레트(zinc, emerald 등)를 직접 쓰지 말 것. `faint`는 장식 전용(글자에 쓰면 대비 부족).
  - 카드: 테두리 없는 `rounded-card bg-white`, 배경 `canvas`. 숫자는 `num` 유틸리티, 로딩은 `skeleton`, 등장은 `animate-rise`(투명도 변화 없이 살짝 올라오기만: 투명에서 시작하면 LCP가 늦어짐), 누름은 `press`(버튼은 전역 적용).
  - 틀: `components/shell/AppShell`(데스크톱 왼쪽 사이드바 + 전체 너비 본문, 모바일 상단 바 + 하단 탭바). 모바일은 상단 바 메뉴 버튼으로 같은 사이드바를 서랍으로 엶(`SidebarPanel`, 내용을 두 번 그리지 않음). 모바일 탭바는 홈·달력·순위·내 종목(`/#my-exams`)·더보기(서랍)이고, 비교·소개는 서랍에서 감(사용자 결정 2026-12-11). 상단 바 검색 버튼은 서랍을 열고 검색창에 포커스. 페이지 제목은 `components/ui/headers`의 `PageHeader`, 섹션 제목은 `SectionHeader`.
  - 모바일 화면 밖 끌림 방지: html/body `overscroll-behavior-y: none`.
- 시행계획 공고(`data/announced-plan.json`, `lib/data/announcedPlan.ts`): 큐넷은 11~12월에 다음 해 국가기술자격 시행계획을 공고하지만 시험일정 API엔 늦게 들어온다. 그 사이 공고의 등급·회차별 날짜와 종목별 시행회를 `repository.ts`가 스냅샷을 읽을 때 **그해 회차가 비어 있는 종목에만** 채움(파일엔 저장 안 함, API에 들어오면 API 값). 실기 발표는 시험일정 API처럼 1차(현지채점) 날짜를 `finalPass`로, 2차(중앙채점)는 회차표 아래 안내로. "상시" 종목은 공고에 일정이 없어 예상 시기 유지, "미시행" 종목은 "그해 정기시험 없음"(제목도 내년을 앞세우지 않음; 플래너·일정 찾기·필기 면제의 예상 회차는 아직 미시행을 모름). 시행구분 "-"(필기 없음)은 필기 일정을 비움. 해마다 새 공고 PDF로 파일을 다시 만들고, 종목명이 바뀐 종목(예: 산림종묘→임업종묘)은 2026 회차와 비교해 확인할 것.
- 국가전문자격 사전 공고(`data/announced-plan-professional.json`, `lib/data/professionalPlan.ts`): 위와 같이 그해 회차가 빈 자격에만 채움. 접수는 API 모양대로 "정기 시작 ~ 빈자리 마감" 한 기간, 단계 이름(1차·필기·면접 등)과 종목코드 묶음은 직전 해 API 모양을 따름(사용자 결정 2026-12-29). 공고에 회차 번호("'27년" 표기)·세부 종목 회차 배정·등급이 분명하지 않은 자격은 넣지 않고 예상으로 둠. 공고는 큐넷 전문자격(예: 세무사) 공지사항의 "시행일정 사전 (재)공고" 첨부 HWP.
- 공고 전 예상 시기: 종목 페이지에서 공고 전인 해는 직전 해 같은 회차를 초순·중순·말 단위로 보여 준다(`lib/schedule/estimate.ts`). 반드시 "참고·예상" 표시와 함께, 일 단위 날짜는 쓰지 않는다(사용자 결정 2026-12-11; 그 외 추측 데이터 금지는 유지).
- 구글 캘린더 '하나씩 추가'(`GoogleCalendarList`): 가까운 일정 6개만, 링크 주소는 누를 때 만듦(한글 인코딩으로 링크 하나가 800자 가까이 되어 연말 인기 종목 페이지가 무게 상한을 넘었음, 2026-12-21).
- 캘린더 일정 모양(사용자 결정 2026-12-21): 접수·시험 기간은 달력에 며칠짜리 막대로 깔리지 않게 **시작일과 마지막 날 두 건의 하루 일정**으로만 넣음(`calendar/events.ts`의 `dayEventsOf`, 이름 "… 시작"/"… 마감"·"… 마지막 날"). 시작일 일정은 예전 기간 일정 UID를 그대로 써서 기존 구독자 일정이 이어지고, 마지막 날은 UID 끝에 `-end`.
- 캘린더 구독: 수험생은 자기 회차 하나만 필요하므로 회차 → 시험(필기/실기/회차 전체) 순으로 고르게 하고 "전체 회차" 선택지는 없다(사용자 결정). 피드 `/api/ics-round/[slug]/[round]/[stage]`(모든 종목·모든 회차, 끝난 회차도 생성해 구독 주소 유지). 고를 회차가 없으면(올해 끝, 내년 미공고) 전체 피드 `/api/ics/[slug]` 구독을 "공고되면 자동으로 들어옴"으로 안내. `/api/ics-stage/...`는 기존 구독자용으로 유지. 주소 규칙은 `lib/calendar/feeds.ts`.
- 즐겨찾기(내 종목): `lib/favorites` — localStorage(`cert-exam-schedule:favorites:v1`)에만 저장, 서버 전송 없음. 일정은 정적 색인 `/api/favorite-schedules`를 즐겨찾기가 있을 때만 받음.
- 비교함·플래너: 종목 페이지의 "비교에 담기"(최대 3개, 꽉 차면 담기를 막음, 화면 아래 `CompareTray`)와 "나의 시험 플래너"(종목별 목표 회차 + 체크리스트)도 localStorage에만 저장(`lib/utils/localStore`의 `createLocalStore`를 즐겨찾기와 같이 씀).
- 합격률 구간: "어려움" 같은 판단 대신 "합격률 낮음·보통·높음"(작년 최종 합격률로 합격률 순위 대상을 3등분, `stats/passRateBand.ts`)으로 표시.
- 시험 알림(사용자 결정 2026-12-11, 텔레그램 제외): 서버가 사람에게 보내는 방식(웹 푸시 서버·이메일·카톡 메시지)은 구독자 저장이 필요해 쓰지 않음. 종목 페이지 "이 시험 알림 받기" 카드 하나(`ExamAlerts`, 캘린더 구독과 합침: 맨 위 `QuickAlert`, 회차·시험 직접 고르기는 접어 둠)가 다가오는 회차(플래너 목표 우선)를 골라 기기별로: 아이폰은 캘린더 구독(webcal, 알림 포함), 안드로이드는 설치한 앱의 알림(Periodic Background Sync, `lib/alerts`, `public/sw.js`), 그 밖은 캘린더 구독·.ics. 앱 알림은 서비스 워커가 정적 파일 `/api/alerts/[slug]`(빌드 때 계산한 알림 날짜·문구, 캘린더 알림과 같은 규칙)에서 오늘 것만 띄움. 구독 목록은 localStorage + 서비스 워커용 Cache 사본(`exammoa-alerts`, activate에서 지우지 않음).
- 월별 시험일정(`/schedule/[year]/month/[month]`): 원서접수·시험·합격발표 중 하나라도 있는 달마다 만든다(`monthPagesOf`, 사이트맵도 같은 기준). "12월 자격증 시험", "합격자 발표 일정" 검색용으로 그달 시험·발표 목록과 건수를 제목에.
- 종목 FAQ(`seo/faq.ts`): 수험생 검색 표현(단계별 접수, 추가·빈자리 접수, 접수 시간, 필기 면제, 내년 일정)에 맞춘 질문. 데이터나 큐넷 공고 규칙만 답하고, 국가기술자격 규칙은 국가전문자격에 말하지 않음.
- 내 시험 일정 찾기(`/finder`, `lib/finder/recommend.ts`): 종목 → 시기(처음 단계부터/다음 단계만) → 준비 기간(1·2·3·6개월, 추천값 없음: 근거 데이터가 없어 사용자가 고름, 사용자 결정 2026-12-11) → 준비를 마친 뒤 첫 회차 추천. 접수 중이면 큐넷 접수, 아니면 그 회차 알림(`QuickAlert`의 `fixedRoundKey`). 남은 회차가 없으면 직전 해 기준 예상 시기(참고·예상). 데이터는 정적 색인 두 개(`/api/search-index`, `/api/favorite-schedules`).
- 홈 안내 시트(`FinderPromo`): 검색 순위에 불리한 "본문을 가리는 팝업"이 되지 않게 배경을 막지 않는 아래 시트(PC는 오른쪽 아래 카드), 1.2초 뒤 등장. 두 번째 방문부터(방문 수 `cert-exam-schedule:visits:v1`, 탭당 한 번), 홈 상단 알림은 한 번에 하나라 합격발표 배너·접수 마감 임박(2일 이내)이 있는 날엔 안 띄움(사용자 결정 2026-12-11). "다시 보지 않기"는 localStorage, "닫기"는 sessionStorage. transform을 쓰는 `animate-rise` 안에서도 fixed가 깨지지 않게 body에 포털로 그림. E2E는 설정의 `storageState`로 시트를 숨긴 채 시작하고, 시트 테스트는 알릴 일이 없는 먼 날짜(2028년)로 확인함.
- 플래너 목표 회차: 시험이 다 끝나고 발표만 남은 회차는 고를 수 없음(`targetRounds`). 고를 회차가 없으면 내년 예상 회차(`estimatedTargets`, 키는 실제 회차와 같은 "2027-1"이라 공고되면 이어짐).
- 내 일정 찾기 모션: CSS만 씀(라이브러리 없음). 단계는 방향에 따라 좌우로 들어오고, 선택지는 `.stagger`(style `--i`)로 차례로, 고르면 체크(0.16초) → 지금 화면이 빠짐(0.18초) → 다음 화면이 들어옴. 화면 컨테이너 key는 단계만(고른 값을 넣으면 고르는 순간 다시 그려져 번쩍임), 항목 `.stagger`는 투명도를 바꾸지 않음. 결과 전 1.5초 "고르는 중" 연출(`FinderAnalyzing`)은 움직임 줄이기 설정이면 건너뜀.
- 한 장 포스터(`/schedule/[year]/poster`, 이미지 `/schedule/[year]/poster.png`): 국가기술자격 등급별 정기 회차의 접수·시험을 1~12월 막대로 그린 1080×1350 이미지를 빌드 때 생성(`lib/poster`, OG와 같은 글꼴). 공고 전 등급은 직전 해 일정을 회색 "예상"으로, 실기 단독 회차는 뺌. 저장 파일 이름은 "2027_자격증_시험일정_시험모아.png". 인쇄하면 포스터만 나옴. QR은 의존성 추가가 필요해 아직 없음.
- 필기 면제 기간 계산(종목 페이지 `#written-exemption`, 국가기술자격만, `lib/exemption`): 큐넷 시행계획 공고 문구 "필기시험 합격자 발표일로부터 2년간 면제, 실기 원서접수 시점에 면제가 끝났으면 접수 불가"만 근거로 씀. 마지막 날 경계는 공고에 없어 "2년 뒤 같은 날 무렵"으로 말하고, 접수 기간 중 끝나면 "일찍 접수·큐넷 확인". 공고 전 해는 직전 해 회차로 예상(월 단위).
- 합격발표 배너 두 갈래(`PassBanner`): 큐넷 확인 아래에 "필기 붙었어요 → 면제 기간 보기"(국가기술자격 필기 발표가 있는 날만, `/tools/written-exemption`에서 종목을 고르면 그 자리에서 계산(`ExemptionPicker`, 회차는 고른 뒤 `/api/favorite-schedules`에서), 자세히는 `/exam/[slug]#written-exemption`)와 "다음 회차 알림 받기"(`/finder`).
- 종목 머리 버튼: 즐겨찾기(주 버튼) → 공유 메뉴(카카오톡·다른 앱/링크 복사, `ExamShareMenu`) → 더보기 메뉴(비교에 담기, `ExamMoreMenu`). 메뉴는 `common/Popover`.
- 통계 리포트(`/report/[year]`, 이미지 `/report/[year]/card.png`, `lib/stats/report.ts`): `displayYear` 한 해만. 전체 합계(전년 대비), 응시자 증감 TOP 10(전년 응시 1,000명 이상), 결시율 TOP 10(접수 1,000명 이상, (접수−응시)÷접수). 인원 기준은 응시자 순위와 같음(필기, 없으면 실기). 순위 페이지에서 연결.
- 기관 키트(`/kit`)와 종목 위젯(`/embed/[slug]`, `lib/embed/widget.ts`): 위젯은 스크립트 없는 정적 HTML(iframe), 빌드 날짜 기준 끝나지 않은 회차 최대 4개. "다음 회차만"은 같은 파일에 `#next`를 붙여 CSS `:target`으로 첫 회차만 보여 줌(파일을 더 만들지 않음, 높이 280). 확장자가 없어 형식은 `public/_headers`. 전 종목이라 파일 613개가 늘어남(빌드 전체 약 12,000개, 무료 한도 20,000개는 `check:free-tier`가 검사). 기관 안내 메일은 보내지 않음(문안만 사용자에게).
- 응시자격 자가진단(`/tools/eligibility`, `lib/eligibility`): 「국가기술자격법 시행령」 별표 4의2 <2022.2.17 개정> 조항을 그대로 옮김(사용자 승인 2026-12-11). "동일 및 유사 직무분야"·"관련학과"는 판정하지 않고 "큐넷에서 확인할 것"으로 넘김. 결과는 응시 가능(확인할 것 없는 조항) / 조건부 / 해당 조항 없음(가장 가까운 길: 경력·자격만 제안) 세 가지, 불가라고 단정하지 않음. 별표가 개정되면 `rules.ts`와 기준 문구를 고칠 것. 종목 페이지(산업기사 이상)에서 `?grade=`로 연결.
- 내 자격증 기록(`/my/certificates`, `lib/certificates`, noindex): 딴 자격증(종목·연도)을 localStorage(`cert-exam-schedule:certificates:v1`)에만 저장. 다음 단계는 응시자격 규칙표(`eligibility/rules.ts`)에서 가진 최고 등급을 직접 드는 조항만 보여 줌. 공유 카드는 브라우저 캔버스(`share/canvas.ts` 공통, 대화상자는 `common/CardImageButton`).
- 접수 오픈 준비(`/open`, `lib/registration`): 올해·내년 정기 회차의 정기 원서접수(추가접수·상시 시험 제외)만. 국가기술자격은 "보통 첫날 10시"(FAQ와 같은 표현, 공고 확인)로 카운트다운, 국가전문자격은 날짜만. 홈 맨 위 띠(`OpeningStrip`, 7일 안, 발표 배너가 있으면 숨김 — 상시 시험 때문에 마감 임박은 거의 늘 있어 띠를 막지 않음)와 종목 페이지 다음 일정 카드("원서접수 준비하기")에서 연결. 준비 체크는 큐넷 접수에 늘 필요한 것만(`prepare.ts`).
- 분야별 자격증(`/field`, `/field/[분야]`, `lib/field`): 국가기술자격 대직무분야 중 종목 5개 이상인 분야만(얇은 페이지 방지), 국가전문자격 제외(분야=종목명). 주소는 마침표→하이픈(`전기-전자`), 화면은 가운뎃점. 등급 사다리(기능사→기술사), 등급 안은 응시자 많은 순, 다음 정기 접수는 빌드 날 기준 날짜 문구만. 종목 페이지 머리의 분야 이름에서 연결. 맨 위 요약(`field/summary.ts`): 분야 전체 응시자(전년 대비는 전년에도 있던 종목끼리), 최종 합격률 가장 높은·낮은 종목(응시자 100명 이상, 둘 이상일 때만).
- 시험장 찾기(`/exam-sites`, `/exam-sites/[시도]`, `lib/sites`, `data/exam-sites.json`, `npm run sites` 7일마다 지사 25회): 공단 상설시험장·디지털시험센터만(사용자 결정 2026-12-11). 원본은 시험실 단위에 운영 여부가 없고 "사용안함"·"미사용"·가상·교도소·"00시험장" 같은 행이 섞여 있어 걸러 냄. 같은 도로명 번호는 한 곳으로 묶고 이름은 공단 정식 이름 → 장소다운 이름 → 짧은 것, 안내·전화는 고른 행 것만. 시·도는 주소 첫 단어(광주·전남은 통합 주소라 한 페이지). "종목·회차마다 고를 수 있는 시험장이 다름, 큐넷 확인" 안내 필수. 접수 오픈 준비의 시험장 후보에서 연결.
- 종목 페이지 섹션 칩(`ExamSectionNav`, `lib/exam/sections.ts`): 그 종목에 있는 섹션만, 상단 바 아래에 붙음. 섹션 id는 주소(#stats 등)라 바꾸지 말 것. 모바일 행동 바는 아래로 내리는 동안 숨김.
- 시험 전날 체크리스트(`/tools/exam-checklist`, `lib/checklist/examDay.ts`): 국가기술자격 공통 규정만(신분증·허용 공학용계산기·검은색 필기구·입실 시간·작업형 시험장 위치, 큐넷 시행계획 공고 근거). 종목별 준비물은 공식 안내가 있을 때만. 체크 상태는 저장하지 않음. 국가기술자격 종목 페이지 다음 일정이 7일 안의 시험이면 카드에서 연결(`ScheduleEvent.kind`).
- 큰 글씨 보기(상단 바·사이드바 '가' 버튼, `lib/ui/textSize`): 본문 `main`만 `zoom: 1.15`(글자 크기가 px 값이 많아 루트 글꼴 크기로는 안 커짐). 저장값은 layout `<head>` 인라인 스크립트가 첫 화면 전에 html `data-text-size`로 적용(html에 suppressHydrationWarning).
- 연간 응시 계획표(`/my/plan`): 내 종목 일정 표 한 장, 브라우저 인쇄로 PDF. 인쇄할 땐 틀(사이드바·탭바 등)을 `print:hidden`으로 숨김. 개인 페이지라 noindex.
- 데이터 확인 시각: 스냅샷 `checkedAt`(변경 없어도 매일 확인 성공 시 갱신) → 메인 배지·데이터 상태 카드. 기록이 없으면 `refreshedAt`.
- 커서: 버튼·탭·summary의 손가락 커서와 비활성 버튼의 금지 커서는 `globals.css`에서 전역으로 줌. 요소마다 `cursor-pointer`를 붙이지 말 것.
- 방문 통계: Cloudflare Web Analytics(쿠키 없음, 개인 식별 없음)만 씀. Cloudflare가 응답에 비콘을 자동으로 넣으므로(대시보드 자동 설정) 코드에 스크립트를 넣지 말 것(중복 집계). GA처럼 쿠키·개인 식별을 쓰는 도구는 소개 페이지 개인정보 안내를 고치기 전에 넣지 않음.
- 카카오톡 공유: 공식 JS SDK(버전 고정+무결성 해시)를 버튼에 손이 갈 때만 받음(`lib/share/kakao.ts`). JavaScript 키는 공개용(`SITE.kakaoJsKey`). **과금 방지**: 카카오 앱에 비즈월렛·결제 카드를 연결하지 않고 유료 API는 "사용 안 함" 유지 → 일 3만 건 무료 쿼터를 넘으면 실패만 하고 요금 없음(사용자 결정 2026-12-11).
- 광고: `AdSlot`은 `NEXT_PUBLIC_ADS_ENABLED=true`일 때만 빈 칸을 그린다. 켜기 전에 소개 페이지 개인정보 안내를 고칠 것.
- 상호 소개 광고: `lib/partner/partnerAd.ts`의 `PARTNER_AD`(배너·문구·소개 글)를 화면 맨 아래 가로 띠(`ads/PartnerAdCard`, 왼쪽 배너·오른쪽 문구)로 "광고" 표시와 `rel="sponsored"`를 달아 보여 준다. 이미지는 `public/partner/`에 두고 지연 로딩. `until`(서울 기준)이 지나면 다음 빌드부터 빠진다.
- API 실패 시: 실패한 (종목, 연도)는 예전 스냅샷 데이터와 그 받은 시각(`fetchedAt`)을 유지함. 예전 데이터도 없으면 `unavailable`(화면에서 "미공고"와 구분). 불완전한 항목이 있는 (구분, 연도)는 다음 날 다시 받음.

## API 특이사항 (자세한 건 docs/API.md)

- 시험일정 API는 **하루 1,000회, 분당 30회 제한** → `rateLimiter`로 2초 간격.
  - 평소엔 (구분 T/S, 연도)별 목록만 조회(약 6~8회)해 지문을 비교. 바뀐 쌍·새 쌍·불완전 항목이 있는 쌍·7일 지난 쌍만 종목별로 다시 받음(`refreshPlan`).
  - 지문 키: 국가기술 `"2026"`(예전 스냅샷 호환), 국가전문 `"S:2026"`. 쌍별 마지막 갱신 시각은 `pairRefreshedAt`.
  - 국가기술은 공고된 등급의 종목만, 국가전문은 그해 목록이 비어 있지 않으면 전 종목 조회. 상한(기본 800회)을 넘으면 인기 종목 → 지난번에 못 받은 종목 순.
  - 개발 중 `npm run snapshot`, `test:live`도 같은 한도를 씀.
- 시행회차 0("제0회")은 필기 없는 실기 단독 회차. 화면·캘린더 이름은 항상 `schedule/roundName.ts`의 `roundNameOf`/`roundTitleOf`로 만들고 "실기 단독 회차"로 보여 줌(사용자 결정) 회차 순서는 그해 정기 회차 뒤 맨 끝(`compareRounds`, 예전 스냅샷도 읽을 때 다시 정렬, 사용자 결정 2026-12-11).
- 한 페이지 최대 50건. 일정은 등급 회차 단위이고, `jmCd`로 종목별로 걸러 받음.
- 같은 회차가 2행으로 옴 → 이른 접수 기간은 정기, 늦은 기간은 추가(빈자리) 접수.
- 종목 목록의 `seriesnm`은 산업기사도 "기사"로 줌 → 종목명으로 구분.
- 국가전문자격은 일정 description에 종목명이 없고(`jmCd`로 걸러 받음), 한 행이 한 단계(1차·2차·면접…). `ExamRound.stages`에 담고, 화면·일정 계산은 항상 `schedule/stages.ts`의 `stagesOf`로 읽음(필기/실기 필드를 직접 읽지 말 것).
- 응시자 통계·순위는 국가기술자격만(통계 API가 국가전문자격을 다루지 않음).
- 거주지별 접수자(`data/regions.json`, `npm run regions`): 이 API는 개발계정 **월 1,000회**라 응시자 통계 표시 연도가 바뀔 때만 받음(1년 약 180회, 이미 그해면 0회). 종목명으로 맞추고 한 해 모든 회차·지사를 시·도별로 더해 종목 페이지 응시 현황 안에 상위 5곳(통계와 같은 해일 때만).
- 시험 과목·검정방법·합격기준(`data/qual-info.json`, `npm run qual-info`, `lib/info/acquisition.ts`): 공단 종목별 자격정보 "취득방법" 글(큐넷 HTML을 줄로 펼친 것)에서 국가기술자격만 뽑음. 번호(1. / ①)·콜론 없음·한 줄 몰아쓰기·구분 없는 줄을 처리하고, **세 항목 중 하나라도 못 뽑으면 아무것도 안 보여 줌**(일부만 보이면 오해). 뒤에 붙는 작업형 안전 안내는 자르고, 과목 변경 알림은 내용을 옮기지 않고 "큐넷 확인"만(`hasChangeNotice`). 2026-12-11 513개 중 463개. 30일마다 종목당 1회. FAQ는 시험 과목만(합격 기준까지 넣으면 상시 시험 종목 페이지가 무게 상한을 넘음).
- 연령대별 취득자(`data/acquisitions.json`, `npm run acquisitions`, `lib/acquisitions`, `/ranking/age/[연령대]`): 연령별 취득현황 API의 해별 열(yy2~yy6, 뜻은 docs/API.md)로 **2020년부터** 응시자 통계 표시 연도까지 더함(누적은 쓰지 않음, 사용자 결정 2026-12-11). 표시 연도가 바뀔 때만 약 16회, 기준년도 합계가 실기 합격자의 1~1.3배인 종목이 85% 미만이면 저장 안 함. 성별은 쓰지 않음(성별 API는 2023년까지만 다 참). 종목 페이지 응시 현황엔 가장 많은 연령대 한 줄만(상시 시험 종목 무게).
- 결격사유(`data/disqualifications.json`, `npm run disqualifications`, 같은 Actions에서 매일 1회): 국가전문자격만, 종목코드 없이 종목명으로 맞춤. 내용이 바뀔 때만 커밋. 종목 페이지에 원문 그대로 접어서 보여 주고 "※" 행은 덧붙임으로 따로.

## 클린코드 컨벤션

- **단일 책임**: 파일·함수는 한 가지 일만 함. 함수가 길어지면 이름 붙은 작은 함수로 나눔.
- **이름이 설명이 되게**: 축약 금지(`r`, `q`는 짧은 콜백 인자에서만 허용). boolean은 `is/has/should`로 시작. 복잡한 조건은 이름 붙은 변수로 뺌.
- **매직 넘버·문자열 금지**: 모듈 상단 `UPPER_SNAKE_CASE` 상수로 두고 왜 그 값인지 주석을 닮. 단, Next 라우트의 `export const revalidate`처럼 정적 분석이 필요한 값은 리터럴로 둠.
- **순수 함수 우선**: 날짜·상태 로직은 `today`를 인자로 받는 순수 함수로 짬(테스트 가능하게). 부작용(fetch, 시계)은 경계에만 둠.
- **의존성 주입**: `fetch`, `limiter` 등은 옵션으로 주입할 수 있게 해서 테스트에서 바꿀 수 있게 함.
- **조기 반환**: 중첩 if 대신 guard clause.
- **주석은 "왜"만**: 무엇을 하는지는 코드로 드러내고, 주석은 API 특이사항이나 결정 이유를 적음. 한국어로 씀.
- **타입**: `any` 금지. 외부 응답은 `Raw*` 타입으로 받고 정규화 함수에서 도메인 타입으로 바꿈.
- **컴포넌트**: 서버 컴포넌트가 기본. `"use client"`는 브라우저 상태(현재 시각 등)가 필요한 가장 작은 단위에만.
- **중복 제거**: 같은 규칙이 두 곳에 생기면 함수나 상수로 추출함(예: `throwIfGatewayError`, `SCHEDULE_COLUMNS`).

## 테스트

- 로직은 Vitest. 테스트 이름은 한국어로, 동작을 설명함.
- 정규화 테스트는 `fixtures/`의 실제 응답으로 함(`@/test/fixtures`의 `readFixture`).
- 날짜 경계(접수 마감 당일, 자정, 연말)는 반드시 테스트함.
- 실제 API를 부르는 테스트는 `scripts/`(`npm run test:live`)에만 둠.
- E2E(`e2e/`)는 `page.clock.setFixedTime`으로 브라우저 시계를 고정해 클라이언트에서 계산하는 배지·D-day를 확인함. 화면 크기마다 카드/표 중 하나만 보이는 곳은 `filter({ visible: true })`로 고름.

## 작업 방식

- **브랜치 → PR → 한 번에 머지**: main에 바로 push하지 않음(main 머지마다 Cloudflare 배포가 돎). 작업 묶음마다 브랜치를 만들어 기능별로 커밋하고, 묶음이 끝나면 push 한 번 + PR을 만들고, 머지는 사용자가 확인 후 직접 함. 데이터 커밋(Actions)만 main에 직접 들어감.
- **기능 단위로 커밋**함. 커밋 메시지는 `feat:`/`fix:`/`refactor:`/`test:`/`docs:`/`chore:` 접두어 + 영어 요약, 본문은 한국어 가능.
- 커밋 전에 `npx tsc --noEmit && npm run lint && npm test`가 통과해야 함.
- `git mv`처럼 미리 스테이징되는 변경이 다른 커밋에 섞이지 않게, 커밋 전에 `git diff --cached --stat`으로 범위를 확인함.
- 기획서의 단계(1~7)를 하나씩 진행하고, 단계마다 보고한 뒤 확인을 받고 다음 단계로 넘어감.
