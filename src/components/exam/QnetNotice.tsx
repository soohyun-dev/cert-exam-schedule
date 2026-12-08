import { SITE } from "@/lib/site";

/** 참고용 안내와 큐넷 원문 링크 */
export function QnetNotice() {
  return (
    <aside className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
      <p>
        <strong>큐넷 공고 기준, 참고용</strong>입니다. 원서접수 마감 시각, 장소, 응시자격 등 정확한 내용은 반드시 큐넷 공고
        원문을 확인하세요.
      </p>
      <a href={SITE.qnetUrl} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
        큐넷에서 공고 원문 보기 ↗
      </a>
    </aside>
  );
}
