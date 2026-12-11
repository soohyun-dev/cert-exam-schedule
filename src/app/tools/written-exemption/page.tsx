import { ExemptionFinder } from "@/components/exemption/ExemptionFinder";
import { PageHeader } from "@/components/ui/headers";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "필기 면제 기간 계산 | 필기 합격 후 실기 응시 가능 회차",
  description: "국가기술자격 필기 합격자는 발표일로부터 2년간 필기가 면제됩니다. 종목을 고르면 면제가 끝나는 날과 그 안에 접수할 수 있는 실기 회차를 알려 드려요.",
  path: "/tools/written-exemption",
});

export default function WrittenExemptionPage() {
  return (
    <div className="animate-rise mx-auto max-w-2xl space-y-6">
      <PageHeader title="필기 면제 기간 계산" description="필기에 합격한 종목을 고르면, 면제가 끝나는 날과 그 안에 볼 수 있는 실기 회차를 알려 드려요." />
      <div className="rounded-card bg-white p-5">
        <ExemptionFinder />
      </div>
      <p className="text-sm leading-relaxed text-sub">
        큐넷 공고 기준으로 국가기술자격(기술사·기능장·기사·산업기사·기능사) 필기 합격자는 합격자 발표일로부터 2년간 필기가 면제되고, 실기 원서접수 시점에 면제가 끝났으면 접수할 수 없어요. 국가전문자격은 종목마다 규칙이 달라 계산하지 않아요.
      </p>
    </div>
  );
}
