// 실제 API 확인용: npm run test:live (.env.local의 DATA_GO_KR_API_KEY 필요)
import { defineConfig } from "vitest/config";
export default defineConfig({ test: { include: ["scripts/**/*.test.ts"], environment: "node" } });
