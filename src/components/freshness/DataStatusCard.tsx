import Link from "@/components/common/Link";
import type { DataStatus } from "@/lib/data/repository";
import { formatSeoulMonthDayTime } from "./format";
import { FreshnessPill } from "./FreshnessPill";

/** 데이터가 어디서 오고 언제 확인했는지. "관리되는 사이트"임을 보여주는 메인 하단 카드 */
export function DataStatusCard({
  status,
  hasAboutLink = true,
}: {
  status: DataStatus;
  /** 소개 페이지 안에서는 자기 링크라 숨김 */ hasAboutLink?: boolean;
}) {
  const facts = [
    { label: "확인 주기", value: "매일 새벽 4시 자동" },
    {
      label: "일정 전체 갱신",
      value: formatSeoulMonthDayTime(status.refreshedAt),
    },
    {
      label: "담고 있는 일정",
      value: (
        <>
          <span className="whitespace-nowrap">{status.years.join("·")}년</span> ·{" "}
          <span className="whitespace-nowrap">{status.qualificationCount}개 종목</span>
        </>
      ),
    },
    { label: "출처", value: "한국산업인력공단 공식 API" },
  ];
  return (
    <section
      className="rounded-card bg-white p-6"
      aria-labelledby="data-status"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="data-status" className="text-[17px] font-bold">
          데이터 상태
        </h2>
        <FreshnessPill checkedAt={status.checkedAt} />
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 lg:grid-cols-4">
        {facts.map((fact) => (
          <div key={fact.label}>
            <dt className="text-xs text-sub">{fact.label}</dt>
            <dd className="num mt-1 text-sm font-semibold">{fact.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 text-xs leading-relaxed text-sub">
        공공데이터포털의 큐넷 시험일정 API를 매일 확인해, 바뀐 일정이 있으면
        자동으로 반영합니다. 정확한 내용은 큐넷 공고 원문을 확인하세요.{" "}
        {hasAboutLink && (
          <Link
            href="/about"
            className="font-semibold text-brand-strong hover:underline"
          >
            데이터 안내
          </Link>
        )}
      </p>
    </section>
  );
}
