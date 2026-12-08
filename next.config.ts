import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents는 끈다: 기존 ISR(revalidate)은 재생성이 실패하면
  // 마지막으로 성공한 페이지를 계속 제공한다고 문서화되어 있어 요구사항과 맞는다.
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
