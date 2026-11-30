import { useState } from "react";
import { useDashboard } from "../../api/hooks";
import { Skeleton } from "../../components/ui/bits";
import { formatLongDate, localToday, monthName } from "../../lib/dates";
import { LoadError } from "../RowActions";
import { DealsWonChart, FiguresTable } from "./charts";
import { chartPoints } from "./dashboardData";
import { FollowUps } from "./FollowUps";
import { OpenPipelineBar } from "./OpenPipelineBar";
import { RecentActivity } from "./RecentActivity";
import { RevenuePanel, ViewToggle } from "./RevenuePanel";

function DealsWonPanel({ data }: { data: Parameters<typeof chartPoints>[0] }) {
  const [table, setTable] = useState(false);
  const points = chartPoints(data);
  const empty = points.every((p) => p.won === 0);
  return (
    <section className="panel p" aria-label="Deals won per month">
      <div className="ph">
        <h2>Deals won per month</h2>
        <span className="ph-right">
          <span className="sub">Last 12 months</span>
          <ViewToggle table={table} onChange={setTable} />
        </span>
      </div>
      {table ? (
        <FiguresTable points={points} caption="Deals won per month" />
      ) : (
        <div className="chart-wrap" role="img" aria-label="Bar chart of deals won per month, last 12 months">
          <DealsWonChart points={points} />
          {empty && <p className="chart-empty">No deals won in the last 12 months yet.</p>}
        </div>
      )}
    </section>
  );
}

function DashboardSkeleton() {
  return (
    <div aria-label="Loading">
      <div className="hero panel">
        <div style={{ display: "grid", gap: 14, alignContent: "start" }}>
          <Skeleton style={{ width: "70%" }} />
          <Skeleton style={{ width: "85%", height: 44 }} />
          <Skeleton style={{ width: "40%" }} />
          <Skeleton style={{ width: "60%", height: 22, marginTop: 24 }} />
          <Skeleton style={{ width: "60%", height: 22, marginTop: 12 }} />
        </div>
        <Skeleton style={{ height: 300 }} />
      </div>
      <div className="pipe panel" style={{ display: "grid", gap: 16 }}>
        <Skeleton style={{ width: "30%" }} />
        <Skeleton style={{ height: 14 }} />
        <Skeleton style={{ height: 80 }} />
      </div>
      <div className="row">
        <div className="panel p">
          <Skeleton style={{ height: 260 }} />
        </div>
        <div className="panel p">
          <Skeleton style={{ height: 260 }} />
        </div>
      </div>
    </div>
  );
}

/** The landing page (mockup B): how much did we win, what's in the pipeline, what to do, what just happened. */
export function DashboardPage() {
  const today = localToday();
  const { data, isError } = useDashboard(today);
  return (
    <>
      <div className="title-row dash-title">
        <h1>Dashboard</h1>
        <span className="date">{formatLongDate(today)}</span>
        <em className="accent">{monthName(today)} so far</em>
      </div>
      {isError ? (
        <LoadError what="the dashboard" />
      ) : !data ? (
        <DashboardSkeleton />
      ) : (
        <>
          <RevenuePanel data={data} />
          <OpenPipelineBar open={data.open} />
          <div className="row">
            <DealsWonPanel data={data.months} />
            <FollowUps groups={data.follow_ups} today={today} />
          </div>
          <RecentActivity activities={data.recent} today={today} />
        </>
      )}
    </>
  );
}
