import type { ReactElement } from "react";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipProps,
} from "recharts";
import { formatMoney, shortMoney } from "../../lib/money";
import { barTooltipText, lineTooltipText, type ChartPoint } from "./dashboardData";

const DEEP_GREEN = "#05A87E";
const GRID = "rgba(7, 59, 76, 0.08)";
const AXIS = { fontFamily: "JetBrains Mono, monospace", fontSize: 11, fill: "rgba(7, 59, 76, 0.56)" };

/** Charts fill their panel; tests pass a fixed width because jsdom has no layout. */
function Sized({ width, height, children }: { width?: number; height: number; children: ReactElement }) {
  if (width) return <div style={{ width, height }}>{children}</div>;
  return (
    <ResponsiveContainer width="100%" height={height}>
      {children}
    </ResponsiveContainer>
  );
}

function ChartTooltip({ active, payload, text }: TooltipProps<number, string> & { text: (p: ChartPoint) => string }) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload as ChartPoint;
  return (
    <div className="chart-tip" role="tooltip">
      {text(point)}
    </div>
  );
}

/** R8.2: revenue won per month; one series, a soft gradient, a dashed last segment for the month so far. */
export function RevenueChart({
  points,
  width,
  height = 300,
}: {
  points: ChartPoint[];
  width?: number;
  height?: number;
}) {
  const last = points.length - 1;
  const data = points.map((p, i) => ({
    ...p,
    solid: i < last ? p.revenue : null,
    dashed: i >= last - 1 ? p.revenue : null,
  }));
  return (
    <Sized width={width} height={height}>
      <ComposedChart
        data={data}
        width={width}
        height={height}
        margin={{ top: 28, right: 64, bottom: 4, left: 4 }}
        accessibilityLayer
      >
        <defs>
          <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#06D6A0" stopOpacity={0.18} />
            <stop offset="100%" stopColor="#06D6A0" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} />
        <YAxis
          tick={AXIS}
          tickLine={false}
          axisLine={false}
          tickCount={4}
          domain={[0, "auto"]}
          tickFormatter={shortMoney}
          width={56}
        />
        <Tooltip
          content={<ChartTooltip text={lineTooltipText} />}
          cursor={{ stroke: "rgba(7, 59, 76, 0.35)", strokeWidth: 1 }}
          isAnimationActive={false}
        />
        <Area
          type="monotone"
          dataKey="revenue"
          stroke="none"
          fill="url(#revenue-fill)"
          isAnimationActive={false}
          activeDot={false}
        />
        <Line
          type="monotone"
          dataKey="solid"
          stroke={DEEP_GREEN}
          strokeWidth={2}
          strokeLinejoin="round"
          dot={false}
          activeDot={{ r: 4 }}
          isAnimationActive={false}
          connectNulls={false}
        />
        <Line
          type="monotone"
          dataKey="dashed"
          stroke={DEEP_GREEN}
          strokeWidth={2}
          strokeDasharray="5 4"
          isAnimationActive={false}
          activeDot={{ r: 4 }}
          dot={(props: { cx?: number; cy?: number; index?: number }) =>
            props.index === last ? (
              <g key="last-dot">
                <circle cx={props.cx} cy={props.cy} r={4} fill={DEEP_GREEN} stroke="#fff" strokeWidth={2} />
                <text x={(props.cx ?? 0) + 10} y={(props.cy ?? 0) - 10} className="chart-label">
                  {shortMoney(points[last].revenue)}
                </text>
                <text x={(props.cx ?? 0) + 10} y={(props.cy ?? 0) + 6} className="chart-note">
                  so far
                </text>
              </g>
            ) : (
              <g key={`dot-${props.index}`} />
            )
          }
        />
      </ComposedChart>
    </Sized>
  );
}

/** R8.3: deals won per month, the month so far lighter; lost appears in the tooltip. */
export function DealsWonChart({
  points,
  width,
  height = 260,
}: {
  points: ChartPoint[];
  width?: number;
  height?: number;
}) {
  return (
    <Sized width={width} height={height}>
      <BarChart
        data={points}
        width={width}
        height={height}
        margin={{ top: 22, right: 4, bottom: 4, left: 4 }}
        barCategoryGap={4}
        accessibilityLayer
      >
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="initial" tick={AXIS} tickLine={false} axisLine={false} interval={0} />
        <YAxis
          tick={AXIS}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
          width={28}
          domain={[0, (max: number) => Math.max(max, 1)]}
        />
        <Tooltip
          content={<ChartTooltip text={barTooltipText} />}
          cursor={{ fill: "rgba(7, 59, 76, 0.04)" }}
          isAnimationActive={false}
        />
        <Bar dataKey="won" radius={[4, 4, 0, 0]} isAnimationActive={false}>
          {points.map((p) => (
            <Cell key={p.key} fill={p.soFar ? "rgba(6, 214, 160, 0.5)" : DEEP_GREEN} data-testid={`bar-${p.key}`} />
          ))}
          <LabelList dataKey="won" position="top" className="chart-label" />
        </Bar>
      </BarChart>
    </Sized>
  );
}

/** The same figures as the charts, for anyone who prefers a table (Accessibility). */
export function FiguresTable({ points, caption }: { points: ChartPoint[]; caption: string }) {
  return (
    <table className="figures" aria-label={caption}>
      <thead>
        <tr>
          <th>Month</th>
          <th className="num">Revenue won, USD</th>
          <th className="num">Deals won</th>
          <th className="num">Deals lost</th>
        </tr>
      </thead>
      <tbody>
        {points.map((p) => (
          <tr key={p.key}>
            <td>
              {p.longLabel}
              {p.soFar && <span className="muted"> · so far</span>}
            </td>
            <td className="num mono">{formatMoney(p.revenue)}</td>
            <td className="num mono">{p.won}</td>
            <td className="num mono">{p.lost}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
