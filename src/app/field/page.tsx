import Link from "@/components/common/Link";
import { PageHeader } from "@/components/ui/headers";
import { getFields } from "@/lib/field/entries";
import { fieldPagePath } from "@/lib/field/fields";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "분야별 자격증 종류 | 전기·건설·기계·안전관리 국가기술자격",
  description: "국가기술자격을 전기·전자, 건설, 기계, 안전관리 등 분야별로 모았습니다. 분야를 고르면 기능사부터 기술사까지 종목과 시험일정을 볼 수 있어요.",
  path: "/field",
});

export default function FieldIndexPage() {
  const fields = getFields();
  return (
    <div className="animate-rise space-y-8">
      <PageHeader title="분야별 자격증" description="국가기술자격을 직무분야별로 모았어요. 분야를 고르면 기능사부터 기술사까지 볼 수 있어요." />
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {fields.map((field) => (
          <li key={field.slug}>
            <Link href={fieldPagePath(field.slug)} className="press flex items-center justify-between rounded-card bg-white px-5 py-4 hover:bg-line">
              <span className="font-semibold">{field.label}</span>
              <span className="text-sm text-sub">{field.count}개 ›</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
