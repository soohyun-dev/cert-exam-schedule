import { formatShortDate } from "@/lib/schedule/date";
import { toSeoulDate } from "@/lib/schedule/date";

/** 시험장 목록의 한계: 종목·회차마다 고를 수 있는 곳이 다르고, 운영 여부 항목이 없다 */
export function SiteNotice({ fetchedAt }: { fetchedAt: string }) {
  return (
    <p className="rounded-card bg-warn-soft p-4 text-sm leading-relaxed text-warn">
      <strong>종목·회차마다 고를 수 있는 시험장이 달라요.</strong> 실제로 고를 수 있는 곳은 큐넷 원서접수 화면에서 확인하세요. 공단 상설시험장과 디지털시험센터만 모았고,
      한국산업인력공단 시험장소 정보({formatShortDate(toSeoulDate(new Date(fetchedAt)))} 확인) 기준이에요.
    </p>
  );
}
