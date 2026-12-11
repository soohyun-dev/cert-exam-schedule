import { SectionHeader } from "@/components/ui/headers";
import { EXAM_SECTION_IDS, SECTION_SCROLL_MARGIN } from "@/lib/exam/sections";
import type { AcquisitionInfo, AcquisitionSection } from "@/lib/info/acquisition";
import { SITE } from "@/lib/site";

const ROWS: AcquisitionSection[] = ["시험과목", "검정방법", "합격기준"];

/** 시험과목·검정방법·합격기준 (공단 종목별 자격정보 원문 그대로, 국가기술자격만) */
export function ExamInfoSection({ name, info }: { name: string; info: AcquisitionInfo }) {
  return (
    <section id={EXAM_SECTION_IDS.examInfo} className={`space-y-4 ${SECTION_SCROLL_MARGIN}`} aria-labelledby="exam-info-heading">
      <SectionHeader id="exam-info-heading" title={`${name} 시험 과목·합격 기준`} />
      {info.hasChangeNotice && (
        <p className="rounded-card bg-warn-soft p-4 text-sm font-semibold text-warn">
          과목·시험 방법 변경 안내가 있어요. 언제부터 바뀌는지 큐넷 종목 안내에서 꼭 확인하세요.
        </p>
      )}
      <dl className="divide-y divide-line rounded-card bg-white">
        {ROWS.filter((row) => info[row]?.length).map((row) => (
          <div key={row} className="grid gap-2 px-5 py-4 sm:grid-cols-[6rem_minmax(0,1fr)]">
            <dt className="text-sm font-semibold text-sub">{row}</dt>
            <dd className="space-y-1.5">
              {info[row]!.map((line) => (
                <p key={`${line.stage}-${line.text}`} className="text-sm leading-relaxed">
                  {line.stage && <b className="mr-2 text-xs text-sub">{line.stage}</b>}
                  {line.text}
                </p>
              ))}
            </dd>
          </div>
        ))}
        {info.relatedMajors && (
          <div className="grid gap-2 px-5 py-4 sm:grid-cols-[6rem_minmax(0,1fr)]">
            <dt className="text-sm font-semibold text-sub">관련학과</dt>
            <dd className="text-sm leading-relaxed">{info.relatedMajors}</dd>
          </div>
        )}
      </dl>
      <p className="text-xs leading-relaxed text-sub">
        공단 종목별 자격정보 기준 · 세부 출제기준은{" "}
        <a href={SITE.qnetUrl} target="_blank" rel="noopener" className="font-semibold text-brand-strong hover:underline">
          큐넷 자료실 ↗
        </a>
      </p>
    </section>
  );
}
