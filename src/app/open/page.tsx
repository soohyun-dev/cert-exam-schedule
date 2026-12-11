import { SITE } from "@/lib/site";
import { OpeningBoard } from "@/components/registration/OpeningBoard";
import { PageHeader, SectionHeader } from "@/components/ui/headers";
import Link from "@/components/common/Link";
import { getRegistrationOpenings } from "@/lib/data/repository";
import { REGISTRATION_PREPARE_ITEMS } from "@/lib/registration/prepare";
import { seoulYear, toSeoulDate } from "@/lib/schedule/date";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "자격증 원서접수 오픈 준비 | 접수 시작 카운트다운·준비물",
  description: "다음 국가자격 정기 원서접수가 열리기까지 남은 시간과 접수 전에 챙길 것(큐넷 로그인, 사진, 결제 수단, 시험장 후보). 큐넷 공고 기준.",
  path: "/open",
});

export default function OpeningPage() {
  const now = new Date();
  const openings = getRegistrationOpenings(seoulYear(now), toSeoulDate(now));
  return (
    <div className="animate-rise mx-auto max-w-2xl space-y-10">
      <PageHeader title="원서접수 오픈 준비" description="정기 원서접수가 열리는 때와, 열리기 전에 챙길 것을 모았어요." />
      <OpeningBoard openings={openings} />
      <section className="space-y-4" aria-labelledby="prepare-heading">
        <SectionHeader id="prepare-heading" title="접수 전에 챙길 것" description="큐넷 원서접수에 늘 필요한 것만 적었어요." />
        <ol className="space-y-3">
          {REGISTRATION_PREPARE_ITEMS.map((item, index) => (
            <li key={item.title} className="flex gap-4 rounded-card bg-white p-5">
              <span className="num flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-bold text-brand-strong">{index + 1}</span>
              <div className="space-y-1">
                <p className="font-semibold">{item.title}</p>
                <p className="text-sm text-sub">{item.detail}</p>
                {item.href && (
                  <Link href={item.href} className="inline-block text-sm font-semibold text-brand-strong hover:underline">
                    {item.linkLabel} →
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ol>
        <p className="rounded-card bg-white p-5 text-sm text-sub">
          접수를 취소하면 취소한 때에 따라 돌려받는 수수료가 달라요.{" "}
          <a href={SITE.qnetRefundUrl} target="_blank" rel="noopener" className="font-semibold text-brand-strong hover:underline">
            큐넷 환불 기준 보기 ↗
          </a>
        </p>
      </section>
    </div>
  );
}
