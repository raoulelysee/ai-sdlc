import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { useState } from "react";
import type { Dashboard } from "../../api/types";
import { formatMoney } from "../../lib/money";
import { RevenueChart, FiguresTable } from "./charts";
import { chartPoints, comparisonText, previousMonthName } from "./dashboardData";

export function ViewToggle({ table, onChange }: { table: boolean; onChange: (table: boolean) => void }) {
  return (
    <button type="button" className="link-button" aria-pressed={table} onClick={() => onChange(!table)}>
      {table ? "View as chart" : "View as table"}
    </button>
  );
}

/** R8.1 headline figures beside the R8.2 revenue line chart. */
export function RevenuePanel({ data, chartWidth }: { data: Dashboard; chartWidth?: number }) {
  const [table, setTable] = useState(false);
  const points = chartPoints(data.months);
  const diff = data.this_month - data.last_month;
  const Arrow = diff > 0 ? ArrowUp : diff < 0 ? ArrowDown : Minus;
  const empty = data.months.every((m) => m.revenue === 0);

  return (
    <section className="hero panel" aria-label="Revenue">
      <div>
        <div className="k">Revenue won, last 12 months · USD</div>
        <div className="big" data-testid="revenue-12m">
          {formatMoney(data.revenue_12m)}
        </div>
        <div className="sub">{data.won_12m === 1 ? "1 deal won" : `${data.won_12m} deals won`}</div>
        <div className="stats">
          <div>
            <div className="k">This month so far</div>
            <div className="v" data-testid="this-month">
              {formatMoney(data.this_month)}
            </div>
            <span className="up">
              <Arrow className="ico" aria-hidden="true" />
              {comparisonText(data.this_month, data.last_month, previousMonthName(data.months))}
            </span>
          </div>
          <div>
            <div className="k">Win rate, last 12 months</div>
            {data.win_rate === null ? (
              <div className="v none">No closed deals yet</div>
            ) : (
              <>
                <div className="v" data-testid="win-rate">
                  {data.win_rate}%
                </div>
                <span className="up">
                  {data.won_12m} won · {data.lost_12m} lost
                </span>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="chart-col">
        <div className="hd">
          <h2>Revenue won per month, USD</h2>
          <ViewToggle table={table} onChange={setTable} />
        </div>
        {table ? (
          <FiguresTable points={points} caption="Revenue won per month" />
        ) : (
          <div className="chart-wrap" role="img" aria-label="Line chart of revenue won per month, last 12 months">
            <RevenueChart points={points} width={chartWidth} />
            {empty && <p className="chart-empty">No deals won in the last 12 months yet.</p>}
          </div>
        )}
      </div>
    </section>
  );
}
