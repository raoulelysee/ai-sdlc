import { AlertTriangle } from "lucide-react";
import { Link, useNavigate } from "react-router";
import type { Dashboard } from "../../api/types";
import { plural } from "../../components/ui/bits";
import { formatMoney } from "../../lib/money";
import { stage as stageOf } from "../../lib/stages";

/** R8.4: one bar split by open stage, segment width by value, and a total box with the late count. */
export function OpenPipelineBar({ open }: { open: Dashboard["open"] }) {
  const navigate = useNavigate();
  const toBoard = () => navigate("/pipeline");
  return (
    <section className="pipe panel" aria-label="Open pipeline">
      <div className="ph">
        <h2>Open pipeline</h2>
        <span className="sub">Share of open value by stage, USD · click a stage to open the board</span>
      </div>
      <div className="strip" role="list" aria-label="Share of open value by stage">
        {open.stages.map((s) => {
          const st = stageOf(s.stage);
          const stub = s.value === 0 || s.share === 0;
          return (
            <div
              key={s.stage}
              role="listitem"
              data-testid={`segment-${s.stage}`}
              className="seg"
              style={{ width: stub ? "4px" : `${s.share}%`, flex: "none", background: st.deep }}
              title={`${st.name} · ${plural(s.count, "deal")} · ${formatMoney(s.value)} · ${formatMoney(s.expected)} expected`}
            >
              <Link
                to="/pipeline"
                aria-label={`${st.name}: ${s.share}% of open value`}
                style={{ display: "block", height: "100%" }}
              />
            </div>
          );
        })}
      </div>
      <div className="stages">
        {open.stages.map((s, i) => {
          const st = stageOf(s.stage);
          return (
            <button
              type="button"
              className="st"
              key={s.stage}
              onClick={toBoard}
              aria-label={`${st.name}, open the board`}
            >
              {i > 0 && (
                <span className="sep" aria-hidden="true">
                  ›
                </span>
              )}
              <span className="n">
                <span className="dot" style={{ background: st.deep }} aria-hidden="true" />
                {st.name}
              </span>
              <span className="v">{formatMoney(s.value)}</span>
              <span className="m">
                {plural(s.count, "deal")} · <b>{formatMoney(s.expected)}</b> expected
              </span>
              <span className="m">{s.share}% of open value</span>
            </button>
          );
        })}
        <div className="tot">
          <div className="k">Open total, {plural(open.count, "deal")}</div>
          <div className="v" data-testid="open-total">
            {formatMoney(open.value)}
          </div>
          <div className="k" style={{ marginTop: 8 }}>
            Expected revenue
          </div>
          <div className="v" data-testid="open-expected-total">
            {formatMoney(open.expected)}
          </div>
          {open.late > 0 && (
            <Link className="late" to="/pipeline?filter=late">
              <AlertTriangle className="ico" aria-hidden="true" />
              {open.late === 1 ? "1 deal past its close date" : `${open.late} deals past their close date`}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
