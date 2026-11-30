import { CalendarDays, Clock } from "lucide-react";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { useDeals } from "../../api/hooks";
import { SearchBox, Skeleton } from "../../components/ui/bits";
import { localToday } from "../../lib/dates";
import { formatMoney } from "../../lib/money";
import { columnTotals, lateCount, openTotals, visibleDeals, type QuickFilter } from "../../lib/pipeline";
import { LoadError } from "../RowActions";
import { Board } from "./Board";

const FILTERS: QuickFilter[] = ["all", "late", "month"];

export function PipelinePage() {
  const { data: deals, isError } = useDeals();
  const [params, setParams] = useSearchParams();
  const raw = params.get("filter");
  const filter: QuickFilter = FILTERS.includes(raw as QuickFilter) ? (raw as QuickFilter) : "all";
  const [search, setSearch] = useState("");
  const today = localToday();

  const all = useMemo(() => deals ?? [], [deals]);
  const totals = useMemo(() => columnTotals(all), [all]);
  const open = useMemo(() => openTotals(all), [all]);
  const late = useMemo(() => lateCount(all, today), [all, today]);
  const shown = useMemo(() => visibleDeals(all, filter, search, today), [all, filter, search, today]);
  const filtered = filter !== "all" || search.trim() !== "";

  const setFilter = (f: QuickFilter) => setParams(f === "all" ? {} : { filter: f }, { replace: false });

  return (
    <div className="pipeline">
      <div className="bar">
        <h1>Pipeline</h1>
        <div className="chips" role="group" aria-label="Quick filters">
          <button className="chip" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
            All deals
          </button>
          <button className="chip alert" aria-pressed={filter === "late"} onClick={() => setFilter("late")}>
            <Clock className="ico" aria-hidden="true" />
            Late <b>{late}</b>
          </button>
          <button className="chip" aria-pressed={filter === "month"} onClick={() => setFilter("month")}>
            <CalendarDays className="ico" aria-hidden="true" />
            Closing this month
          </button>
        </div>
        <SearchBox label="Filter cards" placeholder="Filter cards" value={search} onChange={setSearch} />
        <div className="totals" aria-label="Open totals">
          <div>
            <div className="k">Open pipeline, USD</div>
            <div className="v" data-testid="open-value">
              {formatMoney(open.value)}
            </div>
          </div>
          <div>
            <div className="k">Expected revenue, USD</div>
            <div className="v" data-testid="open-expected">
              {formatMoney(open.expected)}
            </div>
          </div>
          <div>
            <div className="k">Open deals</div>
            <div className="v" data-testid="open-count">
              {open.count}
            </div>
          </div>
        </div>
      </div>
      {filtered && (
        <p className="filter-note" role="status">
          A filter is on: showing {shown.length} of {all.length} deals. Totals include all deals.
        </p>
      )}
      {isError ? (
        <LoadError what="the pipeline" />
      ) : deals ? (
        <Board deals={all} shown={shown} totals={totals} today={today} />
      ) : (
        <div className="board" aria-label="Loading">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="panel" style={{ padding: 16, display: "grid", gap: 12, alignContent: "start" }}>
              <Skeleton style={{ width: "60%" }} />
              <Skeleton style={{ width: "80%", height: 22 }} />
              <Skeleton style={{ height: 70 }} />
              <Skeleton style={{ height: 70 }} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
