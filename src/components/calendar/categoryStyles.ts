import type { EventCategory } from "@/lib/schedule/calendarView";

export const CATEGORY_LABELS: Record<EventCategory, string> = {
  registration: "원서접수",
  exam: "시험",
  result: "합격발표",
};

export const CATEGORY_DOT: Record<EventCategory, string> = {
  registration: "bg-brand-bright",
  exam: "bg-info",
  result: "bg-warn",
};

export const CATEGORY_TAG: Record<EventCategory, string> = {
  registration: "bg-brand-soft text-brand-strong",
  exam: "bg-info-soft text-info",
  result: "bg-warn-soft text-warn",
};
