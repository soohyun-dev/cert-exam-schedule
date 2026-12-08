import Link from "next/link";
import { POPULAR_QUALIFICATIONS } from "@/lib/data/popular";
import { toSlug } from "@/lib/data/qualifications";

// 임시 메인: 3단계에서 접수 중·이번 달 시험·검색으로 교체
export default function Home() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">국가기술자격 시험일정</h1>
      <ul className="flex flex-wrap gap-2">
        {POPULAR_QUALIFICATIONS.map((name) => (
          <li key={name}>
            <Link
              href={`/exam/${toSlug(name)}`}
              className="inline-block rounded-full border border-zinc-200 px-3 py-1 text-sm hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
