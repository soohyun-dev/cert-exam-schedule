import type { ExamRound, IsoDate } from "@/lib/data/types";
import { lastDateOf } from "@/lib/schedule/round";
import { RoundCards } from "./RoundCards";
import { RoundTable } from "./RoundTable";

/** 회차가 이보다 많으면(상시검정 등) 지난 회차를 접는다 */
const COLLAPSE_THRESHOLD = 8;

function Rounds({ rounds }: { rounds: ExamRound[] }) {
  return (
    <>
      <RoundCards rounds={rounds} />
      <RoundTable rounds={rounds} />
    </>
  );
}

/**
 * renderedOn은 페이지 생성일(최대 하루 지연)이라 지난 회차를 접는 배치에만 쓴다.
 * 상태 배지는 클라이언트가 현재 날짜로 계산한다.
 */
export function RoundSchedule({ rounds, renderedOn }: { rounds: ExamRound[]; renderedOn: IsoDate }) {
  if (rounds.length <= COLLAPSE_THRESHOLD) return <Rounds rounds={rounds} />;

  const isPast = (round: ExamRound) => (lastDateOf(round) ?? renderedOn) < renderedOn;
  const past = rounds.filter(isPast);
  const upcoming = rounds.filter((round) => !isPast(round));
  return (
    <div className="space-y-4">
      {upcoming.length > 0 ? <Rounds rounds={upcoming} /> : <p className="text-sm text-zinc-500 dark:text-zinc-400">남은 회차가 없습니다.</p>}
      {past.length > 0 && (
        <details className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
          <summary className="cursor-pointer text-sm font-medium">지난 회차 {past.length}개 보기</summary>
          <div className="mt-4">
            <Rounds rounds={past} />
          </div>
        </details>
      )}
    </div>
  );
}
