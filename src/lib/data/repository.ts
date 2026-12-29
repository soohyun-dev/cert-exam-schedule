import { parseAcquisitionsSnapshot, type AcquisitionsSnapshot } from "../acquisitions/acquisitions";
import { parseQualInfoSnapshot, type AcquisitionInfo, type QualInfoSnapshot } from "../info/acquisition";
import { parseSitesSnapshot, type SitesSnapshot } from "../sites/sites";
import { parseRegionsSnapshot, type RegionCounts, type RegionsSnapshot } from "../regions/regions";
import { registrationOpenings, type RegistrationOpening } from "../registration/opening";
import { parseDisqualificationsSnapshot, type DisqualificationsSnapshot } from "./disqualifications";
import { existsSync, readFileSync } from "node:fs";
import { difficultyRankOf } from "../stats/topics";
import path from "node:path";
import { cache } from "react";
import { oldest } from "./api";
import { compareRounds } from "./schedule";
import { getEntry, lastCheckedAt, parseSnapshot, type Snapshot } from "./snapshot";
import { parseProfessionalPlan, professionalAnnouncementOf, withProfessionalPlan, type ProfessionalPlan } from "./professionalPlan";
import { parseAnnouncedPlan, planAnnouncementOf, withAnnouncedPlan, type AnnouncedPlan, type PlanAnnouncement } from "./announcedPlan";
import type { SearchItem } from "../search/searchQualifications";
import { aliasesOf } from "./aliases";
import { toCalendarEvents, type CalendarEvent } from "../calendar/events";
import { passRateBandsOf, type PassRateBand } from "../stats/passRateBand";
import { gradeLadderOf, sameFieldPopular } from "./related";
import { buildRoundGroups, roundGroupMembersOf, type RoundGroup, type RoundGroupMembers } from "../schedule/roundGroups";
import { gradeSeason, regularGroups, type GradeSeason } from "../schedule/season";
import { SITE } from "../site";
import { buildRanking, countsFor, rankOf, type RankingEntry } from "../stats/ranking";
import { parseStatsSnapshot } from "../stats/refresh";
import { buildStatsReport, type StatsReport } from "../stats/report";
import type { StatsSnapshot, YearCounts } from "../stats/types";
import { POPULAR_QUALIFICATIONS } from "./popular";
import { GRADES, type ExamRound, type IsoDate, type Qualification } from "./types";

/*
 * 사이트는 GitHub Actions가 커밋한 data/snapshot.json만 읽는다 (빌드 때 API 호출 없음).
 * 데이터 갱신 = 스냅샷 커밋 → Cloudflare 재배포.
 */
const SNAPSHOT_PATH = path.join(process.cwd(), "data", "snapshot.json");

const ANNOUNCED_PLAN_PATH = path.join(process.cwd(), "data", "announced-plan.json");

/** 큐넷 시행계획 공고를 옮긴 파일. 시험일정 API에 그해 회차가 들어오기 전까지만 쓰인다 */
const loadAnnouncedPlan = cache((): AnnouncedPlan | null =>
  existsSync(ANNOUNCED_PLAN_PATH) ? parseAnnouncedPlan(readFileSync(ANNOUNCED_PLAN_PATH, "utf8")) : null,
);

const PROFESSIONAL_PLAN_PATH = path.join(process.cwd(), "data", "announced-plan-professional.json");

/** 큐넷 국가전문자격시험 시행일정 공고를 옮긴 파일. 쓰임은 위와 같다 */
const loadProfessionalPlan = cache((): ProfessionalPlan | null =>
  existsSync(PROFESSIONAL_PLAN_PATH) ? parseProfessionalPlan(readFileSync(PROFESSIONAL_PLAN_PATH, "utf8")) : null,
);

const loadSnapshot = cache((): Snapshot =>
  inDisplayOrder(
    withProfessionalPlan(withAnnouncedPlan(parseSnapshot(readFileSync(SNAPSHOT_PATH, "utf8")), loadAnnouncedPlan()), loadProfessionalPlan()),
  ),
);

