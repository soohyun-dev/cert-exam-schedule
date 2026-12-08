import Link from "next/link";
import { toSlug } from "@/lib/data/qualifications";

export function PopularQualifications({ names }: { names: string[] }) {
  return (
    <section className="space-y-3" aria-labelledby="popular">
      <h2 id="popular" className="text-lg font-bold">
        인기 종목
      </h2>
      <ul className="flex flex-wrap gap-2">
        {names.map((name) => (
          <li key={name}>
            <Link
              href={`/exam/${toSlug(name)}`}
              className="inline-block rounded-full border border-zinc-200 px-3 py-1.5 text-sm hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
