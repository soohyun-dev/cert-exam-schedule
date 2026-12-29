import type { ExamRound, Grade, Qualification } from "./types";

export const SNAPSHOT_VERSION = 1;

/** 한 종목·한 연도의 일정 */
export interface ScheduleEntry {
  rounds: ExamRound[];
  /** 이번 갱신에 실패해 예전 데이터를 유지했을 때만 그 데이터의 받은 시각. 없으면 snapshot.refreshedAt */
  fetchedAt?: string;
  /** 조회에 실패했고 예전 데이터도 없을 때 true ("미공고"와 구분) */
  unavailable?: true;
  /** 읽을 때만: API에 아직 없어 큐넷 시행계획 공고로 채운 해 (파일에는 저장하지 않음, data/announcedPlan.ts) */
  fromPlan?: true;
  /** 읽을 때만: 공고에 그해 "미시행"으로 나온 종목 */
  notHeld?: true;
}

/**
 * GitHub Actions가 만들어 data/snapshot.json에 커밋하는 전체 데이터.
 * 사이트는 빌드 때 이 파일만 읽고 API를 직접 부르지 않는다.
 */
export interface Snapshot {
  version: typeof SNAPSHOT_VERSION;
  /** 마지막 전체 갱신 시각 (ISO) */
  refreshedAt: string;
  /**
   * 마지막으로 모든 연도 목록 확인에 성공한 시각 (ISO). 변경이 없어도 매일 갱신해
   * 화면에 "언제 확인한 데이터인지" 보여준다. 예전 스냅샷엔 없을 수 있다.
   */
  checkedAt?: string;
  /** (구분, 연도)별 마지막으로 다시 받은 시각. 키는 yearDigests와 같다. 없으면 refreshedAt */
  pairRefreshedAt?: Record<string, string>;
  /** 일정이 있던 (구분, 연도)의 목록이 갑자기 비기 시작한 시각. 이 동안은 예전 일정을 유지한다(refresh.ts holdSuddenEmpty) */
  emptySince?: Record<string, string>;
  years: number[];
  /** (구분, 연도)별 전체 일정 목록의 지문. 매일 이것만 비교해 변경을 감지한다. 키: 국가기술 "2026", 국가전문 "S:2026" */
  yearDigests: Record<string, string>;
  qualifications: Qualification[];
  /** schedules[jmCd][year] */
  schedules: Record<string, Record<string, ScheduleEntry>>;
}

export function getEntry(snapshot: Snapshot | null, jmCd: string, year: number): ScheduleEntry | undefined {
  return snapshot?.schedules[jmCd]?.[String(year)];
}

/** 시험일정 API description의 등급 표기: 산업기사 회차는 "기사"로 공고된다 */
export type AnnouncedGrade = Exclude<Grade, "산업기사">;

export function announcedGradeOf(grade: Grade): AnnouncedGrade {
  return grade === "산업기사" ? "기사" : grade;
}

/**
 * diff가 작도록 종목·회차를 한 줄씩 쓴다.
 * (전체 갱신 때 바뀐 회차만 diff에 나온다)
 */
export function serializeSnapshot(snapshot: Snapshot): string {
  const json = (value: unknown) => JSON.stringify(value);
  const lines: string[] = [];
  const push = (line: string) => lines.push(line);

  push("{");
  push(`  "version": ${json(snapshot.version)},`);
  push(`  "refreshedAt": ${json(snapshot.refreshedAt)},`);
  if (snapshot.checkedAt) push(`  "checkedAt": ${json(snapshot.checkedAt)},`);
  if (snapshot.pairRefreshedAt) push(`  "pairRefreshedAt": ${json(snapshot.pairRefreshedAt)},`);
  if (snapshot.emptySince && Object.keys(snapshot.emptySince).length > 0) push(`  "emptySince": ${json(snapshot.emptySince)},`);
  push(`  "years": ${json(snapshot.years)},`);
  push(`  "yearDigests": ${json(snapshot.yearDigests)},`);
  push(`  "qualifications": [`);
  snapshot.qualifications.forEach((q, i, all) => push(`    ${json(q)}${i < all.length - 1 ? "," : ""}`));
  push("  ],");
  push(`  "schedules": {`);
  const jmCodes = Object.keys(snapshot.schedules).sort();
  jmCodes.forEach((jmCd, jmIndex) => {
    push(`    ${json(jmCd)}: {`);
    const years = Object.keys(snapshot.schedules[jmCd]).sort();
    years.forEach((year, yearIndex) => {
      const entry = snapshot.schedules[jmCd][year];
      const fetchedAt = entry.fetchedAt ? `"fetchedAt": ${json(entry.fetchedAt)}, ` : "";
      const unavailable = entry.unavailable ? `"unavailable": true, ` : "";
      push(`      ${json(year)}: { ${fetchedAt}${unavailable}"rounds": [`);
      entry.rounds.forEach((r, i, all) => push(`        ${json(r)}${i < all.length - 1 ? "," : ""}`));
      push(`      ] }${yearIndex < years.length - 1 ? "," : ""}`);
    });
    push(`    }${jmIndex < jmCodes.length - 1 ? "," : ""}`);
  });
  push("  }");
  push("}");
  return lines.join("\n") + "\n";
}

/** 마지막 확인 시각 (기록이 없으면 마지막 전체 갱신 시각) */
export function lastCheckedAt(snapshot: Snapshot): string {
  return snapshot.checkedAt ?? snapshot.refreshedAt;
}

export function parseSnapshot(text: string): Snapshot {
  const parsed = JSON.parse(text) as Snapshot;
  if (parsed.version !== SNAPSHOT_VERSION) {
    throw new Error(`지원하지 않는 스냅샷 버전: ${parsed.version}`);
  }
  return parsed;
}
