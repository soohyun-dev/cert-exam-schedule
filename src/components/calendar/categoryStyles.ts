import type { EventCategory } from "@/lib/schedule/calendarView";

export const CATEGORY_LABELS: Record<EventCategory, string> = {
  registration: "원서접수",
  exam: "시험",
  result: "합격발표",
};

export const CATEGORY_DOT: Record<EventCategory, string> = {
  registration: "bg-emerald-500",
  exam: "bg-sky-500",
  result: "bg-amber-500",
};

export const CATEGORY_TAG: Record<EventCategory, string> = {
  registration: "bg-emerald-50 text-emerald-700",
  exam: "bg-sky-50 text-sky-700",
  result: "bg-amber-50 text-amber-800",
};