/** 공고로 채운 해의 출처 안내 (국가기술 → 국가전문 순으로 찾는다) */
function announcementOf(qualification: Qualification): PlanAnnouncement | null {
  const technical = loadAnnouncedPlan();
  const professional = loadProfessionalPlan();
  return (technical && planAnnouncementOf(technical, qualification)) ?? (professional && professionalAnnouncementOf(professional, qualification)) ?? null;
}

/** 예전 규칙으로 정렬해 저장된 스냅샷도 지금 화면 순서(실기 단독 회차는 맨 뒤)로 읽는다 */
function inDisplayOrder(snapshot: Snapshot): Snapshot {
  for (const years of Object.values(snapshot.schedules)) {
    for (const entry of Object.values(years)) entry?.rounds.sort(compareRounds);
  }
  return snapshot;
}

export interface DataStatus {
  /** 마지막으로 공식 API에서 변경 여부를 확인한 시각 (ISO) */
  checkedAt: string;
  /** 마지막 전체 갱신 시각 (ISO) */
  refreshedAt: string;
  years: number[];
  qualificationCount: number;
}

/** 화면에 보여줄 데이터 상태 (언제 확인했고 얼마나 담고 있는지) */
export function getDataStatus(): DataStatus {
  const snapshot = loadSnapshot();
  return {
    checkedAt: lastCheckedAt(snapshot),
    refreshedAt: snapshot.refreshedAt,
    years: snapshot.years,
    qualificationCount: snapshot.qualifications.length,
  };
}

/** 마지막 전체 갱신 시각 (ISO) */
export function getRefreshedAt(): string {
  return loadSnapshot().refreshedAt;
}

export function getQualifications(): Qualification[] {
  return loadSnapshot().qualifications;
}

export function getQualificationBySlug(slug: string): Qualification | null {
  return getQualifications().find((q) => q.slug === slug) ?? null;
}

export interface YearSchedule {
  year: number;
  rounds: ExamRound[];
  /** 조회에 실패했고 예전 데이터도 없음 ("미공고"와 구분) */
  isUnavailable: boolean;
  /** API에 아직 없어 큐넷 시행계획 공고로 채운 해면 그 공고 안내 */
  announcement?: PlanAnnouncement | null;
}

export interface ExamSchedule {
  years: YearSchedule[];
  /** 표시할 데이터 중 가장 오래된 받은 시각 (ISO) */
  fetchedAt: string;
}

/** 올해와 내년 일정 */
export function getExamSchedule(jmCd: string, thisYear: number): ExamSchedule {
  const snapshot = loadSnapshot();
  const qualification = snapshot.qualifications.find((candidate) => candidate.jmCd === jmCd);
  const years = [thisYear, thisYear + 1].map((year) => {
    const entry = getEntry(snapshot, jmCd, year);
    return {
      year,
      rounds: entry?.rounds ?? [],
      isUnavailable: entry?.unavailable === true,
      announcement: entry?.fromPlan && qualification ? announcementOf(qualification) : null,
      fetchedAt: entry?.fetchedAt ?? snapshot.refreshedAt,
    };
  });
  return {
    years: years.map(({ year, rounds, isUnavailable, announcement }) => ({ year, rounds, isUnavailable, announcement })),
    fetchedAt: oldest(years.map((y) => y.fetchedAt)),
  };
}

/** 한 해의 회차 (스냅샷에 없으면 빈 배열). 공고 전 예상 시기를 만들 직전 해 일정에 쓴다 */
export function getYearRounds(jmCd: string, year: number): ExamRound[] {
  return getEntry(loadSnapshot(), jmCd, year)?.rounds ?? [];
}

/** 올해·내년의 회차 묶음 (메인 화면용) */
export function getRoundGroups(thisYear: number): RoundGroup[] {
  return buildRoundGroups(roundGroupEntries(thisYear), POPULAR_QUALIFICATIONS);
}

/** 올해·내년 정기 회차의 원서접수 (상시 시험 제외). 빌드한 날 이전에 마감한 접수는 뺀다(페이지에 보낼 양 줄이기) */
export function getRegistrationOpenings(thisYear: number, renderedOn: IsoDate): RegistrationOpening[] {
  const entries = roundGroupEntries(thisYear).filter((entry) => entry.rounds.length > 0);
  return registrationOpenings(regularGroups(entries, POPULAR_QUALIFICATIONS)).filter((opening) => opening.end >= renderedOn);
}

