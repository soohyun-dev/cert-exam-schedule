/** 일정 색인을 받는 동안: 실제 첫 단계(진행 막대·질문·선택지 4개)와 같은 자리 */
export function FinderSkeleton() {
  return (
    <div className="mx-auto max-w-xl space-y-6" aria-busy="true" aria-label="일정을 불러오는 중">
      <div className="flex items-center gap-3">
        <span className="h-9 w-9" />
        <span className="skeleton h-1.5 flex-1 rounded-full" />
      </div>
      <div className="space-y-6">
        <span className="skeleton block h-8 w-3/4 rounded-lg" />
        <span className="skeleton block h-14 rounded-2xl" />
        <div className="space-y-2">
          {[0, 1, 2, 3].map((index) => (
            <span key={index} className="skeleton block h-[68px] rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
