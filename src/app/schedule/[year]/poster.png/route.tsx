import { getDataStatus, getSeasonYears, getYearSeason } from "@/lib/data/repository";
import { posterSections } from "@/lib/poster/poster";
import { renderPosterImage } from "@/lib/poster/posterImage";
import { toSeoulDate } from "@/lib/schedule/date";

// 정적 내보내기(output: "export")에서 빌드 때 이미지 파일로 만든다
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return getSeasonYears().map((year) => ({ year: String(year) }));
}

export async function GET(_request: Request, { params }: RouteContext<"/schedule/[year]/poster.png">) {
  const year = Number((await params).year);
  const season = getYearSeason(year);
  if (!season) return new Response("Not Found", { status: 404 });
  return renderPosterImage({
    year,
    sections: posterSections(season, getYearSeason(year - 1)),
    asOf: toSeoulDate(new Date(getDataStatus().checkedAt)),
  });
}
