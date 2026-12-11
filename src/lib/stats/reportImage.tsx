import { ImageResponse } from "next/og";
import { LOGO_DATA_URI } from "../brand/logo";
import { imageFonts } from "../seo/ogImage";
import { SITE } from "../site";
import { changeRate } from "./format";
import type { ReportEntry, StatsReport } from "./report";

/* 통계 리포트 공유 이미지 (빌드 때 한 번 생성, 포스터와 같은 4:5) */
export const REPORT_IMAGE_SIZE = { width: 1080, height: 1350 };

const IMAGE_TOP_COUNT = 3;
const INK = "#16201b";
const SUB = "#5b6660";
const BRAND = "#0d8a5f";
const NUMBER_FORMAT = new Intl.NumberFormat("ko-KR");
const percent = (rate: number) => `${(rate * 100).toFixed(1)}%`;
const signedPercent = (rate: number) => `${rate >= 0 ? "+" : "−"}${percent(Math.abs(rate))}`;

function Card({ title, entries, valueOf }: { title: string; entries: ReportEntry[]; valueOf(entry: ReportEntry): string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: 28, borderRadius: 28, background: "#ffffff", gap: 14 }}>
      <div style={{ display: "flex", fontSize: 24, color: SUB }}>{title}</div>
      {entries.slice(0, IMAGE_TOP_COUNT).map((entry, index) => (
        <div key={entry.slug} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 28 }}>
          <div style={{ display: "flex", gap: 12 }}>
            <span style={{ color: BRAND }}>{index + 1}</span>
            {entry.name}
          </div>
          <div style={{ display: "flex", color: SUB }}>{valueOf(entry)}</div>
        </div>
      ))}
    </div>
  );
}

export async function renderReportImage(report: StatsReport): Promise<ImageResponse> {
  const { year, totals } = report;
  const examinees = totals.writtenExaminees + totals.practicalExaminees;
  const previousExaminees = totals.previous && totals.previous.writtenExaminees + totals.previous.practicalExaminees;
  const examineeChange = changeRate(examinees, previousExaminees);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: 64, background: "#f4f6f5", color: INK, fontFamily: "Pretendard", gap: 24 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", fontSize: 28, color: BRAND }}>국가기술자격 · 한국산업인력공단 통계</div>
          <div style={{ display: "flex", fontSize: 72, lineHeight: 1.1 }}>{year} 자격증 리포트</div>
        </div>
        <div style={{ display: "flex", gap: 20 }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: 28, borderRadius: 28, background: "#ffffff" }}>
            <div style={{ display: "flex", fontSize: 24, color: SUB }}>필기·실기 응시</div>
            <div style={{ display: "flex", fontSize: 56 }}>{NUMBER_FORMAT.format(examinees)}명</div>
            {examineeChange !== null && <div style={{ display: "flex", fontSize: 24, color: SUB }}>전년 대비 {signedPercent(examineeChange)}</div>}
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: 28, borderRadius: 28, background: "#ffffff" }}>
            <div style={{ display: "flex", fontSize: 24, color: SUB }}>최종 합격(자격 취득)</div>
            <div style={{ display: "flex", fontSize: 56 }}>{NUMBER_FORMAT.format(totals.finalPassed)}명</div>
          </div>
        </div>
        <Card title="응시자가 가장 많이 늘어난 종목" entries={report.growing} valueOf={(entry) => signedPercent(entry.rate)} />
        <Card title="응시자가 가장 많이 줄어든 종목" entries={report.shrinking} valueOf={(entry) => signedPercent(entry.rate)} />
        <Card title="결시율이 높은 종목" entries={report.noShow} valueOf={(entry) => percent(entry.rate)} />
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: "auto" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- satori는 img만 그린다 */}
          <img src={LOGO_DATA_URI} alt="" width={56} height={56} />
          <div style={{ display: "flex", fontSize: 30 }}>{SITE.url.replace(/^https?:\/\//, "")}</div>
          <div style={{ display: "flex", marginLeft: "auto", fontSize: 18, color: SUB }}>1,000명 이상 종목 기준 · 결시율 = 미응시 ÷ 접수</div>
        </div>
      </div>
    ),
    { ...REPORT_IMAGE_SIZE, fonts: await imageFonts() },
  );
}
