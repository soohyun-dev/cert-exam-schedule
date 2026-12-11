import type { ExamRound, IsoDate } from "../data/types";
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
export const WIDGET_HEIGHT = 420;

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

export const embedPathOf = (slug: string) => `/embed/${encodeURIComponent(slug)}`;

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

const STYLE = `*{box-sizing:border-box;margin:0}body{font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:#16201b;background:#fff;font-size:14px;line-height:1.45}
.w{padding:16px}h1{font-size:17px}h1 small{display:block;font-size:12px;font-weight:400;color:#5b6660;margin-top:2px}
section{margin-top:14px}h2{font-size:14px;color:#0b6f4c;margin-bottom:6px}table{width:100%;border-collapse:collapse;font-size:13px}
th,td{padding:6px 4px;word-break:keep-all;border-top:1px solid #e3e8e5;text-align:left;vertical-align:top}th{color:#5b6660;font-weight:600;white-space:nowrap}
td:first-child{font-weight:600;white-space:nowrap}.e{color:#5b6660;margin-top:14px}footer{margin-top:14px;font-size:12px;color:#5b6660}a{color:#0b6f4c;font-weight:600}`;

/** 기간은 "~" 뒤에서 줄을 바꿀 수 있게 (좁은 iframe에서 표가 넘치지 않게) */
const cell = (text: string | null) => `<td>${text ? escapeHtml(text).replace("~", "~<wbr>") : "-"}</td>`;

function roundSection(round: WidgetRound): string {
  const rows = round.stages.map((stage) => `<tr>${cell(stage.label)}${cell(stage.registration)}${cell(stage.exam)}${cell(stage.pass)}</tr>`).join("");
  return `<section><h2>${escapeHtml(round.title)}</h2><table><thead><tr><th>단계</th><th>원서접수</th><th>시험</th><th>발표</th></tr></thead><tbody>${rows}</tbody></table></section>`;
}

/** 위젯 HTML 한 장. 링크는 새 창(기관 페이지를 떠나지 않게) */
export function renderWidgetHtml({ name, slug, rounds, today }: { name: string; slug: string; rounds: WidgetRound[]; today: IsoDate }): string {
  const pageUrl = `${SITE.url}/exam/${encodeURIComponent(slug)}`;
  const body = rounds.length > 0 ? rounds.map(roundSection).join("") : `<p class="e">남은 회차가 없어요. 다음 일정은 공고되면 자동으로 반영돼요.</p>`;
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escapeHtml(`${name} 시험일정`)}</title><style>${STYLE}</style></head><body><div class="w"><h1>${escapeHtml(name)} 시험일정<small>${escapeHtml(formatShortDate(today))} 기준 · 큐넷 공고</small></h1>${body}<footer><a href="${pageUrl}" target="_blank" rel="noopener">전체 일정·알림 받기 ↗</a> · ${escapeHtml(SITE.name)}</footer></div></body></html>`;
}

/** 기관이 붙여 넣을 iframe 코드 */
export function widgetEmbedCode(slug: string, name: string): string {
  return `<iframe src="${SITE.url}${embedPathOf(slug)}" title="${escapeHtml(`${name} 시험일정`)}" width="100%" height="${WIDGET_HEIGHT}" style="border:1px solid #e3e8e5;border-radius:12px" loading="lazy"></iframe>`;
}
