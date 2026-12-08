import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents는 끈다: 기존 ISR(revalidate)은 재생성이 실패하면
  // 마지막으로 성공한 페이지를 계속 제공한다고 문서화되어 있어 요구사항과 맞는다.
  experimental: {
    // 시험일정 API 분당 30회 제한: 빌드를 워커 1개·동시 2페이지로 돌려
    // api.ts의 요청 간격 제한이 프로세스 전체에 적용되게 한다.
    staticGenerationMinPagesPerWorker: 1000,
    staticGenerationMaxConcurrency: 2,
    staticGenerationRetryCount: 1,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
