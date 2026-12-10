/*
 * 수험생이 흔히 쓰는 종목 줄임말. 사이트 검색과 검색엔진 노출(종목 페이지 제목·설명·FAQ)에 함께 쓴다.
 * 실제로 쓰이는 것이 확인된 것만 넣는다: 검색엔진이 엉뚱한 말로 페이지를 보여 주면 안 되므로 추측해서 늘리지 말 것.
 */
const ALIASES: Record<string, string[]> = {
  정보처리기사: ["정처기"],
  정보처리산업기사: ["정처산기"],
  산업안전기사: ["산안기"],
  산업안전산업기사: ["산안산기"],
  전기산업기사: ["전산기"],
  건설안전기사: ["건안기"],
  "소방설비기사(전기분야)": ["소방전기", "소방설비전기"],
  "소방설비기사(기계분야)": ["소방기계", "소방설비기계"],
  위험물산업기사: ["위산기"],
  사회조사분석사2급: ["사조사", "사회조사2급"],
  임상심리사2급: ["임상2급"],
  감정평가사: ["감평사"],
  "사회복지사 1급": ["사복1급"],
  "1급 청소년상담사": ["청상사 1급"],
  "2급 청소년상담사": ["청상사 2급"],
  "3급 청소년상담사": ["청상사 3급"],
};

/** 이름이 이 말로 시작하는 종목(언어별 등) 모두에 붙는 줄임말 */
const PREFIX_ALIASES: [prefix: string, aliases: string[]][] = [["관광통역안내사(", ["관통사"]]];

/** 종목 줄임말 (없으면 빈 배열) */
export function aliasesOf(name: string): string[] {
  return ALIASES[name] ?? PREFIX_ALIASES.find(([prefix]) => name.startsWith(prefix))?.[1] ?? [];
}

/** 제목용: "정보처리기사(정처기)". 줄임말이 없으면 이름 그대로 */
export function nameWithAlias(name: string): string {
  const [first] = aliasesOf(name);
  return first ? `${name}(${first})` : name;
}
