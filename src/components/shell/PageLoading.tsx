/**
 * 다른 페이지로 넘어가는 동안 본문 자리에 보이는 로딩 화면.
 * 정적 내보내기는 loading.tsx를 지원하지 않아(Next 문서), NavigationProgress가 이동 중에만 main 안에 그리고
 * html에 data-nav-pending을 달아 globals.css가 원래 본문을 숨긴다. 페이지 HTML에 넣지 않아 무게가 늘지 않는다.
 */
/** 카드 자리표시 수: 모바일 첫 화면을 채울 만큼 */
const CARD_COUNT = [0, 1, 2];

export function PageLoading() {
  return (
    <div className="page-loading space-y-6" role="status" aria-label="페이지 불러오는 중">
      <div className="space-y-3">
        <div className="skeleton h-4 w-28 rounded-full" />
        <div className="skeleton h-8 w-3/4 max-w-md rounded-xl" />
        <div className="skeleton h-4 w-full max-w-lg rounded-full" />
      </div>
      {CARD_COUNT.map((index) => (
        <div key={index} className="space-y-3 rounded-card bg-white p-5">
          <div className="skeleton h-5 w-2/5 rounded-full" />
          <div className="skeleton h-4 w-full rounded-full" />
          <div className="skeleton h-4 w-4/5 rounded-full" />
        </div>
      ))}
    </div>
  );
}
