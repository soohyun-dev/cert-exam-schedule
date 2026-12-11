import { EXAM_SECTION_IDS, SECTION_SCROLL_MARGIN } from "@/lib/exam/sections";
import { SectionHeader } from "@/components/ui/headers";
import { toSeoulDate } from "@/lib/schedule/date";

/** 원문에 결격사유가 아닌 덧붙임("※ 최종합격 발표일을 기준으로…")이 한 행으로 섞여 와서 따로 보여 준다 */
const NOTE_MARK = "※";

/** 국가전문자격 결격사유 (한국산업인력공단 공식 데이터 원문 그대로, 접어 둠) */
export function ExamDisqualifications({ name, reasons: rows, fetchedAt }: { name: string; reasons: string[]; fetchedAt: string }) {
  const reasons = rows.filter((row) => !row.startsWith(NOTE_MARK));
  const notes = rows.filter((row) => row.startsWith(NOTE_MARK));
  return (
    <section id={EXAM_SECTION_IDS.disqualifications} className={`space-y-4 ${SECTION_SCROLL_MARGIN}`} aria-labelledby="disqualifications-heading">
      <SectionHeader id="disqualifications-heading" title={`${name} 결격사유`} description="아래에 해당하면 자격을 받을 수 없어요." />
      <details className="group rounded-card bg-white p-5">
        <summary className="flex items-center justify-between text-sm font-semibold">
          결격사유 {reasons.length}가지 보기
          <span className="text-sub transition-transform group-open:rotate-180" aria-hidden>
            ⌄
          </span>
        </summary>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed">
          {reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ol>
        {notes.map((note) => (
          <p key={note} className="mt-3 rounded-xl bg-canvas p-3 text-sm leading-relaxed text-sub">
            {note}
          </p>
        ))}
        <p className="mt-4 text-xs text-sub">출처: 한국산업인력공단 국가자격 종목 결격사유(공공데이터포털) · {toSeoulDate(new Date(fetchedAt))} 확인. 자세한 기준은 관련 법령과 공고를 확인하세요.</p>
      </details>
    </section>
  );
}
