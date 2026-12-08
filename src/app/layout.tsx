import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo/metadata";
import { SITE } from "@/lib/site";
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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <header className="border-b border-zinc-200 dark:border-zinc-800">
          <nav className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
            <Link href="/" className="text-base font-bold tracking-tight">
              {SITE.name}
            </Link>
            <ul className="flex gap-4 text-sm text-zinc-600 dark:text-zinc-400">
              <li>
                <Link href="/calendar" className="hover:text-zinc-900 dark:hover:text-zinc-100">
                  연간 달력
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-zinc-900 dark:hover:text-zinc-100">
                  소개
                </Link>
              </li>
            </ul>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
        <footer className="border-t border-zinc-200 px-4 py-6 text-center text-xs text-zinc-500 dark:text-zinc-400 dark:border-zinc-800">
          <p>
            데이터 출처: 공공데이터포털 · 한국산업인력공단. 큐넷 공고 기준이며 참고용입니다.
          </p>
        </footer>
      </body>
    </html>
  );
}
