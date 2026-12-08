export class ApiError extends Error {
  constructor(
    message: string,
    public readonly code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface GatewayErrorBody {
  OpenAPI_ServiceResponse?: {
    cmmMsgHeader?: { errMsg?: string; returnAuthMsg?: string; returnReasonCode?: string };
  };
}

/**
 * 공공데이터포털 게이트웨이 오류(키 미등록, 서비스 없음 등)는
 * 서비스별 응답과 다른 공통 형식으로 온다. JSON·XML 파싱 결과 모두에 쓴다.
 */
export function throwIfGatewayError(doc: unknown): void {
  const header = (doc as GatewayErrorBody | null)?.OpenAPI_ServiceResponse?.cmmMsgHeader;
  if (!header) return;
  const message = [header.errMsg ?? "OpenAPI error", header.returnAuthMsg].filter(Boolean).join(": ");
  throw new ApiError(message, header.returnReasonCode);
}

/** 서비스 응답 header의 resultCode가 "00"이 아니면 실패 */
export function throwIfNotOk(header: { resultCode?: string; resultMsg?: string } | undefined): void {
  if (header?.resultCode === "00") return;
  throw new ApiError(header?.resultMsg ?? "알 수 없는 응답", header?.resultCode);
}
