import Link from "@/components/common/Link";
import { SectionHeader } from "@/components/ui/headers";
import { examPagePath, type RelatedQualifications as Related } from "@/lib/data/repository";
import type { Qualification } from "@/lib/data/types";

const CHIP = "press inline-flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1.5 text-sm font-medium hover:bg-line";

/** 종목 페이지 아래: 같은 줄기의 다음 등급과 같은 분야 인기 종목 (합격 뒤 "다음 자격증"으로 이어지게) */
export function RelatedQualifications({ current, related }: { current: Qualification; related: Related }) {
  const { ladder, popular } = related;
  if (ladder.length === 0 && popular.length === 0) return null;
  // 바로 위 등급: 이 종목을 딴 사람이 이어서 많이 보는 다음 단계
  const nextStep = ladder[ladder.findIndex((q) => q.jmCd === current.jmCd) + 1] ?? null;

  return (
    <section className="space-y-4" aria-labelledby="related-heading">
      <SectionHeader id="related-heading" title="다음 자격증·같은 분야 종목" />
      <div className="space-y-5 rounded-card bg-white p-5">
        {ladder.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-sub">등급별 (낮은 등급부터)</h3>
            <ol className="mt-2 flex flex-wrap items-center gap-1.5">
              {ladder.map((q, index) => (
                <li key={q.jmCd} className="flex items-center gap-1.5">
                  {index > 0 && <span className="text-faint" aria-hidden>→</span>}
                  {q.jmCd === current.jmCd ? (
                    <span aria-current="page" className="rounded-full bg-brand-soft px-3 py-1.5 text-sm font-bold text-brand-strong">
                      {q.name}
                    </span>
                  ) : (
                    <Link href={examPagePath(q.slug)} className={CHIP}>
                      {q.name}
                      {q.jmCd === nextStep?.jmCd && <span className="rounded-full bg-brand px-1.5 py-0.5 text-[11px] font-bold text-white">다음 단계</span>}
                    </Link>
                  )}
                </li>
              ))}
            </ol>
            {nextStep && <p className="mt-2 text-xs text-sub">등급마다 응시자격(학력·경력)이 달라요. 응시 가능 여부는 큐넷에서 확인하세요.</p>}
          </div>
        )}
        {popular.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-sub">같은 분야에서 응시자가 많은 종목 ({current.subField || current.field})</h3>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {popular.map((q) => (
                <li key={q.jmCd}>
                  <Link href={examPagePath(q.slug)} className={CHIP}>
                    {q.name}
                    <span className="text-xs text-sub">{q.grade}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
