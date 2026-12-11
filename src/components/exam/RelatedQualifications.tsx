import Link from "@/components/common/Link";
import { SectionHeader } from "@/components/ui/headers";
import { examPagePath, type RelatedQualifications as Related } from "@/lib/data/repository";
import type { Qualification } from "@/lib/data/types";

const CHIP = "press inline-flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1.5 text-sm font-medium hover:bg-line";

/** 종목 페이지 아래: 같은 줄기의 다음 등급과 같은 분야 인기 종목 (합격 뒤 "다음 자격증"으로 이어지게) */
export function RelatedQualifications({ current, related }: { current: Qualification; related: Related }) {
  const { ladder, popular } = related;
  if (ladder.length === 0 && popular.length === 0) return null;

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
                    </Link>
                  )}
                </li>
              ))}
            </ol>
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
