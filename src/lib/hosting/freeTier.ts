/**
 * Cloudflare 무료 플랜 방어선. "과금 절대 없음" 원칙을 설정 파일 수준에서 지킨다.
 *
 * - 정적 파일 요청은 무료·무제한이고, Worker 코드(main)가 없으면 유료 요금이 붙는 실행 자체가 없다.
 * - KV·R2·D1 등 저장소/부가 기능은 무료 구간이 있어도 쓰지 않는다 (R2 등은 결제 수단 등록을 요구할 수 있음).
 * - 파일 수·크기 한도를 넘으면 배포가 실패할 뿐 요금은 나가지 않지만, 배포 전에 미리 막는다.
 */

/** wrangler 설정에 있으면 안 되는 키: Worker 코드 실행과 유료 가능성이 있는 바인딩·옵션 */
export const FORBIDDEN_WRANGLER_KEYS = [
  "main",
  "kv_namespaces",
  "r2_buckets",
  "d1_databases",
  "durable_objects",
  "queues",
  "ai",
  "vectorize",
  "hyperdrive",
  "services",
  "browser",
  "workflows",
  "analytics_engine_datasets",
  "send_email",
  "images",
  "containers",
  "dispatch_namespaces",
  "mtls_certificates",
  "tail_consumers",
  "limits",
  "usage_model",
  "triggers",
] as const;

/** Workers 무료 플랜 정적 파일 한도 */
export const MAX_ASSET_FILES = 20_000;
export const MAX_ASSET_FILE_BYTES = 25 * 1024 * 1024;

/** JSONC(주석 허용 JSON) → 객체. 문자열 안의 // 는 건드리지 않는다 */
export function parseJsonc(text: string): Record<string, unknown> {
  const withoutComments = text.replace(/"(?:\\.|[^"\\])*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (match) => (match.startsWith('"') ? match : ""));
  return JSON.parse(withoutComments.replace(/,(\s*[}\]])/g, "$1"));
}

/** 무료 방어선을 어기는 항목 목록 (비어 있으면 통과) */
export function freeTierViolations(config: Record<string, unknown>): string[] {
  const violations = FORBIDDEN_WRANGLER_KEYS.filter((key) => key in config).map((key) => `금지된 설정: ${key}`);
  const assets = config.assets as Record<string, unknown> | undefined;
  if (!assets?.directory) violations.push("assets.directory가 없음 (정적 파일만 올려야 함)");
  if (assets?.binding) violations.push("assets.binding 금지 (Worker 코드용)");
  if (assets?.run_worker_first) violations.push("assets.run_worker_first 금지 (요청마다 Worker 실행)");
  return violations;
}

export interface AssetFile {
  path: string;
  bytes: number;
}

/** 정적 파일 한도 검사 (비어 있으면 통과) */
export function assetLimitViolations(files: AssetFile[]): string[] {
  const violations: string[] = [];
  if (files.length > MAX_ASSET_FILES) violations.push(`파일 ${files.length}개 > 한도 ${MAX_ASSET_FILES}개`);
  for (const file of files.filter((f) => f.bytes > MAX_ASSET_FILE_BYTES)) violations.push(`파일이 너무 큼: ${file.path} (${file.bytes}바이트)`);
  return violations;
}
