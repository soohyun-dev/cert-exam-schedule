import { ImageResponse } from "next/og";
import { LOGO_DATA_URI } from "../brand/logo";
import { imageFonts } from "../seo/ogImage";
import { SITE } from "../site";
import { POSTER_BAR_LABEL, type PosterBarKind, type PosterSection } from "./poster";

/*
 * 한 장 포스터 이미지 (빌드 때 한 번 생성). 휴대폰 세로 화면과 인쇄에 모두 맞는 4:5 비율.
 * 색은 사이트 토큰과 같은 값(민트=필기, 파랑=실기, 연한 색=접수, 진한 색=시험). 예상은 회색.
 */
export const POSTER_SIZE = { width: 1080, height: 1350 };

const PADDING = 64;
const LABEL_WIDTH = 132;
const CHART_WIDTH = POSTER_SIZE.width - PADDING * 2 - LABEL_WIDTH;
const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);
/** 하루짜리 시험도 보이게 하는 막대 최소 폭(px) */
const MIN_BAR_WIDTH = 6;

const INK = "#16201b";
const SUB = "#5b6660";
const LINE = "#e3e8e5";

const BAR_COLOR: Record<PosterBarKind, string> = {
  firstRegistration: "#9fe3c6",
  firstExam: "#0d8a5f",
  secondRegistration: "#b9d3fb",
  secondExam: "#1d63c9",
};
/** 예상 일정은 같은 색을 흐리게: 색 안내(필기·실기, 접수·시험)가 예상 막대에도 그대로 통하게 */
const ESTIMATED_OPACITY = 0.38;

const LEGEND = Object.entries(POSTER_BAR_LABEL).map(([kind, label]) => ({ kind: kind as PosterBarKind, label }));

interface PosterImageProps {
  year: number;
  sections: PosterSection[];
  /** 데이터 기준일 (예: "2026-12-11") */
  asOf: string;
}

export async function renderPosterImage({ year, sections, asOf }: PosterImageProps): Promise<ImageResponse> {
  const rowCount = sections.reduce((sum, section) => sum + section.rows.length, 0);
  // 행이 많아도 한 장에 들어가게 행 높이를 맞춘다
  const rowHeight = Math.min(58, Math.floor(760 / Math.max(rowCount + sections.length, 1)));
  const hasEstimate = sections.some((section) => section.isEstimated);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: PADDING, background: "#f4f6f5", color: INK, fontFamily: "Pretendard" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", fontSize: 28, color: "#0d8a5f" }}>국가기술자격 · 정기시험</div>
          <div style={{ display: "flex", fontSize: 72, lineHeight: 1.1 }}>{year} 자격증 시험일정</div>
          <div style={{ display: "flex", fontSize: 26, color: SUB }}>원서접수부터 실기까지 한 장으로 · 큐넷 공고 기준</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: 40, padding: "28px 28px 20px", borderRadius: 28, background: "#ffffff", flexGrow: 1 }}>
          {/* 월 머리글 */}
          <div style={{ display: "flex", marginLeft: LABEL_WIDTH - 28, fontSize: 20, color: SUB }}>
            {MONTHS.map((month) => (
              <div key={month} style={{ display: "flex", width: CHART_WIDTH / 12, justifyContent: "center" }}>
                {month}월
              </div>
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: 8, position: "relative" }}>
            {sections.map((section) => (
              <div key={section.label} style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, height: rowHeight, fontSize: 24 }}>
                  {section.label}
                  {section.isEstimated && <div style={{ display: "flex", padding: "2px 12px", borderRadius: 999, background: "#fff4e3", color: "#b25e09", fontSize: 18 }}>예상</div>}
                </div>
                {section.rows.map((row) => (
                  <div key={row.key} style={{ display: "flex", alignItems: "center", height: rowHeight }}>
                    <div style={{ display: "flex", width: LABEL_WIDTH - 28, fontSize: 20, color: SUB }}>{row.roundName}</div>
                    <div style={{ display: "flex", position: "relative", width: CHART_WIDTH, height: rowHeight * 0.42, borderRadius: 999, background: "#f4f6f5" }}>
                      {row.bars.map((bar) => (
                        <div
                          key={bar.kind}
                          style={{
                            position: "absolute",
                            top: 0,
                            bottom: 0,
                            left: bar.from * CHART_WIDTH,
                            width: Math.max(MIN_BAR_WIDTH, (bar.to - bar.from) * CHART_WIDTH),
                            borderRadius: 999,
                            background: BAR_COLOR[bar.kind],
                            opacity: section.isEstimated ? ESTIMATED_OPACITY : 1,
                          }}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 24, marginTop: "auto", paddingTop: 16, borderTop: `2px solid ${LINE}`, fontSize: 20, color: SUB }}>
            {LEGEND.map((item) => (
              <div key={item.kind} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ display: "flex", width: 28, height: 12, borderRadius: 999, background: BAR_COLOR[item.kind] }} />
                {item.label}
              </div>
            ))}
            {hasEstimate && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: "auto" }}>
                <div style={{ display: "flex", width: 28, height: 12, borderRadius: 999, background: BAR_COLOR.firstExam, opacity: ESTIMATED_OPACITY }} />
                흐린 막대 = 예상
              </div>
            )}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: 28 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- satori는 img만 그린다 */}
            <img src={LOGO_DATA_URI} alt="" width={64} height={64} />
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 34 }}>{SITE.url.replace(/^https?:\/\//, "")}</div>
              <div style={{ display: "flex", fontSize: 20, color: SUB }}>종목별 정확한 날짜와 알림은 시험모아에서</div>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", fontSize: 18, color: SUB }}>
            <div style={{ display: "flex" }}>한국산업인력공단 공고 기준 · {asOf} 확인</div>
            {hasEstimate && <div style={{ display: "flex" }}>예상: 공고 전, 직전 해 일정 기준 참고</div>}
          </div>
        </div>
      </div>
    ),
    { ...POSTER_SIZE, fonts: await imageFonts() },
  );
}
