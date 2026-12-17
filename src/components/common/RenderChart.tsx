import { useState } from 'react';
import { ChevronRight, Info } from 'lucide-react';

export interface RenderChartPoint {
  label: string;
  value: number;
  secondaryValue?: number;
  isError?: boolean;
  markerCount?: number | string;
  tooltip?: string;
}

interface RenderChartProps {
  title: string;
  sectionTitle?: string;
  subtitle?: string;
  unit?: string;
  accentColor?: string;
  secondaryColor?: string;
  legendPrimary?: string;
  legendSecondary?: string;
  points: RenderChartPoint[];
  minMaxY?: number;
  height?: number;
  footerLabel?: string;
  footerValue?: string;
  noteText?: string;
  embedded?: boolean;
}

function buildPolyline(coords: Array<{ x: number; y: number }>): string {
  return coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
}

export function RenderChart({
  title,
  sectionTitle,
  subtitle,
  unit = '',
  accentColor = '#BD9EDD',
  secondaryColor = '#9BDB33',
  legendPrimary,
  legendSecondary,
  points,
  minMaxY = 10,
  height = 148,
  footerLabel,
  footerValue,
  noteText,
  embedded = false,
}: RenderChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const safePoints: RenderChartPoint[] =
    points.length >= 2
      ? points
      : [
          { label: '-15m', value: points[0]?.value ?? 0, secondaryValue: points[0]?.secondaryValue ?? 0 },
          { label: 'Now', value: points[0]?.value ?? 0, secondaryValue: points[0]?.secondaryValue ?? 0 },
        ];

  const rawMax = Math.max(
    minMaxY,
    ...safePoints.map((p) => Math.max(p.value, p.secondaryValue ?? 0)),
  );
  const yMax = Math.ceil(rawMax);
  const ticks = [
    yMax,
    Math.round((yMax * 3) / 4),
    Math.round(yMax / 2),
    Math.round(yMax / 4),
    0,
  ];

  const W = 540;
  const H = 152;
  const padL = 8;
  const padR = 46;
  const padT = 24;
  const padB = 20;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const toXY = (val: number, idx: number) => {
    const x =
      padL +
      (safePoints.length <= 1 ? innerW : (idx / (safePoints.length - 1)) * innerW);
    const ratio = yMax > 0 ? Math.min(1, Math.max(0, val / yMax)) : 0;
    const y = padT + innerH - ratio * innerH;
    return { x, y };
  };

  const primaryCoords = safePoints.map((p, i) => toXY(p.value, i));
  const primaryPointsAttr = buildPolyline(primaryCoords);

  const hasSecondary = safePoints.some((p) => typeof p.secondaryValue === 'number');
  const secondaryCoords = hasSecondary
    ? safePoints.map((p, i) => toXY(p.secondaryValue ?? 0, i))
    : [];
  const secondaryPointsAttr = hasSecondary ? buildPolyline(secondaryCoords) : '';

  const activePoint = hoverIdx !== null ? safePoints[hoverIdx] : null;
  const activeCoord = hoverIdx !== null ? primaryCoords[hoverIdx] : null;

  // Pick up to 5 x-axis tick indices cleanly spaced
  const xTickIndices = Array.from(
    new Set(
      [
        0,
        Math.floor((safePoints.length - 1) * 0.25),
        Math.floor((safePoints.length - 1) * 0.5),
        Math.floor((safePoints.length - 1) * 0.75),
        safePoints.length - 1,
      ].filter((idx) => idx >= 0 && idx < safePoints.length),
    ),
  );

  return (
    <div
      className={
        embedded
          ? ''
          : 'rounded-[2px] border border-[#4D4D4D] bg-[#0D0D0D] p-5'
      }
    >
      {sectionTitle && (
        <div className="mb-3.5 border-b border-[#1D1D1D] pb-3 font-display text-[17px] font-medium tracking-[-0.02em] text-[#FAFAFA]">
          {sectionTitle}
        </div>
      )}

      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span className="text-[13.5px] font-medium text-[#FAFAFA]">
            {title}
          </span>
          {subtitle && (
            <span className="font-mono text-[10.5px] text-[#71717A]">
              {subtitle}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 font-mono text-[10.5px] text-[#A1A1AA]">
          {activePoint ? (
            <span className="rounded-[2px] border border-[#323238] bg-[#161619] px-1.5 py-0.5 text-[#FAFAFA]">
              {activePoint.tooltip ??
                `${activePoint.label}: ${activePoint.value}${unit}`}
            </span>
          ) : (
            <>
              {legendPrimary && (
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-[2px] w-3"
                    style={{ backgroundColor: accentColor }}
                  />
                  {legendPrimary}
                </span>
              )}
              {legendSecondary && (
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-[2px] w-3"
                    style={{ backgroundColor: secondaryColor }}
                  />
                  {legendSecondary}
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {/* Pure Render SVG Line Grid (Solid horizontal lines, right Y-axis, vertical boxed markers) */}
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          style={{ height: `${height}px` }}
          className="w-full overflow-visible select-none"
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Solid Horizontal Gridlines + Right Y-Axis Ticks */}
          {ticks.map((tick, idx) => {
            const y = padT + (idx / (ticks.length - 1)) * innerH;
            return (
              <g key={`${tick}-${idx}`}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke={idx === ticks.length - 1 ? '#3A3A3A' : '#1D1D1D'}
                  strokeWidth="1"
                />
                <text
                  x={W - padR + 6}
                  y={y + 3}
                  textAnchor="start"
                  className="fill-[#8E8E93] font-mono text-[9.5px]"
                >
                  {tick}
                  {unit ? ` ${unit}` : ''}
                </text>
              </g>
            );
          })}

          {/* Vertical Dashed Event Marker Lines + Top Boxed Count Badges (like Render Deploy Markers) */}
          {safePoints.map((pt, i) => {
            if (!pt.isError && pt.markerCount === undefined) return null;
            const coord = primaryCoords[i];
            const badgeText = String(pt.markerCount ?? (pt.isError ? '!' : '1'));
            const boxW = Math.max(16, badgeText.length * 6.5 + 8);
            return (
              <g key={`mk-${i}`}>
                <line
                  x1={coord.x}
                  y1={padT - 4}
                  x2={coord.x}
                  y2={padT + innerH}
                  stroke="#3A3A42"
                  strokeDasharray="2 2.5"
                  strokeWidth="1"
                />
                <rect
                  x={coord.x - boxW / 2}
                  y={2}
                  width={boxW}
                  height={16}
                  rx="2"
                  fill={pt.isError ? '#271215' : '#141417'}
                  stroke={pt.isError ? '#7F1D1D' : '#3A3A42'}
                  strokeWidth="1"
                />
                <text
                  x={coord.x}
                  y={13}
                  textAnchor="middle"
                  className={`font-mono text-[9px] ${
                    pt.isError ? 'fill-[#FCA5A5]' : 'fill-[#FAFAFA]'
                  }`}
                >
                  {badgeText}
                </text>
              </g>
            );
          })}

          {/* Sharp Render Series Polylines */}
          {secondaryPointsAttr && (
            <polyline
              fill="none"
              stroke={secondaryColor}
              strokeWidth="1.5"
              strokeLinejoin="round"
              points={secondaryPointsAttr}
            />
          )}
          {primaryPointsAttr && (
            <polyline
              fill="none"
              stroke={accentColor}
              strokeWidth="1.6"
              strokeLinejoin="round"
              points={primaryPointsAttr}
            />
          )}

          {/* Hover Vertical Crosshair + Dot */}
          {activeCoord && (
            <g>
              <line
                x1={activeCoord.x}
                y1={padT}
                x2={activeCoord.x}
                y2={padT + innerH}
                stroke="#52525B"
                strokeWidth="1"
              />
              <circle
                cx={activeCoord.x}
                cy={activeCoord.y}
                r="3"
                fill={accentColor}
                stroke="#0D0D0F"
                strokeWidth="1.2"
              />
            </g>
          )}

          {/* Bottom X-axis Timestamps */}
          {xTickIndices.map((idx) => {
            const coord = primaryCoords[idx];
            if (!coord) return null;
            return (
              <text
                key={`xl-${idx}`}
                x={coord.x}
                y={H - 3}
                textAnchor={
                  idx === 0
                    ? 'start'
                    : idx === safePoints.length - 1
                      ? 'end'
                      : 'middle'
                }
                className="fill-[#8E8E93] font-mono text-[9.5px]"
              >
                {safePoints[idx].label}
              </text>
            );
          })}

          {/* Transparent Hover Hit Columns */}
          {safePoints.map((_, i) => {
            const colW = innerW / safePoints.length;
            const x = padL + i * colW;
            return (
              <rect
                key={`hit-${i}`}
                x={x}
                y={padT}
                width={Math.max(4, colW)}
                height={innerH}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(i)}
              />
            );
          })}
        </svg>
      </div>

      {noteText && (
        <div className="mt-2 flex items-center gap-1.5 text-[11.5px] text-[#8E8E93]">
          <Info className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
          <span>{noteText}</span>
        </div>
      )}

      {footerLabel && (
        <div className="mt-3 flex items-center justify-between rounded-[2px] border border-[#2C2C2C] bg-[#121212] px-3.5 py-2.5 text-[12px] transition-colors duration-100 hover:border-[#4D4D4D]">
          <span className="flex items-center gap-1.5 text-[#E4E4E7]">
            <ChevronRight className="h-3.5 w-3.5 text-[#71717A]" />
            <span>{footerLabel}</span>
          </span>
          <span className="font-mono text-[#FAFAFA]">{footerValue ?? '—'}</span>
        </div>
      )}
    </div>
  );
}
