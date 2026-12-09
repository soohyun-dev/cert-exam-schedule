# 데이터 출처

공공데이터포털 문서(2026-12-08 확인)와 실제 호출 결과를 함께 정리했다. 실제 응답 원본은 `fixtures/`에 있다.

## 1. 국가자격 시험일정 조회 서비스 (메인 데이터)
- 데이터셋: https://www.data.go.kr/data/15074408/openapi.do
- **실제 호출 주소**: `https://apis.data.go.kr/B490007/qualExamSchd/getQualExamSchdList`
  - 문서에 적힌 기본 주소(`.../qualExamSchd`)로 호출하면 `NO_OPENAPI_SERVICE_ERROR`(12)가 난다.
- 형식: JSON / XML (`dataFormat`)

| 요청 파라미터 | 필수 | 설명 |
|---|---|---|
| serviceKey | Y | 인증키 |
| numOfRows | Y | 페이지당 결과 수. **최대 50** (넘으면 resultCode 930) |
| pageNo | Y | 페이지 번호 |
| dataFormat | Y | xml / json |
| implYy | Y | 시행년도 |
| qualgbCd | N | T=국가기술, C=과정평가형, W=일학습병행, S=국가전문 |
| jmCd | N | 종목코드. 그 종목이 속한 회차만 걸러 준다 |

JSON 응답 형태:
```json
{"header":{"resultCode":"00","resultMsg":"NORMAL SERVICE"},
 "body":{"items":[{ "implYy":"2026","implSeq":1,"description":"국가기술자격 기사 (2026년도 제1회)",
   "docRegStartDt":"20260112", "...": "..." }],"numOfRows":50,"pageNo":1,"totalCount":6}}
```
- 날짜는 `YYYYMMDD` 문자열이고, 값이 없으면 `""`이다.
- 키 오류 같은 게이트웨이 오류는 `{"OpenAPI_ServiceResponse":{"cmmMsgHeader":{...}}}` 형태로 온다.

### 실제 데이터에서 확인한 특징
- **일정은 종목별이 아니라 등급 회차별로 나온다.** 전기기사(1150)와 정보처리기사(1320)는 똑같은 "기사 제1~3회" 일정이다.
- **같은 회차가 2행씩 온다.** 두 행은 필기 원서접수 기간만 다르다. 이른 기간은 정기 접수, 늦은 기간은 추가(빈자리) 접수로 본다.
  - 예: 기사 1회는 01.12~01.15와 01.24~01.25
- 실기 원서접수는 기간이 길게 묶여서 온다(예: 03.23~04.13). 정기와 추가를 나눌 수 없다.
- 필기·실기 시험일은 하루가 아니라 시작~종료 기간이다(CBT 상시 시행 기간).
- 실기만 있는 회차가 있다(예: 전기기능사 "제0회", 필기 필드가 모두 빈 값).
- 2026-12-08 기준 2027년 일정은 기술사 1회분만 올라와 있다.

### 국가전문자격(`qualgbCd=S`) 실측 (2026-12-09, 아직 사이트에 쓰지 않음)
- 같은 시험일정 API에 `qualgbCd=S`로 부르면 국가전문자격 일정이 온다(2026년 71행, 2027년 3행).
- **`description`에 종목명이 없다.** 예: `"전문자격 (2026년도 63회 1차)"`. 다른 필드에도 종목을 가리키는 값이 없다.
- `jmCd`를 함께 주면 그 종목 회차만 걸러 준다 → 종목별로 불러야 이름을 붙일 수 있다(100종목 × 연도).
  - 세무사(9641): 63회 1차·2차 / 공인노무사(9500): 35회 1차·2차·3차 / 공인중개사(9630): 37회 1차·2차.
- **한 행 = 한 단계(1차·2차·3차·면접·필기·실기).** 날짜는 `doc*` 필드(접수·시험·발표)만 쓰고 `prac*`는 비어 있다.
  - 국가기술자격처럼 한 행에 필기~실기가 모두 들어 있지 않으므로 같은 회차의 여러 행을 단계로 묶어야 한다.
