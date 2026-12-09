"use client";

import { useState } from "react";
import { ChartTooltip } from "@/components/chart/ChartTooltip";
import { useElementWidth } from "@/components/chart/useElementWidth";
import { formatCount, formatRate } from "@/lib/stats/format";
import {
  formatTick,
  niceTicks,
  type Trend,
  type TrendPoint,
} from "@/lib/stats/trend";

/*
 * 응시자 수와 합격률은 단위가 달라 한 차트에 축 두 개로 겹치지 않고 두 차트로 나눈다.
 * 색: 검사 통과한 팔레트(초록 #0b875b, 파랑 #1d63c9). 정확한 값은 아래 표에도 있다.
 */
const HEIGHT = 180;
const PAD = { top: 16, right: 12, bottom: 26, left: 44 };
const MAX_BAR_WIDTH = 24;
const GRID = "var(--color-line)";
const SERIES = {
  examinees: "#0b875b",
  written: "#0b875b",
  practical: "#1d63c9",
} as const;
const RATE_TICKS = [0, 0.25, 0.5, 0.75, 1];
/** 끝 값 라벨이 이보다 가까우면 겹치므로 생략(툴팁·표로 확인) */
const MIN_LABEL_GAP_PX = 14;

interface Frame {
  width: number;
  plotWidth: number;
  plotHeight: number;
  bandWidth: number;
  xOf(index: number): number;
}

function frameOf(width: number, count: number): Frame {
  const plotWidth = Math.max(width - PAD.left - PAD.right, 0);
  const bandWidth = count > 0 ? plotWidth / count : 0;
  return {
    width,
    plotWidth,
    plotHeight: HEIGHT - PAD.top - PAD.bottom,
    bandWidth,
    xOf: (i) => PAD.left + bandWidth * (i + 0.5),
  };
}

export function TrendCharts({ trend }: { trend: Trend }) {
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <ChartCard title={`${trend.basis} 응시자 추이`}>
        {(width) => <ExamineesChart points={trend.points} width={width} />}
      </ChartCard>
      <ChartCard title="합격률 추이" legend={<RateLegend />}>
        {(width) => <PassRateChart points={trend.points} width={width} />}
      </ChartCard>
    </div>
  );
}

function ChartCard({
  title,
  legend,
  children,
}: {
  title: string;
  legend?: React.ReactNode;
  children: (width: number) => React.ReactNode;
}) {
  const { ref, width } = useElementWidth<HTMLDivElement>();
  return (
    <figure className="rounded-card bg-white p-5">
      <figcaption className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-bold">{title}</span>
        {legend}
      </figcaption>
      <div ref={ref} className="relative mt-3" style={{ height: HEIGHT }}>
        {width > 0 && children(width)}
      </div>
    </figure>
  );
}

