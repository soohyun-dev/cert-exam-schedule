import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { LOGO_DATA_URI } from "../brand/logo";
import { SITE } from "../site";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

const HORIZONTAL_PADDING = 80;
const TITLE_MAX_FONT_SIZE = 96;
// 이보다 작으면 썸네일에서 읽기 어렵다. 더 긴 이름은 줄바꿈한다.
const TITLE_MIN_FONT_SIZE = 60;

/** 한글은 대략 글자 폭 = 글자 크기. 한 줄에 들어가게 크기를 줄인다 */
function titleFontSize(title: string): number {
  const availableWidth = OG_SIZE.width - HORIZONTAL_PADDING * 2;
  const fitting = Math.floor(availableWidth / title.length);
  return Math.max(TITLE_MIN_FONT_SIZE, Math.min(TITLE_MAX_FONT_SIZE, fitting));
}

// satori는 woff2를 못 읽어서 woff를 쓴다. 한글 전체 글리프가 든 파일이라 종목명의 드문 글자도 그려진다.
const FONT_PATH = join(process.cwd(), "node_modules/pretendard/dist/web/static/woff/Pretendard-Bold.woff");
const fontData = readFile(FONT_PATH);

/** 빌드 때 그리는 이미지(OG·포스터)가 함께 쓰는 글꼴 */
export async function imageFonts() {
  return [{ name: "Pretendard", data: await fontData, style: "normal" as const, weight: 700 as const }];
}

interface OgCardProps {
  /** 작은 윗줄 (예: 등급) */
  eyebrow: string;
  title: string;
  subtitle: string;
  /** 오른쪽 위 강조 표시 (예: "D-3"). 미리보기 썸네일에서도 읽히게 크게 */
  badge?: string;
}

/** 공유 미리보기 카드 */
export async function renderOgCard({ eyebrow, title, subtitle, badge }: OgCardProps): Promise<ImageResponse> {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: `72px ${HORIZONTAL_PADDING}px`,
          background: "linear-gradient(135deg, #d1fae5 0%, #f0fdfa 45%, #e0f2fe 100%)",
          color: "#18181b",
          fontFamily: "Pretendard",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", fontSize: 36, color: "#047857" }}>{eyebrow}</div>
            {badge && (
              <div style={{ display: "flex", padding: "12px 32px", borderRadius: 999, background: "#047857", color: "#ffffff", fontSize: 52 }}>
                {badge}
              </div>
            )}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", fontSize: titleFontSize(title), lineHeight: 1.15 }}>{title}</div>
          <div style={{ display: "flex", fontSize: 40, color: "#52525b" }}>{subtitle}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 30, color: "#52525b" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 16, color: "#18181b" }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- satori는 img만 그린다 */}
            <img src={LOGO_DATA_URI} alt="" width={56} height={56} />
            {SITE.name}
          </span>
          <span>큐넷 공고 기준 · 참고용</span>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await imageFonts() },
  );
}
