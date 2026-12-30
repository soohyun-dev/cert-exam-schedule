import type { Metadata, Viewport } from "next";
import { ServiceWorkerRegistration } from "@/components/pwa/ServiceWorkerRegistration";
import { AppShell } from "@/components/shell/AppShell";
import { pageMetadata } from "@/lib/seo/metadata";
import { siteVerification } from "@/lib/seo/verification";
import { SITE } from "@/lib/site";
import { fontStylesheetHref } from "@/lib/brand/fontAssets";
import { applyTextSizeScript } from "@/lib/ui/textSize";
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
    gradecal: process.env.NEXT_PUBLIC_GRADECAL_SITE_VERIFICATION,
  }),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // 큰 글씨 설정은 첫 화면 전에 인라인 스크립트가 html에 data 속성으로 붙인다 (서버 HTML과 달라도 경고하지 않게)
    <html lang="ko" className="antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: applyTextSizeScript }} />
        <FontStylesheet />
        {/* 검색엔진이 찾는 기본 아이콘(app/favicon.ico/route.ts). 파일 기반 /icon 링크는 그대로 두고 하나 더 단다 */}
        <link rel="icon" href="/favicon.ico" sizes="any" />
      </head>
      <body>
        <AppShell>{children}</AppShell>
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}

const FONT_LINK_ID = "font-stylesheet";

/**
 * 글꼴 CSS를 화면을 막지 않게 불러온다: media="print"로 받아 두고, 다 받으면 화면에 적용한다.
 * 받기 전에는 시스템 글꼴로 먼저 보인다(글꼴 선언도 font-display: swap). 스크립트가 꺼져 있으면 noscript가 바로 적용.
 */
function FontStylesheet() {
  const href = fontStylesheetHref();
  const applyWhenLoaded = `(function(l){if(!l)return;var a=function(){l.media="all"};if(l.sheet)a();else l.addEventListener("load",a)})(document.getElementById("${FONT_LINK_ID}"))`;
  return (
    <>
      <link id={FONT_LINK_ID} rel="stylesheet" href={href} media="print" />
      <script dangerouslySetInnerHTML={{ __html: applyWhenLoaded }} />
      <noscript>
        <link rel="stylesheet" href={href} />
      </noscript>
    </>
  );
}
