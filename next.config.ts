import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 데이터는 data/snapshot.json(GitHub Actions가 매일 확인·갱신)에서 읽어 전부 정적으로 생성한다.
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
