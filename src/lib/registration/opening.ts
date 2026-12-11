import { PROFESSIONAL_GRADE, type IsoDate } from "../data/types";
import { daysBetween, addDays } from "../schedule/date";
import type { QualificationLink, RoundGroup } from "../schedule/roundGroups";
import { stagesOf } from "../schedule/stages";

/*
 * 접수 오픈 준비: 정기 회차의 원서접수가 열리는 날을 미리 알려 준다.
 * 시각은 큐넷 공고 기준 국가기술자격 "보통 첫날 10시"(seo/faq.ts와 같은 표현)만 쓰고, 국가전문자격은 날짜만.
 */

/** 홈·종목 페이지에 접수 오픈을 알리기 시작하는 날 수 */
export const OPENING_LEAD_DAYS = 7;
/** 국가기술자격 원서접수가 보통 열리는 시각 (큐넷 공고, 회차마다 공고 확인 필요) */
export const TECHNICAL_OPENING_HOUR = 10;
/** 홈에 보내 둘 기간: 매일 다시 빌드되지만, 빌드가 며칠 밀려도 띠가 빠지지 않게 넉넉히 */
export const HOME_OPENING_DAYS = 31;
/** 접수 오픈 페이지에 미리 보여 줄 기간 */
export const OPENING_LIST_DAYS = 90;

export interface RegistrationOpening {
  /** 묶음 키 + 접수 이름 (같은 회차의 필기·실기 접수를 가름) */
  key: string;
  /** 예: "기사·산업기사 2027년 제1회" */
  title: string;
  /** 예: "필기 원서접수" */
  kind: string;
  start: IsoDate;
  end: IsoDate;
  isTechnical: boolean;
  qualificationCount: number;
  examples: QualificationLink[];
}

/** 정기 회차 묶음의 정기 원서접수(추가·빈자리 접수 제외)를 시작일 순으로 */
export function registrationOpenings(groups: RoundGroup[]): RegistrationOpening[] {
  return groups
    .flatMap((group) =>
      stagesOf(group.round).flatMap((stage) =>
        stage.registrations
          .filter((registration) => !registration.isExtra)
          .map((registration) => ({
            key: `${group.key}-${registration.uidKey}`,
            title: group.title,
            kind: registration.label,
            start: registration.period.start,
            end: registration.period.end,
            isTechnical: !group.grades.includes(PROFESSIONAL_GRADE),
            qualificationCount: group.qualificationCount,
            examples: group.examples,
          })),
      ),
    )
    .sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title));
}

/** 아직 마감하지 않았고 withinDays 안에 시작하는(또는 이미 열린) 접수 */
export function openingsAround(openings: RegistrationOpening[], today: IsoDate, withinDays: number): RegistrationOpening[] {
  const until = addDays(today, withinDays);
  return openings.filter((opening) => opening.end >= today && opening.start <= until);
}

/** 서울 기준 지금: 날짜와 자정부터 지난 분 */
export interface SeoulClock {
  date: IsoDate;
  minutes: number;
}

export type OpeningCountdown =
  | { state: "days"; days: number }
  /** 오늘 열림, 열리는 시각 전 (국가기술자격만) */
  | { state: "today"; minutesLeft: number }
  | { state: "open"; daysLeft: number }
  | { state: "closed" };

/** 접수 오픈까지 남은 때. 시각을 모르는 국가전문자격은 그날 0시에 열린 것으로 본다(날짜만 보여 줌) */
export function openingCountdown(opening: RegistrationOpening, now: SeoulClock): OpeningCountdown {
  if (now.date > opening.end) return { state: "closed" };
  if (now.date < opening.start) return { state: "days", days: daysBetween(now.date, opening.start) };
  const openingMinutes = opening.isTechnical ? TECHNICAL_OPENING_HOUR * 60 : 0;
  if (now.date === opening.start && now.minutes < openingMinutes) return { state: "today", minutesLeft: openingMinutes - now.minutes };
  return { state: "open", daysLeft: daysBetween(now.date, opening.end) };
}

/** 가장 먼저 열리는(또는 열려 있는) 접수 하나. 홈 띠·종목 카드용 */
export function nearestOpening(openings: RegistrationOpening[], today: IsoDate, withinDays = OPENING_LEAD_DAYS): RegistrationOpening | null {
  return openingsAround(openings, today, withinDays).find((opening) => opening.start >= today) ?? null;
}