/** 홈 회차 묶음마다 전체 종목 이름 (getRoundGroups와 같은 묶음 키) */
export function getRoundGroupMembers(thisYear: number): RoundGroupMembers {
  return roundGroupMembersOf(roundGroupEntries(thisYear), POPULAR_QUALIFICATIONS);
}

function roundGroupEntries(thisYear: number) {
  const snapshot = loadSnapshot();
  return snapshot.qualifications.map((qualification) => ({
    qualification,
    rounds: [thisYear, thisYear + 1].flatMap((year) => getEntry(snapshot, qualification.jmCd, year)?.rounds ?? []),
  }));
}

/** 연도별 시험일정 페이지: 그해 정기 회차 묶음(전 등급)과 등급별 일정 */
export interface YearSeason {
  year: number;
  groups: RoundGroup[];
  grades: GradeSeason[];
}

/** 시험일정 페이지를 만드는 연도 (스냅샷이 담은 올해·내년) */
export function getSeasonYears(): number[] {
  return loadSnapshot().years;
}

/** 그해 시험일정. 스냅샷에 없는 해면 null */
export function getYearSeason(year: number): YearSeason | null {
  const snapshot = loadSnapshot();
  if (!snapshot.years.includes(year)) return null;
  const entries = snapshot.qualifications.map((qualification) => ({
    qualification,
    rounds: getEntry(snapshot, qualification.jmCd, year)?.rounds ?? [],
  }));
  return {
    year,
    groups: regularGroups(entries, POPULAR_QUALIFICATIONS),
    grades: GRADES.map((grade) => gradeSeason(entries, grade, POPULAR_QUALIFICATIONS)),
  };
}

/** 즐겨찾기 화면용: 같은 회차는 한 번만 담고, 종목은 회차 번호 목록으로 가리킨다 (전송량 줄이기) */
export interface FavoriteScheduleIndex {
  rounds: ExamRound[];
  /** slug → 종목코드(캘린더 일정 ID용)와 rounds의 인덱스들 */
  bySlug: Record<string, { jmCd: string; rounds: number[] }>;
}

/** 올해·내년 전 종목 일정을 압축한 색인. 즐겨찾기가 있을 때만 브라우저가 받아 간다 */
export function getFavoriteScheduleIndex(thisYear: number): FavoriteScheduleIndex {
  const snapshot = loadSnapshot();
  const rounds: ExamRound[] = [];
  const indexBySignature = new Map<string, number>();
  const indexOf = (round: ExamRound) => {
    const signature = JSON.stringify(round);
    const known = indexBySignature.get(signature);
    if (known !== undefined) return known;
    indexBySignature.set(signature, rounds.push(round) - 1);
    return rounds.length - 1;
  };

  const bySlug = Object.fromEntries(
    snapshot.qualifications.map((qualification) => [
      qualification.slug,
      {
        jmCd: qualification.jmCd,
        rounds: [thisYear, thisYear + 1].flatMap((year) => (getEntry(snapshot, qualification.jmCd, year)?.rounds ?? []).map(indexOf)),
      },
    ]),
  );
  return { rounds, bySlug };
}

/** 검색용 종목 목록 (클라이언트로 보내므로 필요한 필드만) */
export function getSearchItems(): SearchItem[] {
  const bands = getPassRateBands();
  return getQualifications().map(({ jmCd, name, slug, grade }) => {
    const popularity = POPULAR_QUALIFICATIONS.indexOf(name);
    const aliases = aliasesOf(name);
    const passRateBand = bands.get(jmCd);
    return {
      name,
      slug,
      grade,
      ...(aliases.length > 0 && { aliases }),
      ...(popularity >= 0 && { popularity }),
      ...(passRateBand && { passRateBand }),
    };
  });
}

/** 종목별 합격률 구간 (순위표와 같은 해·같은 대상) */
export function getPassRateBands(): Map<string, PassRateBand> {
  return passRateBandsOf(getRanking()?.entries ?? []);
}

export function examPagePath(slug: string): string {
  return `/exam/${encodeURIComponent(slug)}`;
}

