import { defineConfig, devices } from "@playwright/test";

const PORT = 3123;

/**
 * 주요 화면 E2E. 프로덕션 빌드(`npm run build`)가 있어야 한다.
 * 실제 API 데이터로 만든 페이지에 브라우저 시계를 고정해 상태 배지·D-day를 확인한다.
 */
export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  use: { baseURL: `http://localhost:${PORT}`, timezoneId: "Asia/Seoul", locale: "ko-KR" },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
  },
});
