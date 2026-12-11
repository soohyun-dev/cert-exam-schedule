import Link from "@/components/common/Link";
import { categoryOf } from "@/lib/data/types";
import type { PassAnnouncement } from "@/lib/schedule/home";
import { SITE } from "@/lib/site";
import { roundNameOf } from "@/lib/schedule/roundName";

/** 한 번에 보여 줄 발표 수. 넘으면 "외 N건" */
const MAX_ITEMS = 3;

/** 국가기술자격 필기 발표가 있는 날만 "필기 붙었어요" 갈래를 보인다 (면제 규칙이 국가기술자격만) */
const hasTechnicalWrittenPass = (announcements: PassAnnouncement[]) =>
  announcements.some(({ group, label }) => label.startsWith("필기") && group.grades.some((grade) => categoryOf(grade) === "T"));

const BRANCH_LINK = "press flex-1 rounded-full bg-white px-4 py-2.5 text-center text-sm font-bold text-brand-strong hover:bg-white/70";

/**
 * 합격발표 당일 홈 맨 위 배너. 결과를 확인(큐넷)한 다음 할 일로 두 갈래를 잇는다:
 * 붙었으면 필기 면제 기간(그 안의 실기 회차), 아니면 다음 회차 찾기·알림. 발표일은 방문이 가장 몰리는 날이라 확인할 곳(큐넷)으로 바로 보낸다.
 * 빌드 날짜로 서버에서 먼저 그려(매일 배포) 화면이 밀리지 않게 하고, 브라우저 날짜가 다르면 다시 계산한다.
 */
export function PassBanner({ announcements }: { announcements: PassAnnouncement[] }) {
  if (announcements.length === 0) return null;
  const shown = announcements.slice(0, MAX_ITEMS);
  const rest = announcements.length - shown.length;

  return (
    <section aria-label="오늘 합격발표" className="space-y-3 rounded-card bg-brand-soft p-4 sm:px-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-brand-strong">오늘 합격발표 {announcements.length}건</p>
          {/* 모바일에서도 한 건이 한 줄: 오늘 발표라 연도는 빼고, 넘치면 말줄임 */}
          <ul className="mt-1.5 space-y-1 text-[15px] font-semibold">
            {shown.map(({ group, label }) => (
              <li key={`${group.key}-${label}`} className="truncate">
                {group.label} {roundNameOf(group.round.round)} <span className="text-sub">{label}</span>
              </li>
            ))}
          </ul>
          {rest > 0 && <p className="mt-1 text-sm text-sub">외 {rest}건</p>}
        </div>
        <a
          href={SITE.qnetUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="press shrink-0 rounded-full bg-brand px-4 py-2.5 text-center text-sm font-bold text-white hover:bg-brand-strong"
        >
          큐넷에서 확인 ↗
        </a>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        {hasTechnicalWrittenPass(announcements) && (
          <Link href="/tools/written-exemption" className={BRANCH_LINK}>
            필기 붙었어요 → 면제 기간 보기
          </Link>
        )}
        <Link href="/finder" className={BRANCH_LINK}>
          다음 회차 알림 받기 →
        </Link>
      </div>
    </section>
  );
}
