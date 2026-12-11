import type { ExamRound, IsoDate } from "../data/types";
import { estimateRounds, type EstimatedLine } from "../schedule/estimate";
import { formatShortDate, formatShortPeriod } from "../schedule/date";
import { roundTitleOf } from "../schedule/roundName";
import { stagesOf } from "../schedule/stages";
import { SITE } from "../site";
import { escapeHtml } from "../utils/escapeHtml";

/*
 * 기관(학원·학교·도서관 등) 홈페이지에 넣는 종목 일정 위젯 /embed/[종목].
 * 스크립트 없는 정적 HTML 한 장(iframe으로 넣음): 매일 배포 때 다시 만들어 그날 기준으로 끝나지 않은 회차만 보여 준다.
 */

/** 상시 시험 종목은 회차가 40개 넘어 앞의 몇 개만 */
export const WIDGET_ROUND_LIMIT = 4;
/**
 * 위젯 크기: 전체(남은 회차 여러 개) / 다음 회차만(좁은 사이드바용).
 * 같은 HTML 한 장을 주소 해시(#next)와 CSS :target으로 줄여 보여 준다(종목마다 파일을 하나 더 만들지 않음).
 */
export type WidgetSize = "full" | "next";
export const WIDGET_SIZES: { value: WidgetSize; label: string }[] = [
  { value: "full", label: "남은 회차 전체" },
  { value: "next", label: "다음 회차만" },
];
export const WIDGET_HEIGHTS: Record<WidgetSize, number> = { full: 420, next: 280 };
const NEXT_ONLY_ID = "next";

export interface WidgetStageRow {
  label: string;
  registration: string | null;
  exam: string | null;
  pass: string | null;
}

export interface WidgetRound {
  title: string;
  stages: WidgetStageRow[];
}

/** 남은 회차가 없을 때 보여 주는 다음 해 예상 시기 (직전 해 같은 회차 기준, 참고·예상) */
export interface WidgetEstimate {
  year: number;
  rounds: { title: string; lines: EstimatedLine[] }[];
}

export const embedPathOf = (slug: string, size: WidgetSize = "full") => `/embed/${encodeURIComponent(slug)}${size === "next" ? `#${NEXT_ONLY_ID}` : ""}`;

/** 회차의 마지막 날짜 (발표·시험·접수 중 가장 늦은 날) */
function lastDateOf(round: ExamRound): IsoDate | null {
  const dates = stagesOf(round).flatMap((stage) => [stage.pass, stage.exam?.end, ...stage.registrations.map((r) => r.period.end)]);
  return dates.filter((date): date is IsoDate => Boolean(date)).sort().at(-1) ?? null;
}

/** 오늘 기준 아직 끝나지 않은 회차 (앞에서부터 WIDGET_ROUND_LIMIT개) */
export function widgetRounds(rounds: ExamRound[], today: IsoDate): WidgetRound[] {
  return rounds
    .filter((round) => (lastDateOf(round) ?? "") >= today)
    .slice(0, WIDGET_ROUND_LIMIT)
    .map((round) => ({
      title: roundTitleOf(round.year, round.round),
      stages: stagesOf(round).map((stage) => {
        const regular = stage.registrations.find((registration) => !registration.isExtra);
        return {
          label: stage.label,
          registration: regular ? formatShortPeriod(regular.period) : null,
          exam: stage.exam ? formatShortPeriod(stage.exam) : null,
          pass: stage.pass ? formatShortDate(stage.pass) : null,
        };
      }),
    }));
}

/** 직전 해 회차로 만든 다음 해 예상 시기. 직전 해 회차가 없으면 null */
export function widgetEstimate(previousRounds: ExamRound[], year: number): WidgetEstimate | null {
  const rounds = estimateRounds(previousRounds)
    .slice(0, WIDGET_ROUND_LIMIT)
    .map((estimate) => ({ title: roundTitleOf(year, estimate.round), lines: estimate.lines }));
  return rounds.length > 0 ? { year, rounds } : null;
}

