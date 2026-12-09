import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 전 페이지가 빌드 때 만들어지므로 정적 파일(out/)로 내보내 Cloudflare 정적 호스팅에 올린다 (서버 코드 없음)
  output: "export",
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
