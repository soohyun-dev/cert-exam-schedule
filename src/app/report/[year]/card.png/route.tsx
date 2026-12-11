import { getStatsReport } from "@/lib/data/repository";
import { renderReportImage } from "@/lib/stats/reportImage";

// 정적 내보내기(output: "export")에서 빌드 때 이미지 파일로 만든다
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  const report = getStatsReport();
  return report ? [{ year: String(report.year) }] : [];
}

export async function GET() {
  const report = getStatsReport();
  if (!report) return new Response("Not Found", { status: 404 });
  return renderReportImage(report);
}