- 종목 목록 API의 국가전문자격은 100종목(세무사, 관세사, 감정평가사, 변리사, 공인노무사, 공인중개사, 행정사, 사회복지사 1급 등).
- 원본: `fixtures/schd-2026-S-jm9641.json`, `fixtures/schd-2026-S-jm9500.json`
- 공무원 시험, 공인회계사·법무사·변호사시험 등 다른 기관 시험은 이 API에 없다. 공공데이터포털에서 해당 기관의 공식 Open API는 확인하지 못했다(파일 데이터만 보임).

## 2. 국가자격 종목 목록 정보 (종목코드·종목명·등급)
- 데이터셋: https://www.data.go.kr/data/15003024/openapi.do
- 주소: `http://openapi.q-net.or.kr/api/service/rest/InquiryListNationalQualifcationSVC/getList`
- 형식: XML만 지원. 요청 파라미터는 `serviceKey`뿐이고, 한 번에 전체 613건을 준다.
- 응답 필드: `qualgbcd, qualgbnm, seriescd, seriesnm, jmcd, jmfldnm, obligfldcd, obligfldnm, mdobligfldcd, mdobligfldnm`
- 국가기술자격(`qualgbcd=T`)은 513건이다. `seriesnm` 값은 기술사·기능장·기사·기능사 네 가지뿐이다.
  - **산업기사도 `seriesnm`이 "기사"로 온다.** 그래서 종목명에 "산업기사"가 들어 있는지로 구분한다.
- 종목명에 괄호나 가운뎃점이 들어간 경우가 있다. 예: `소방설비기사(전기분야)`, `항공전기·전자정비기능사`

## 3. 산업인력 국가기술자격 통계 정보 (응시자 순위)
- 데이터셋: https://www.data.go.kr/data/15025329/openapi.do
- 주소: `http://openapi.q-net.or.kr/api/service/rest/InquiryStatSVC/getEventYearPiList` (필기), `.../getEventYearSiList` (실기)
- 형식: XML. 파라미터 `serviceKey`, `baseYY`(기준년도), `jmCd`(종목코드) 모두 필수. 한 번에 한 종목.
- 응답 필드: `jmnm` 종목명, `ilrcnt1~6` 접수자, `ilecnt1~6` 응시자, `ilpcnt1~6` 합격자.
- **접미사 1~5는 기준년도~4년 전, 6은 그 이전 전체 누계**(실측: 2025 조회의 6 = 2024 조회의 5 + 6). 누계는 쓰지 않는다.
- 집계 전인 해(2026-12-08 기준 2026년)와 신설 종목은 `<items/>` 빈 응답. 실기만 있는 종목은 필기 값이 0.
- 시험일정 API와 호출 한도가 따로다. 하루 한도는 개발계정 1,000회로 가정하고 실행마다 900회까지만 쓴다.
- 원본: `fixtures/stat-*.xml`

## 호출 한도 (실측)
- 시험일정 API: 응답 헤더 `X-RateLimit-Limit: 30`. 넘으면 HTTP 429가 나고 약 50초 뒤 풀림 → **분당 30회**.
- 개발계정 일일 한도: **1,000회** (사용자 확인).
- 대응: 스냅샷 방식(매일 연도 목록 4회 확인, 변경 시에만 전체 갱신). 자세한 내용은 CLAUDE.md 참고.

## 인증키
- 포털은 Encoding과 Decoding 두 형태의 키를 준다. `resolveApiKey()`가 어느 쪽이 들어와도 원본 키로 되돌린다.
- 두 API가 같은 키를 쓴다.

## 참고 (보조 후보, 미사용)
- 15003029 국가기술자격 종목별 시험정보: `InquiryTestInformationNTQSVC`. XML만 지원하고 현재연도 일정만 준다.