const STYLE = `*{box-sizing:border-box;margin:0}body{font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:#16201b;background:#fff;font-size:14px;line-height:1.45}
.w{padding:16px}h1{font-size:17px}h1 small{display:block;font-size:12px;font-weight:400;color:#5b6660;margin-top:2px}
section{margin-top:14px}h2{font-size:14px;color:#0b6f4c;margin-bottom:6px}h2 small{font-size:11px;color:#b25e09;background:#fff4e3;border-radius:99px;padding:1px 6px;margin-left:4px}table{width:100%;border-collapse:collapse;font-size:13px}
th,td{padding:6px 4px;word-break:keep-all;border-top:1px solid #e3e8e5;text-align:left;vertical-align:top}th{color:#5b6660;font-weight:600;white-space:nowrap}
td:first-child{font-weight:600;white-space:nowrap}.e{color:#5b6660;margin-top:14px}footer{margin-top:14px;font-size:12px;color:#5b6660}a{color:#0b6f4c;font-weight:600}
.n{margin-top:10px;padding:8px 10px;border-radius:8px;background:#fff4e3;color:#8a4a07;font-size:12px}dl{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;font-size:13px}dt{color:#5b6660}dd{margin:0;font-weight:600}#${NEXT_ONLY_ID}:target section~section{display:none}`;

/** 기간은 "~" 뒤에서 줄을 바꿀 수 있게 (좁은 iframe에서 표가 넘치지 않게) */
const cell = (text: string | null) => `<td>${text ? escapeHtml(text).replace("~", "~<wbr>") : "-"}</td>`;

function roundSection(round: WidgetRound): string {
  const rows = round.stages.map((stage) => `<tr>${cell(stage.label)}${cell(stage.registration)}${cell(stage.exam)}${cell(stage.pass)}</tr>`).join("");
  return `<section><h2>${escapeHtml(round.title)}</h2><table><thead><tr><th>단계</th><th>원서접수</th><th>시험</th><th>발표</th></tr></thead><tbody>${rows}</tbody></table></section>`;
}

function estimateSection(estimate: WidgetEstimate): string {
  const rounds = estimate.rounds
    .map((round) => {
      const lines = round.lines.map((line) => `<dt>${escapeHtml(line.label)}</dt><dd>${escapeHtml(line.when)}</dd>`).join("");
      return `<section><h2>${escapeHtml(round.title)} <small>예상</small></h2><dl>${lines}</dl></section>`;
    })
    .join("");
  const notice = `${estimate.year}년 일정은 아직 공고 전이에요. 아래는 작년 같은 회차 기준 예상 시기(참고·예상)이고, 공고되면 실제 날짜로 바뀌어요.`;
  return `<p class="n">${escapeHtml(notice)}</p>${rounds}`;
}

function bodyOf(rounds: WidgetRound[], estimate: WidgetEstimate | null): string {
  if (rounds.length > 0) return rounds.map(roundSection).join("");
  if (estimate) return estimateSection(estimate);
  return `<p class="e">남은 회차가 없어요. 다음 일정은 공고되면 자동으로 반영돼요.</p>`;
}

/** 위젯 HTML 한 장. 링크는 새 창(기관 페이지를 떠나지 않게) */
export function renderWidgetHtml({
  name,
  slug,
  rounds,
  estimate = null,
  today,
}: {
  name: string;
  slug: string;
  rounds: WidgetRound[];
  estimate?: WidgetEstimate | null;
  today: IsoDate;
}): string {
  const pageUrl = `${SITE.url}/exam/${encodeURIComponent(slug)}`;
  const body = bodyOf(rounds, estimate);
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escapeHtml(`${name} 시험일정`)}</title><style>${STYLE}</style></head><body><div class="w" id="${NEXT_ONLY_ID}"><h1>${escapeHtml(name)} 시험일정<small>${escapeHtml(formatShortDate(today))} 기준 · 큐넷 공고</small></h1>${body}<footer><a href="${pageUrl}" target="_blank" rel="noopener">전체 일정·알림 받기 ↗</a> · ${escapeHtml(SITE.name)}</footer></div></body></html>`;
}

/** 기관이 붙여 넣을 iframe 코드 */
export function widgetEmbedCode(slug: string, name: string, size: WidgetSize = "full"): string {
  return `<iframe src="${SITE.url}${embedPathOf(slug, size)}" title="${escapeHtml(`${name} 시험일정`)}" width="100%" height="${WIDGET_HEIGHTS[size]}" style="border:1px solid #e3e8e5;border-radius:12px" loading="lazy"></iframe>`;
}
