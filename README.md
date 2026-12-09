# 시험모아

기능사·산업기사·기사·기술사 등 **국가기술자격**과 세무사·공인노무사 등 **국가전문자격**의 시험일정(원서접수, 시험일, 합격발표)을 종목별로 보여주는 사이트입니다.

🔗 https://exammoa.kr

- 종목별 상세 (`/exam/전기기사`): 회차표, D-day, 상태 배지(접수 예정·접수 중·마감·시험 완료), 캘린더 추가와 구독
- 메인: 지금 원서접수 중, 다가오는 접수, 이번 달 시험, 초성·줄임말 검색(`ㅈㄱㄱㅅ`, `정처기`)
- 연간 달력 (`/calendar`): 등급 필터, 날짜별 일정
- 응시자 순위 (`/ranking`): 응시자 많은 순, 합격률 순, 등급별. 주제별 TOP 20(`/ranking/hardest`·`easiest`·`popular`). 종목 상세에도 작년 응시자·합격률·최근 5년 추이
- 캘린더 구독 피드 (`/api/ics/전기기사`): 일정이 바뀌면 구독한 캘린더에 반영
- 로그인·회원가입·개인정보 수집이 없고, 서버 비용 0원(Cloudflare 무료 플랜 정적 호스팅)

> 일정은 큐넷 공고 기준이며 참고용입니다. 응시 전 반드시 [큐넷](https://www.q-net.or.kr) 공고를 확인하세요.

## 데이터

공공데이터포털의 한국산업인력공단 **공식 API만** 사용하고, 웹페이지는 크롤링하지 않습니다.

- [국가자격 시험일정 조회 서비스](https://www.data.go.kr/data/15074408/openapi.do)
- [국가자격 종목 목록 정보](https://www.data.go.kr/data/15003024/openapi.do)
- [산업인력 국가기술자격 통계 정보](https://www.data.go.kr/data/15025329/openapi.do) (응시자 순위)

API 실제 동작(주소, 페이지 크기, 호출 한도, 응답 특징)은 [docs/API.md](docs/API.md)에 정리했습니다.

### 갱신 구조

API는 하루 1,000회, 분당 30회 제한이 있고 일정은 자주 바뀌지 않습니다. 그래서 사이트가 API를 직접 부르지 않고 **스냅샷 파일**을 읽습니다.

```
GitHub Actions (매일 04:00 KST)
  └ 연도별 일정 목록만 조회(약 4회) → 지문 비교
      └ 바뀌었거나 7일이 지났으면 전 종목 갱신(약 600회)
          └ data/snapshot.json 커밋 → Cloudflare 자동 배포
```

- 응시자 통계(`data/stats.json`)는 같은 작업에서 따로 받습니다. 연간 집계라 새 해 집계가 나올 때만 전 종목(약 1,000회)을 받고, 하루 900회까지만 쓰고 다음 날 이어 받습니다.
- 사이트는 빌드 때 스냅샷으로 전 종목(513개) 페이지·구독 피드·OG 이미지를 정적 생성합니다. **빌드에는 API 키가 필요 없습니다.**
- API 호출이 실패한 종목은 마지막으로 받은 데이터를 유지하고, 페이지에 마지막 갱신 시각을 표시합니다.
- 상태 배지와 D-day는 브라우저에서 접속 시각(한국시간) 기준으로 계산합니다.

## 개발

Node.js 24 이상.

```bash
npm install
npm run dev          # http://localhost:3000
```

| 명령 | 용도 |
|---|---|
| `npm run build` | 프로덕션 빌드 (스냅샷만 사용) |
| `npm test` | 단위 테스트 (Vitest, 실제 API 응답 fixtures 사용) |
| `npm run test:e2e` | E2E (Playwright, 먼저 `npm run build`) |
| `npm run snapshot` | 스냅샷 갱신, API 키 필요 (`-- --force`로 강제 전체 갱신, 호출 한도 소모) |
| `npm run stats` | 응시자 통계 갱신, API 키 필요 (호출 한도 소모) |
| `npm run test:live` | 실제 API 확인, API 키 필요 |

### 환경변수

`.env.example`을 `.env.local`로 복사해 채웁니다.

| 이름 | 필요한 곳 | 설명 |
|---|---|---|
| `DATA_GO_KR_API_KEY` | 스냅샷 갱신 (로컬, GitHub Actions secret) | 공공데이터포털 인증키. 코드와 저장소에 넣지 않습니다. |
| `NEXT_PUBLIC_SITE_URL` | 배포 (Actions Variables `SITE_URL`) | 사이트 절대 주소(canonical·sitemap·OG). 비우면 로컬 주소를 씁니다. |
| `NEXT_PUBLIC_ADS_ENABLED` | 선택 | `true`면 광고 자리(빈 칸)를 표시. 기본 꺼짐 |

## 배포

정적 내보내기(`out/`)를 Cloudflare 무료 플랜에 올립니다. 서버 코드가 없어 요청 수와 관계없이 비용이 들지 않습니다.

1. GitHub 저장소 Settings → Secrets → Actions에 `DATA_GO_KR_API_KEY`, `CLOUDFLARE_API_TOKEN`("Edit Cloudflare Workers" 템플릿, 영역은 사이트 도메인만), `CLOUDFLARE_ACCOUNT_ID`를 등록합니다.
2. Variables에 `SITE_URL`(예: `https://exammoa.kr`)과, 쓰는 경우 `GOOGLE_SITE_VERIFICATION`, `NAVER_SITE_VERIFICATION`을 등록합니다.
3. **Refresh exam schedule snapshot**가 매일 스냅샷을 확인하고, 성공하면 **Deploy to Cloudflare**가 빌드 → 과금 방어선 검사 → 배포합니다. main 머지 때도 배포됩니다.

도메인은 `wrangler.jsonc`의 `routes`(사용자 도메인)로 연결합니다. 과금 방어선(`npm run check:free-tier`)이 Worker 코드·유료 가능 기능·파일 한도를 막습니다.

## 기술 스택

Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Vitest · Playwright · Cloudflare · GitHub Actions

## 라이선스

- 데이터: 공공데이터포털 (한국산업인력공단) 제공
- 폰트: [Pretendard](https://github.com/orioncactus/pretendard) (SIL OFL 1.1), OG 이미지에 사용
