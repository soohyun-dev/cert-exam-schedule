"use client";

import Link from "@/components/common/Link";
import { useState } from "react";
import { useStaticJson } from "@/lib/http/useStaticJson";
import type { RoundGroupMembers } from "@/lib/schedule/roundGroups";

const MEMBERS_PATH = "/api/round-group-members";
const CHIP = "press inline-block rounded-full bg-canvas px-2.5 py-1 font-medium hover:bg-line";

/**
 * 홈 회차 카드의 "외 N개 종목": 누르면 나머지 종목을 펼친다.
 * 전체 목록은 홈 HTML에 넣지 않고 펼칠 때 정적 색인으로 받는다(종목 수백 개라 홈이 무거워짐).
 */
export function MoreQualifications({ groupKey, shownCount, otherCount }: { groupKey: string; shownCount: number; otherCount: number }) {
  const [isOpen, setIsOpen] = useState(false);
  const members = useStaticJson<RoundGroupMembers>(MEMBERS_PATH, isOpen);

  if (!isOpen) {
    return (
      <li>
        <button type="button" onClick={() => setIsOpen(true)} aria-expanded={false} className="rounded-full px-1.5 py-1 font-medium text-sub hover:text-ink hover:underline">
          외 {otherCount}개 종목 보기
        </button>
      </li>
    );
  }
  if (members.state === "loading") return <li className="text-sub">불러오는 중…</li>;
  if (members.state === "error") return <li className="text-sub">외 {otherCount}개 종목 (목록을 불러오지 못했어요)</li>;

  const others = (members.data[groupKey] ?? []).slice(shownCount);
  return (
    <>
      {others.map((member) => (
        <li key={member.slug}>
          <Link href={`/exam/${member.slug}`} className={CHIP}>
            {member.name}
          </Link>
        </li>
      ))}
      <li>
        <button type="button" onClick={() => setIsOpen(false)} aria-expanded className="rounded-full px-1.5 py-1 font-medium text-sub hover:text-ink hover:underline">
          접기
        </button>
      </li>
    </>
  );
}
