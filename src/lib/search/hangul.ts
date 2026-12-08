const SYLLABLE_START = 0xac00; // '가'
const SYLLABLE_END = 0xd7a3; // '힣'
/** 한 초성에 딸린 음절 수 (중성 21 × 종성 28) */
const SYLLABLES_PER_INITIAL = 588;

const INITIALS = ["ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];
const INITIAL_SET = new Set(INITIALS);

function isSyllable(char: string): boolean {
  const code = char.charCodeAt(0);
  return code >= SYLLABLE_START && code <= SYLLABLE_END;
}

/** 음절의 초성. 한글 음절이 아니면 그대로 */
export function initialOf(char: string): string {
  if (!isSyllable(char)) return char;
  return INITIALS[Math.floor((char.charCodeAt(0) - SYLLABLE_START) / SYLLABLES_PER_INITIAL)];
}

export function isInitialConsonant(char: string): boolean {
  return INITIAL_SET.has(char);
}

/**
 * 검색어 한 글자가 대상 한 글자와 맞는지.
 * 검색어 글자가 초성(ㄱ~ㅎ)이면 대상 음절의 초성과 비교한다. ("ㅈ" ↔ "전")
 */
export function charMatches(queryChar: string, targetChar: string): boolean {
  if (queryChar === targetChar) return true;
  return isInitialConsonant(queryChar) && initialOf(targetChar) === queryChar;
}

/**
 * 대상 문자열에서 검색어가 처음 맞는 위치 (없으면 -1).
 * 완성형·초성·섞어 쓰기 모두 지원: "전기", "ㅈㄱㄱㅅ", "전ㄱ기ㅅ"
 */
export function indexOfKorean(target: string, query: string): number {
  if (query.length === 0) return 0;
  const targetChars = [...target];
  const queryChars = [...query];
  for (let start = 0; start + queryChars.length <= targetChars.length; start++) {
    const isMatch = queryChars.every((q, i) => charMatches(q, targetChars[start + i]));
    if (isMatch) return start;
  }
  return -1;
}

/** 비교용 정규화: 공백·괄호·가운뎃점 제거, 영문 소문자 */
export function normalizeForSearch(text: string): string {
  return text.toLowerCase().replace(/[\s()[\]·・\-_.]/g, "");
}
