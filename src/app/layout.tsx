import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { pageMetadata } from "@/lib/seo/metadata";
import { SITE } from "@/lib/site";
// Pretendard(OFL): 쓰는 글자 범위의 조각 파일만 받는 동적 서브셋
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

const HOME_TITLE = `${SITE.name} | 기능사·산업기사·기사 원서접수·시험일·합격발표`;

export const metadata: Metadata = {
  ...pageMetadata({ title: HOME_TITLE, description: SITE.description, path: "/" }),
  metadataBase: new URL(SITE.url),
  title: { default: HOME_TITLE, template: `%s | ${SITE.name}` },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <header className="sticky top-0 z-20 border-b border-emerald-100 bg-white/90 backdrop-blur">
          <nav className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
            <Link href="/" aria-label={`${SITE.name} 홈`}>
              <Logo />
            </Link>
            <ul className="flex gap-4 text-sm text-zinc-600">
              <li>
                <Link href="/ranking" className="hover:text-zinc-900">
                  응시자 순위
                </Link>
              </li>
              <li>
                <Link href="/calendar" className="hover:text-zinc-900">
                  연간 달력
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-zinc-900">
                  소개
                </Link>
              </li>
            </ul>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
        <footer className="border-t border-emerald-100 bg-white px-4 py-6 text-center text-xs text-zinc-500">
          <p>
            데이터 출처: 공공데이터포털 · 한국산업인력공단. 큐넷 공고 기준이며 참고용입니다.
          </p>
        </footer>
      </body>
    </html>
  );
}
