import Link from "next/link";
import type { Qualification } from "@/lib/data/types";

export function ExamHeader({ qualification, year }: { qualification: Qualification; year: number }) {
  const { name, grade, field, subField } = qualification;
  const fieldText = subField && subField !== field ? `${field} · ${subField}` : field;

  return (
    <header className="space-y-2">
      <nav aria-label="breadcrumb" className="text-xs text-zinc-500 dark:text-zinc-400">
        <Link href="/" className="hover:underline">
          홈
        </Link>
        <span className="mx-1.5">›</span>
        <span>{grade}</span>
      </nav>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        {name} 시험일정 {year}
      </h1>
      <p className="flex flex-wrap items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
        <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-medium dark:bg-zinc-800">{grade}</span>
        <span>{fieldText}</span>
      </p>
    </header>
  );
}
