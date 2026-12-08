# 데이터 출처 (공공데이터포털 문서 기준, 2026-12-08 확인)

> 아래는 문서에 적힌 내용입니다. 실제 응답 예시는 `fixtures/`에 저장한 뒤 이 문서와 대조합니다.

## 1. 국가자격 시험일정 조회 서비스 (메인 데이터)
- 데이터셋: https://www.data.go.kr/data/15074408/openapi.do
- Endpoint: `https://apis.data.go.kr/B490007/qualExamSchd` (하위 오퍼레이션 경로는 문서에 없음 → 실호출로 확인 필요)
- 형식: JSON / XML (`dataFormat`)

| 요청 파라미터 | 필수 | 설명 |
|---|---|---|
| serviceKey | Y | 인증키 |
| numOfRows | Y | 페이지당 결과 수 |
| pageNo | Y | 페이지 번호 |
| dataFormat | Y | xml / json |
| implYy | Y | 시행년도 |
| qualgbCd | N | T=국가기술, C=과정평가형, W=일학습병행, S=국가전문 |
| jmCd | N | 종목코드 (예: 7910) |

응답 필드: `implYy, implSeq, qualgbCd, qualgbNm, description, docRegStartDt, docRegEndDt, docExamStartDt, docExamEndDt, docPassDt, pracRegStartDt, pracRegEndDt, pracExamStartDt, pracExamEndDt, pracPassDt` (날짜는 `YYYYMMDD`), 래퍼 `resultCode, resultMsg, numOfRows, pageNo, totalCount`.

## 2. 국가자격 종목 목록 정보 (종목코드·종목명·등급)
- 데이터셋: https://www.data.go.kr/data/15003024/openapi.do
- Endpoint: `http://openapi.q-net.or.kr/api/service/rest/InquiryListNationalQualifcationSVC/getList`
- 형식: XML, 요청 파라미터는 `serviceKey`뿐
- 응답 필드: `qualgbcd, qualgbnm, seriescd, seriesnm(등급: 기술사/기능장/기사/산업기사/기능사), jmcd, jmfldnm, obligfldcd, obligfldnm, mdobligfldcd, mdobligfldnm`

## 참고 (보조 후보)
- 15003029 국가기술자격 종목별 시험정보 (`InquiryTestInformationNTQSVC` — getPEList/getMCList/getEList/getCList/getJMList, XML, 현재연도만)

## 미확인 사항
- 일일 호출 한도, 샘플 응답, 1번 API의 정확한 오퍼레이션 경로
