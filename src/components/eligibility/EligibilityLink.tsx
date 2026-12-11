import Link from "@/components/common/Link";
import type { Grade } from "@/lib/data/types";

/** 응시자격 제한이 있는 등급(산업기사·기사·기능장·기술사)의 종목 페이지에서 자가진단으로 */
const RESTRICTED_GRADES: Grade[] = ["산업기사", "기사", "기능장", "기술사"];

export function EligibilityLink({ grade }: { grade: Grade }) {
  if (!RESTRICTED_GRADES.includes(grade)) return null;
  return (
    <Link href={`/tools/eligibility?grade=${encodeURIComponent(grade)}`} className="press flex items-center justify-between gap-3 rounded-card bg-white p-5 hover:ring-2 hover:ring-brand/30">
      <span>
        <span className="block font-bold">{grade} 응시자격 자가진단</span>
        <span className="mt-1 block text-sm text-sub">학력·경력·보유 자격으로 응시할 수 있는지 확인해요.</span>
      </span>
      <span className="text-sub" aria-hidden>
        ›
      </span>
    </Link>
  );
}
