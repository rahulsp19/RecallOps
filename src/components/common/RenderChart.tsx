import { useState } from 'react';

export interface RenderChartPoint {
  label: string;
  value: number;
  secondaryValue?: number;
  isError?: boolean;
  tooltip?: string;
}

interface RenderChartProps {
  title: string;
  subtitle?: string;
  unit?: string;
  accentColor?: string;
  secondaryColor?: string;
  legendPrimary?: string;
  legendSecondary?: string;
  points: RenderChartPoint[];
  minMaxY?: number;
  height?: number;
}

function buildSmoothPath(coords: Array<{ x: number; y: number }>): string {
  if (coords.length === 0) return '';
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 1; i < coords.length; i++) {
    const prev = coords[i - 1];
    const curr = coords[i];
    const cx = ((prev.x + curr.x) / 2).toFixed(1);
    d += ` C ${cx} ${prev.y.toFixed(1)}, ${cx} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
  }
  return d;
}

export function RenderChart({
  title,
  subtitle,
  unit = '',
  accentColor = '#8B5CF6',
  secondaryColor = '#EF4444',
  legendPrimary,
  legendSecondary,
  points,
  minMaxY = 10,
  height = 112,
}: RenderChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const safePoints: RenderChartPoint[] =
    points.length >= 2
      ? points
      : [
          { label: '-10m', value: points[0]?.value ?? 0 },
          { label: 'Now', value: points[0]?.value ?? 0 },
        ];

  const rawMax = Math.max(
    minMaxY,
    ...safePoints.map((p) => Math.max(p.value, p.secondaryValue ?? 0)),
  );
  const yMax = Math.ceil(rawMax * 1.15);
  const yMid = Math.round(yMax / 2);

  const W = 520;
  const H = 120;
  const padL = 38;
  const padR = 8;
  const padT = 10;
  const padB = 18;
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
  const linePath = buildSmoothPath(primaryCoords);
  const areaPath =
    primaryCoords.length > 0
      ? `${linePath} L ${primaryCoords[primaryCoords.length - 1].x.toFixed(1)} ${(
          padT + innerH
        ).toFixed(1)} L ${primaryCoords[0].x.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`
      : '';

  const hasSecondary = safePoints.some((p) => typeof p.secondaryValue === 'number');
  const secondaryCoords = hasSecondary
    ? safePoints.map((p, i) => toXY(p.secondaryValue ?? 0, i))
    : [];
  const secondaryLine = hasSecondary ? buildSmoothPath(secondaryCoords) : '';
  const secondaryArea =
    hasSecondary && secondaryCoords.length > 0
      ? `${secondaryLine} L ${secondaryCoords[secondaryCoords.length - 1].x.toFixed(
          1,
        )} ${(padT + innerH).toFixed(1)} L ${secondaryCoords[0].x.toFixed(1)} ${(
          padT + innerH
        ).toFixed(1)} Z`
      : '';

  const gradId = `rc-grad-${title.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}`;
  const secGradId = `${gradId}-sec`;

  const activePoint = hoverIdx !== null ? safePoints[hoverIdx] : null;
  const activeCoord = hoverIdx !== null ? primaryCoords[hoverIdx] : null;

  return (
    <div className="rounded-[3px] border border-[#232329] bg-[#111114] p-3.5">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[12.5px] font-medium text-[#FAFAFA]">
              {title}
            </span>
            {subtitle && (
              <span className="font-mono text-[10.5px] text-[#71717A]">
                {subtitle}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 font-mono text-[10.5px] text-[#A1A1AA]">
          {activePoint ? (
            <span className="rounded-[2px] border border-[#2E2E36] bg-[#18181D] px-1.5 py-0.5 text-[#FAFAFA]">
              {activePoint.tooltip ??
                `${activePoint.label}: ${activePoint.value}${unit}`}
            </span>
          ) : (
            <>
              {legendPrimary && (
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-[1px]"
                    style={{ backgroundColor: accentColor }}
                  />
                  {legendPrimary}
                </span>
              )}
              {legendSecondary && (
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-[1px]"
                    style={{ backgroundColor: secondaryColor }}
                  />
                  {legendSecondary}
                </span>
              )}
            </>
          )}
        </div>
      </div>

      <div className="relative rounded-[2px] border border-[#1E1E24] bg-[#09090B] px-1.5 pt-2 pb-1">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          style={{ height: `${height}px` }}
          className="w-full overflow-visible select-none"
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accentColor} stopOpacity="0.32" />
              <stop offset="100%" stopColor={accentColor} stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id={secGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={secondaryColor} stopOpacity="0.3" />
              <stop offset="100%" stopColor={secondaryColor} stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Render-style horizontal dashed gridlines & Y ticks */}
          {[
            { val: yMax, y: padT },
            { val: yMid, y: padT + innerH / 2 },
            { val: 0, y: padT + innerH },
          ].map((tick) => (
            <g key={tick.val}>
              <text
                x={padL - 6}
                y={tick.y + 3}
                textAnchor="end"
                className="fill-[#71717A] font-mono text-[9px]"
              >
                {tick.val}
                {unit}
              </text>
              <line
                x1={padL}
                y1={tick.y}
                x2={W - padR}
                y2={tick.y}
                stroke="#222229"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
            </g>
          ))}

          {/* Area & Line Curves */}
          {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke={accentColor}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          )}

          {secondaryArea && <path d={secondaryArea} fill={`url(#${secGradId})`} />}
          {secondaryLine && (
            <path
              d={secondaryLine}
              fill="none"
              stroke={secondaryColor}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          )}

          {/* Error markers */}
          {safePoints.map((pt, i) =>
            pt.isError ? (
              <circle
                key={`err-${i}`}
                cx={primaryCoords[i].x}
                cy={primaryCoords[i].y}
                r="2.8"
                fill="#EF4444"
                stroke="#09090B"
                strokeWidth="1"
              />
            ) : null,
          )}

          {/* Active hover crosshair */}
          {activeCoord && (
            <g>
              <line
                x1={activeCoord.x}
                y1={padT}
                x2={activeCoord.x}
                y2={padT + innerH}
                stroke="#52525B"
                strokeWidth="1"
                strokeDasharray="2 2"
              />
              <circle
                cx={activeCoord.x}
                cy={activeCoord.y}
                r="3.2"
                fill={accentColor}
                stroke="#FAFAFA"
                strokeWidth="1.2"
              />
            </g>
          )}

          {/* Bottom X-axis labels (start, mid, end) */}
          {[0, Math.floor((safePoints.length - 1) / 2), safePoints.length - 1].map(
            (idx) => {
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
                  className="fill-[#71717A] font-mono text-[9px]"
                >
                  {safePoints[idx].label}
                </text>
              );
            },
          )}

          {/* Transparent hover columns */}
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
    </div>
  );
}