/** 종목의 올해·내년 일정을 캘린더 일정으로 */
export function getCalendarEvents(qualification: Qualification, thisYear: number): CalendarEvent[] {
  const rounds = getExamSchedule(qualification.jmCd, thisYear).years.flatMap((y) => y.rounds);
  return toCalendarEvents(qualification, rounds, { pageUrl: `${SITE.url}${examPagePath(qualification.slug)}` });
}

const DISQUALIFICATIONS_PATH = path.join(process.cwd(), "data", "disqualifications.json");

// 결격사유는 별도 파일(국가전문자격만). 아직 받기 전이면 없을 수 있다.
const loadDisqualifications = cache((): DisqualificationsSnapshot | null =>
  existsSync(DISQUALIFICATIONS_PATH) ? parseDisqualificationsSnapshot(readFileSync(DISQUALIFICATIONS_PATH, "utf8")) : null,
);

const ACQUISITIONS_PATH = path.join(process.cwd(), "data", "acquisitions.json");
/** 취득 당시 연령대·성별 취득자 (한 해가 다 찬 가장 최근 해). 아직 받기 전이면 null */
export const getAcquisitions = cache((): AcquisitionsSnapshot | null => (existsSync(ACQUISITIONS_PATH) ? parseAcquisitionsSnapshot(readFileSync(ACQUISITIONS_PATH, "utf8")) : null));

const QUAL_INFO_PATH = path.join(process.cwd(), "data", "qual-info.json");
const loadQualInfo = cache((): QualInfoSnapshot | null => (existsSync(QUAL_INFO_PATH) ? parseQualInfoSnapshot(readFileSync(QUAL_INFO_PATH, "utf8")) : null));

/** 종목의 시험과목·검정방법·합격기준 (국가기술자격, 원문에서 뽑은 것만). 없으면 null */
export function getAcquisitionInfo(jmCd: string): { info: AcquisitionInfo; fetchedAt: string } | null {
  const item = loadQualInfo()?.items[jmCd];
  return item?.acquisition ? { info: item.acquisition, fetchedAt: item.fetchedAt } : null;
}

const SITES_PATH = path.join(process.cwd(), "data", "exam-sites.json");
/** 시험장 목록 (상설·디지털, 정리된 것). 아직 받기 전이면 null */
export const getExamSites = cache((): SitesSnapshot | null => (existsSync(SITES_PATH) ? parseSitesSnapshot(readFileSync(SITES_PATH, "utf8")) : null));

const REGIONS_PATH = path.join(process.cwd(), "data", "regions.json");
const loadRegions = cache((): RegionsSnapshot | null => (existsSync(REGIONS_PATH) ? parseRegionsSnapshot(readFileSync(REGIONS_PATH, "utf8")) : null));

/** 종목의 거주지별 접수자 (응시자 통계와 같은 해일 때만: 해가 다르면 화면에서 섞여 보이므로 숨김) */
export function getRegionCounts(jmCd: string, statsYear: number): { year: number; counts: RegionCounts } | null {
  const snapshot = loadRegions();
  const counts = snapshot?.items[jmCd];
  return snapshot && counts && snapshot.year === statsYear ? { year: snapshot.year, counts } : null;
}

/** 종목의 결격사유와 받은 시각. API가 종목코드 없이 이름으로만 주므로 이름으로 찾는다 */
export function getDisqualifications(qualificationName: string): { reasons: string[]; fetchedAt: string } | null {
  const snapshot = loadDisqualifications();
  const reasons = snapshot?.items[qualificationName];
  return snapshot && reasons?.length ? { reasons, fetchedAt: snapshot.fetchedAt } : null;
}

const STATS_PATH = path.join(process.cwd(), "data", "stats.json");

// 통계는 별도 파일. 아직 수집 전이면 없을 수 있다.
const loadStats = cache((): StatsSnapshot | null =>
  existsSync(STATS_PATH) ? parseStatsSnapshot(readFileSync(STATS_PATH, "utf8")) : null,
);

export interface Ranking {
  year: number;
  entries: RankingEntry[];
  refreshedAt: string;
}

