import Link from "next/link";

export default function NotFound() {
  return (
    <div className="space-y-3 py-16 text-center">
      <h1 className="text-xl font-bold">페이지를 찾을 수 없습니다</h1>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">종목명이 바뀌었거나 없는 주소일 수 있습니다.</p>
      <Link href="/" className="inline-block text-sm font-semibold underline">
        홈으로
      </Link>
    </div>
  );
}
