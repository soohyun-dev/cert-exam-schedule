import { MyCertificates } from "@/components/certificates/MyCertificates";
import { PageHeader } from "@/components/ui/headers";
import { pageMetadata } from "@/lib/seo/metadata";

// 브라우저에 저장한 기록으로 그리는 개인 페이지라 검색 결과에 내보내지 않는다
export const metadata = {
  ...pageMetadata({
    title: "내 자격증 기록",
    description: "딴 자격증을 기록하고, 그 자격으로 열리는 다음 등급 응시자격을 확인하세요. 기록은 이 브라우저에만 저장돼요.",
    path: "/my/certificates",
  }),
  robots: { index: false, follow: true },
};

export default function MyCertificatesPage() {
  return (
    <div className="animate-rise mx-auto max-w-2xl space-y-6">
      <PageHeader title="내 자격증 기록" description="딴 자격증을 모아 두고, 다음에 도전할 등급을 확인하세요. 로그인 없이 이 브라우저에만 저장돼요." />
      <MyCertificates />
    </div>
  );
}
