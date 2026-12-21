import { categoryOf, type ExamRound, type IsoDate } from "../src/lib/data/types";
import { getExamSchedule, getQualifications, getSeasonYears, getYearRounds } from "../src/lib/data/repository";
import { addDays, monthRangeOf, seoulYear, toSeoulDate } from "../src/lib/schedule/date";
import { lastDateOf } from "../src/lib/schedule/round";

/*
 * 홈은 빌드한 달 1일 전에 끝난 회차를 보내지 않는다(groupsStillShown). 그래서 홈 E2E는 날짜를 하드코딩하지 않고,
 * 빌드에 쓴 스냅샷에서 아직 홈에 남는 정보처리기사(기사·산업기사 묶음) 회차를 골라 그 날짜로 시계를 맞춘다.
 */
const INFORMATION_ENGINEER = "1320";

/** 사이트가 쓰는 것과 같은 회차 (시행계획 공고로 채운 해 포함) */
function allRoundsOf(jmCd: string): ExamRound[] {
  return getSeasonYears().flatMap((year) => getYearRounds(jmCd, year));
}

export function engineerRoundsOnHome(): ExamRound[] {
  const monthStart = monthRangeOf(toSeoulDate(new Date())).start;
  return allRoundsOf(INFORMATION_ENGINEER).filter((round) => round.round > 0 && (lastDateOf(round) ?? "") >= monthStart);
}

/** 빌드 날 이후 가장 먼저 열리는 정기 원서접수 (접수 오픈 페이지 E2E용). 없으면 null */
export async function firstUpcomingOpening() {
  const { getRegistrationOpenings } = await import("../src/lib/data/repository");
  const now = new Date();
  const today = toSeoulDate(now);
  return getRegistrationOpenings(now.getFullYear(), today).find((opening) => opening.start > today) ?? null;
}

/**
 * 빌드 날 기준 아직 끝나지 않은 일정이 있는 종목 (종목 페이지의 '구글 캘린더에 하나씩 추가'는 그런 일정만 보여 줌).
 * 전기기사를 먼저 보고, 연말처럼 다 끝났으면 다른 종목. 없으면 null
 */
export function examWithUpcomingSchedule(preferredJmCd = "1150"): { name: string; slug: string } | null {
  const today = toSeoulDate(new Date());
  const hasUpcoming = (jmCd: string) => allRoundsOf(jmCd).some((round) => (lastDateOf(round) ?? "") >= today);
  const qualifications = getQualifications();
  const preferred = qualifications.find((q) => q.jmCd === preferredJmCd);
  if (preferred && hasUpcoming(preferred.jmCd)) return preferred;
  return qualifications.find((q) => hasUpcoming(q.jmCd)) ?? null;
}

/** 상시 시험(한 해 8회 넘음)은 예상 시기를 앞 몇 회만 보여 줘 '내년 예상' E2E에 맞지 않는다 */
const MAX_REGULAR_ROUNDS = 8;

/**
 * 올해 회차가 모두 끝났고 내년은 아직 공고 전(예상 시기를 보여 주는)인 종목과, 올해 마지막 일정 다음 날.
 * '공고 전' 화면 E2E는 공고 여부가 데이터에 따라 바뀌므로 종목을 하드코딩하지 않는다. 없으면 null
 */
export function examAwaitingNextYear({ preferredNames = [], technicalOnly = false }: { preferredNames?: string[]; technicalOnly?: boolean } = {}): { name: string; slug: string; dayAfterYear: IsoDate } | null {
  const baseYear = seoulYear(new Date());
  const qualifications = getQualifications().filter((qualification) => !technicalOnly || categoryOf(qualification.grade) === "T");
  const candidates = qualifications.flatMap((qualification) => {
    const [thisYear, nextYear] = getExamSchedule(qualification.jmCd, baseYear).years;
    const isRegular = thisYear.rounds.length > 0 && thisYear.rounds.length <= MAX_REGULAR_ROUNDS;
    const isAwaiting = nextYear.rounds.length === 0 && !nextYear.isUnavailable && !nextYear.announcement?.notHeld;
    if (!isRegular || !isAwaiting) return [];
    const lastDay = thisYear.rounds.map((round) => lastDateOf(round) ?? "").sort().at(-1)!;
    return [{ name: qualification.name, slug: qualification.slug, dayAfterYear: addDays(lastDay, 1) }];
  });
  return candidates.find((candidate) => preferredNames.includes(candidate.name)) ?? candidates[0] ?? null;
}
