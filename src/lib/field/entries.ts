import { getPassRateBands, getQualifications, getRanking, getYearRounds } from "../data/repository";
import type { IsoDate, Qualification } from "../data/types";
import { formatShortPeriod } from "../schedule/date";
import { CONTINUOUS_MIN_ROUNDS } from "../schedule/season";
import { stagesOf } from "../schedule/stages";
import type { PassRateBand } from "../stats/passRateBand";
import { fieldsOf, type FieldEntry, type FieldSummary } from "./fields";
import { fieldStatsSummary, type FieldStatsSummary } from "./summary";

const CONTINUOUS_LABEL = "상시";

/** 빌드 날 이후 마감하는 첫 정기 원서접수 (빌드는 매일이라 날짜 문구만, 상태는 계산하지 않음) */
function nextRegistrationOf(jmCd: string, thisYear: number, renderedOn: IsoDate): string | null {
  const thisYearRounds = getYearRounds(jmCd, thisYear);
  if (thisYearRounds.length >= CONTINUOUS_MIN_ROUNDS) return CONTINUOUS_LABEL;
  const periods = [...thisYearRounds, ...getYearRounds(jmCd, thisYear + 1)]
    .flatMap((round) => stagesOf(round).flatMap((stage) => stage.registrations.filter((r) => !r.isExtra).map((r) => r.period)))
    .filter((period) => period.end >= renderedOn)
    .sort((a, b) => a.start.localeCompare(b.start));
  return periods[0] ? formatShortPeriod(periods[0]) : null;
}

export interface FieldPage {
  field: FieldSummary;
  entries: (FieldEntry & { passRateBand: PassRateBand | null })[];
  statsYear: number | null;
  summary: FieldStatsSummary | null;
}

export function getFields(): FieldSummary[] {
  return fieldsOf(getQualifications());
}

export function getFieldPage(slug: string, thisYear: number, renderedOn: IsoDate): FieldPage | null {
  const field = getFields().find((candidate) => candidate.slug === slug);
  if (!field) return null;
  const ranking = getRanking();
  const examinees = new Map(ranking?.entries.map((entry) => [entry.jmCd, entry.examinees]));
  const bands = getPassRateBands();
  const toEntry = (qualification: Qualification) => ({
    name: qualification.name,
    slug: qualification.slug,
    grade: qualification.grade,
    subField: qualification.subField,
    examinees: examinees.get(qualification.jmCd) ?? null,
    passRateBand: bands.get(qualification.jmCd) ?? null,
    nextRegistration: nextRegistrationOf(qualification.jmCd, thisYear, renderedOn),
  });
  const qualifications = getQualifications().filter((q) => q.field === field.name);
  const jmCds = new Set(qualifications.map((q) => q.jmCd));
  const summary = ranking ? fieldStatsSummary(ranking.entries.filter((entry) => jmCds.has(entry.jmCd)), ranking.year) : null;
  return { field, entries: qualifications.map(toEntry), statsYear: ranking?.year ?? null, summary };
}