function RateLegend() {
  return (
    <ul className="flex gap-3 text-xs text-sub">
      {[
        { label: "필기", color: SERIES.written },
        { label: "최종(실기)", color: SERIES.practical },
      ].map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span
            className="h-0.5 w-3.5 rounded-full"
            style={{ background: item.color }}
            aria-hidden
          />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

function YAxis({
  frame,
  ticks,
  yOf,
  format,
}: {
  frame: Frame;
  ticks: number[];
  yOf: (v: number) => number;
  format: (v: number) => string;
}) {
  return (
    <g aria-hidden>
      {ticks.map((tick) => (
        <g key={tick}>
          <line
            x1={PAD.left}
            x2={frame.width - PAD.right}
            y1={yOf(tick)}
            y2={yOf(tick)}
            stroke={GRID}
            strokeWidth={1}
          />
          <text
            x={PAD.left - 8}
            y={yOf(tick)}
            textAnchor="end"
            dominantBaseline="middle"
            className="fill-sub text-[11px]"
          >
            {format(tick)}
          </text>
        </g>
      ))}
    </g>
  );
}

function XLabels({
  frame,
  points,
  activeIndex,
}: {
  frame: Frame;
  points: TrendPoint[];
  activeIndex: number | null;
}) {
  return (
    <g aria-hidden>
      {points.map((point, i) => (
        <text
          key={point.year}
          x={frame.xOf(i)}
          y={HEIGHT - 6}
          textAnchor="middle"
          className={`text-[11px] ${i === activeIndex ? "fill-ink font-semibold" : "fill-sub"}`}
        >
          {point.year}
        </text>
      ))}
    </g>
  );
}

/** 위쪽만 4px 둥근 막대 (바닥은 직각) */
function columnPath(
  x: number,
  y: number,
  width: number,
  height: number,
): string {
  const r = Math.min(4, width / 2, height);
  return `M${x},${y + height} V${y + r} Q${x},${y} ${x + r},${y} H${x + width - r} Q${x + width},${y} ${x + width},${y + r} V${y + height} Z`;
}

function ExamineesChart({
  points,
  width,
}: {
  points: TrendPoint[];
  width: number;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const frame = frameOf(width, points.length);
  const ticks = niceTicks(Math.max(...points.map((p) => p.examinees ?? 0)));
  const top = ticks[ticks.length - 1] || 1;
  const yOf = (value: number) => PAD.top + frame.plotHeight * (1 - value / top);
  const barWidth = Math.min(MAX_BAR_WIDTH, frame.bandWidth * 0.5);
  const lastIndex = points.findLastIndex((p) => p.examinees !== null);
  const active = activeIndex !== null ? points[activeIndex] : null;

  return (
    <>
      <svg
        width={width}
        height={HEIGHT}
        role="img"
        aria-label={`연도별 응시자: ${points.map((p) => `${p.year}년 ${p.examinees === null ? "없음" : formatCount(p.examinees)}`).join(", ")}`}
      >
        <YAxis frame={frame} ticks={ticks} yOf={yOf} format={formatTick} />
        {points.map((point, i) => {
          if (point.examinees === null) return null;
          const y = yOf(point.examinees);
          const x = frame.xOf(i) - barWidth / 2;
          return (
            <g key={point.year}>
              <path
                d={columnPath(x, y, barWidth, PAD.top + frame.plotHeight - y)}
                fill={SERIES.examinees}
                opacity={activeIndex === null || activeIndex === i ? 1 : 0.45}
              />
              {i === lastIndex && (
                <text
                  x={frame.xOf(i)}
                  y={y - 6}
                  textAnchor="middle"
                  className="num fill-ink text-[11px] font-semibold"
                >
                  {formatTick(point.examinees)}
                </text>
              )}
            </g>
          );
        })}
        <XLabels frame={frame} points={points} activeIndex={activeIndex} />
        {/* 막대보다 넓은 투명 영역이 마우스·터치를 받는다 */}
        {points.map((point, i) => (
          <rect
            key={point.year}
            x={PAD.left + frame.bandWidth * i}
            y={PAD.top}
            width={frame.bandWidth}
            height={frame.plotHeight}
            fill="transparent"
            onPointerEnter={() => setActiveIndex(i)}
            onPointerLeave={() => setActiveIndex(null)}
          />
        ))}
      </svg>
      {active && activeIndex !== null && (
        <ChartTooltip
          x={frame.xOf(activeIndex)}
          chartWidth={width}
          title={`${active.year}년`}
          rows={[
            {
              key: "examinees",
              label: "응시",
              value:
                active.examinees === null
                  ? "시행 없음"
                  : formatCount(active.examinees),
            },
          ]}
        />
      )}
    </>
  );
}

type RateKey = "writtenRate" | "practicalRate";

/** null을 만나면 선을 끊는다 */
function linePath(
  points: TrendPoint[],
  key: RateKey,
  xOf: (i: number) => number,
  yOf: (v: number) => number,
): string {
  let path = "";
  let isPenDown = false;
  points.forEach((point, i) => {
    const value = point[key];
    if (value === null) {
      isPenDown = false;
      return;
    }
    path += `${isPenDown ? "L" : "M"}${xOf(i)},${yOf(value)} `;
    isPenDown = true;
  });
  return path.trim();
}

function PassRateChart({
  points,
  width,
}: {
  points: TrendPoint[];
  width: number;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const frame = frameOf(width, points.length);
  const yOf = (rate: number) => PAD.top + frame.plotHeight * (1 - rate);
  const series: { key: RateKey; label: string; color: string }[] = [
    { key: "writtenRate", label: "필기", color: SERIES.written },
    { key: "practicalRate", label: "최종", color: SERIES.practical },
  ];
  const lastIndex = points.length - 1;
  const endValues = series.map((s) => points[lastIndex]?.[s.key] ?? null);
  const isEndLabelSafe =
    endValues.every((v) => v !== null) &&
    Math.abs(yOf(endValues[0]!) - yOf(endValues[1]!)) >= MIN_LABEL_GAP_PX;
  const active = activeIndex !== null ? points[activeIndex] : null;

  return (
    <>
      <svg
        width={width}
        height={HEIGHT}
        role="img"
        aria-label={`연도별 합격률: ${points.map((p) => `${p.year}년 필기 ${formatRate(p.writtenRate)}, 최종 ${formatRate(p.practicalRate)}`).join("; ")}`}
      >
        <YAxis
          frame={frame}
          ticks={RATE_TICKS}
          yOf={yOf}
          format={(v) => `${v * 100}%`}
        />
        {activeIndex !== null && (
          <line
            x1={frame.xOf(activeIndex)}
            x2={frame.xOf(activeIndex)}
            y1={PAD.top}
            y2={PAD.top + frame.plotHeight}
            stroke="var(--color-sub)"
            strokeWidth={1}
            opacity={0.4}
          />
        )}
        {series.map((s) => (
          <g key={s.key}>
            <path
              d={linePath(points, s.key, frame.xOf, yOf)}
              fill="none"
              stroke={s.color}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {points.map((point, i) => {
              const value = point[s.key];
              if (value === null) return null;
              return (
                <circle
                  key={point.year}
                  cx={frame.xOf(i)}
                  cy={yOf(value)}
                  r={4}
                  fill={s.color}
                  stroke="#fff"
                  strokeWidth={2}
                />
              );
            })}
          </g>
        ))}
        {isEndLabelSafe &&
          series.map((s, i) => (
            <text
              key={s.key}
              x={frame.xOf(lastIndex) - 8}
              y={yOf(endValues[i]!) - 9}
              textAnchor="end"
              className="num fill-ink text-[11px] font-semibold"
            >
              {formatRate(endValues[i])}
            </text>
          ))}
        <XLabels frame={frame} points={points} activeIndex={activeIndex} />
        {points.map((point, i) => (
          <rect
            key={point.year}
            x={PAD.left + frame.bandWidth * i}
            y={PAD.top}
            width={frame.bandWidth}
            height={frame.plotHeight}
            fill="transparent"
            onPointerEnter={() => setActiveIndex(i)}
            onPointerLeave={() => setActiveIndex(null)}
          />
        ))}
      </svg>
      {active && activeIndex !== null && (
        <ChartTooltip
          x={frame.xOf(activeIndex)}
          chartWidth={width}
          title={`${active.year}년`}
          rows={series.map((s) => ({
            key: s.key,
            label: s.label,
            value: formatRate(active[s.key]),
            color: s.color,
          }))}
        />
      )}
    </>
  );
}
