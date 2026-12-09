import type { Metadata, Viewport } from "next";
import { AppShell } from "@/components/shell/AppShell";
import { pageMetadata } from "@/lib/seo/metadata";
import { siteVerification } from "@/lib/seo/verification";
import { SITE } from "@/lib/site";
// Pretendard(OFL): 쓰는 글자 범위의 조각 파일만 받는 동적 서브셋
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

// 브랜드 이름에 없는 핵심 검색어("자격증 시험일정")를 메인 제목에 둔다
const HOME_TITLE = `${SITE.name} | 자격증 시험일정 한눈에 · 원서접수·시험일·합격발표`;

export const metadata: Metadata = {
  ...pageMetadata({ title: HOME_TITLE, description: SITE.description, path: "/" }),
  metadataBase: new URL(SITE.url),
  title: { default: HOME_TITLE, template: `%s | ${SITE.name}` },
  // iOS는 manifest 대신 이 값으로 홈 화면 앱 이름·모양을 정한다
  appleWebApp: { capable: true, title: SITE.name, statusBarStyle: "default" },
  verification: siteVerification({
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
    naver: process.env.NEXT_PUBLIC_NAVER_SITE_VERIFICATION,
  }),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="antialiased">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
