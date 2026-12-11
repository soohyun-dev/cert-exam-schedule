import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // 링크 미리 받기(prefetch)를 끈 공용 Link만 쓴다 (페이지마다 수백 KB 낭비 방지)
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/components/common/Link.tsx"],
    rules: {
      "no-restricted-imports": ["error", { paths: [{ name: "next/link", message: "@/components/common/Link를 쓰세요 (prefetch 기본 끔)." }] }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // wrangler dev 임시 번들
    ".wrangler/**",
  ]),
]);

export default eslintConfig;
