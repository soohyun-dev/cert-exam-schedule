import { MIN_EXAMINEES_FOR_PASS_RATE, type RankingEntry } from "../stats/ranking";

/*
 * 분야 페이지 맨 위 요약: 분야 전체 응시자(응시자 순위와 같은 기준), 전년 대비, 최종 합격률이 가장 높은·낮은 종목.
 * 합격률은 응시자 순위의 합격률 순위와 같은 표본 기준(응시자 100명 이상)만 비교한다.
 */

export interface PassRateExtreme {
  name: string;
  slug: string;
  rate: number;
}

export interface FieldStatsSummary {
  year: number;
  examinees: number;
  /** 전년에도 응시자가 있던 종목들의 합으로 비교 (새 종목이 증가로 잡히지 않게) */
  comparable: { current: number; previous: number } | null;
  highest: PassRateExtreme | null;
  lowest: PassRateExtreme | null;
}

const toExtreme = (entry: RankingEntry): PassRateExtreme => ({ name: entry.name, slug: entry.slug, rate: entry.practicalPassRate! });

export function fieldStatsSummary(entries: RankingEntry[], year: number): FieldStatsSummary | null {
  if (entries.length === 0) return null;
  const withPrevious = entries.filter((entry) => entry.previousExaminees);
  const rated = entries
    .filter((entry) => entry.practicalPassRate !== null && entry.examinees >= MIN_EXAMINEES_FOR_PASS_RATE)
    .sort((a, b) => b.practicalPassRate! - a.practicalPassRate!);
  return {
    year,
    examinees: entries.reduce((sum, entry) => sum + entry.examinees, 0),
    comparable:
      withPrevious.length > 0
        ? { current: withPrevious.reduce((sum, entry) => sum + entry.examinees, 0), previous: withPrevious.reduce((sum, entry) => sum + entry.previousExaminees!, 0) }
        : null,
    // 비교할 종목이 둘 이상일 때만 (하나면 가장 높은 것과 낮은 것이 같음)
    highest: rated.length >= 2 ? toExtreme(rated[0]) : null,
    lowest: rated.length >= 2 ? toExtreme(rated.at(-1)!) : null,
  };
}