/** 응시자 많은 순 전체 순위. 첫 수집이 끝나기 전이면 null */
export const getRanking = cache((): Ranking | null => {
  const stats = loadStats();
  if (!stats?.displayYear) return null;
  return { year: stats.displayYear, entries: buildRanking(getQualifications(), stats, stats.displayYear), refreshedAt: stats.refreshedAt };
});

/** 통계 리포트. 전 종목 수집을 마친 해(displayYear)만 */
export const getStatsReport = cache((): StatsReport | null => {
  const stats = loadStats();
  if (!stats?.displayYear) return null;
  return buildStatsReport(getQualifications(), stats, stats.displayYear);
});

export interface CompareStat {
  examinees: number;
  passRateBand?: PassRateBand;
  basis: RankingEntry["basis"];
  writtenRate: number | null;
  practicalRate: number | null;
  /** 응시자 전체 순위 */
  rank: number;
}

export interface CompareStatsIndex {
  /** 통계 기준년도. 아직 없으면 null */
  year: number | null;
  bySlug: Record<string, CompareStat>;
}

/** 비교 페이지용 종목별 통계 요약 (순위표와 같은 기준) */
export function getCompareStats(): CompareStatsIndex {
  const ranking = getRanking();
  if (!ranking) return { year: null, bySlug: {} };
  const bands = passRateBandsOf(ranking.entries);
  const bySlug = Object.fromEntries(
    ranking.entries.map((entry, index): [string, CompareStat] => [
      entry.slug,
      {
        examinees: entry.examinees,
        basis: entry.basis,
        writtenRate: entry.writtenPassRate,
        practicalRate: entry.practicalPassRate,
        rank: index + 1,
        ...(bands.has(entry.jmCd) && { passRateBand: bands.get(entry.jmCd) }),
      },
    ]),
  );
  return { year: ranking.year, bySlug };
}

export interface QualificationStats {
  year: number;
  written: YearCounts | null;
  practical: YearCounts | null;
  /** 최근 5년 (과거 → 최근) */
  history: { year: number; written: YearCounts | null; practical: YearCounts | null }[];
  rank: ReturnType<typeof rankOf>;
  /** 합격률 낮은 순 순위. 응시자가 적어 합격률 순위 대상이 아니면 null */
  difficultyRank: ReturnType<typeof difficultyRankOf>;
  passRateBand: PassRateBand | null;
}

/** 종목 상세용 응시 통계. 데이터가 없으면 null */
export function getQualificationStats(jmCd: string): QualificationStats | null {
  const stats = loadStats();
  const ranking = getRanking();
  const entry = stats?.items[jmCd];
  if (!ranking || !entry || (!entry.written && !entry.practical)) return null;

  const year = ranking.year;
  const years = (entry.written ?? entry.practical ?? []).map((s) => s.year).filter((y) => y <= year).sort();
  return {
    year,
    written: countsFor(entry.written, year),
    practical: countsFor(entry.practical, year),
    history: years.map((y) => ({ year: y, written: countsFor(entry.written, y), practical: countsFor(entry.practical, y) })),
    rank: rankOf(ranking.entries, jmCd),
    difficultyRank: difficultyRankOf(ranking.entries, jmCd),
    passRateBand: passRateBandsOf(ranking.entries).get(jmCd) ?? null,
  };
}

/** URL 파라미터의 한글 slug 복원 (인코딩된 채로 들어올 수 있음) */
export function decodeSlug(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export interface RelatedQualifications {
  /** 같은 줄기의 등급들 (자기 포함, 낮은 등급부터). 없으면 빈 배열 */
  ladder: Qualification[];
  /** 같은 직무분야에서 응시자 많은 종목 */
  popular: Qualification[];
}

/** 종목 페이지의 "다음 자격증·같은 분야 종목" */
export function getRelatedQualifications(target: Qualification): RelatedQualifications {
  const all = getQualifications();
  const examinees = new Map((getRanking()?.entries ?? []).map((entry) => [entry.jmCd, entry.examinees]));
  return {
    ladder: gradeLadderOf(target, all),
    popular: sameFieldPopular(target, all, (jmCd) => examinees.get(jmCd) ?? 0),
  };
}

