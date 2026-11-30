import { NotebookPen } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ApiError } from "../../api/client";
import { useDeal } from "../../api/hooks";
import { PageTitle } from "../../components/layout/PageTitle";
import { LateTag, StageTag } from "../../components/ui/bits";
import { formatDate, isLate, localToday } from "../../lib/dates";
import { formatMoney } from "../../lib/money";
import { Timeline } from "../activities/Timeline";
import { DeleteDialog } from "../forms/DeleteDialog";
import { useForms } from "../forms/FormHost";
import { LoadError } from "../RowActions";
import { Details, EditDeleteButtons, NotFound, RecordSkeleton, Section } from "./parts";

export function DealPage() {
  const id = Number(useParams().id);
  const { data: deal, error } = useDeal(id);
  const forms = useForms();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);

  if (error)
    return error instanceof ApiError && error.status === 404 ? (
      <NotFound what="deal" />
    ) : (
      <LoadError what="this deal" />
    );
  if (!deal) return <RecordSkeleton />;
  const late = isLate(deal.stage, deal.close_date, localToday());

  return (
    <>
      <PageTitle title={deal.name}>
        <EditDeleteButtons name={deal.name} onEdit={() => forms.openDeal(deal)} onDelete={() => setDeleting(true)} />
        <button className="btn btn-primary" onClick={() => forms.openActivity(undefined, { deal_id: deal.id })}>
          <NotebookPen className="ico" aria-hidden="true" />
          Log activity
        </button>
      </PageTitle>
      <div className="record-grid">
        <Section
          title="Details"
          action={
            <span style={{ display: "flex", gap: 6 }}>
              {late && <LateTag />}
              <StageTag stage={deal.stage} />
            </span>
          }
        >
          <Details
            items={[
              ["Value", <span className="mono">{formatMoney(deal.value)}</span>],
              ["Probability", <span className="mono">{deal.probability}%</span>],
              ["Expected revenue", <span className="mono">{formatMoney(deal.expected)}</span>],
              ["Close date", <span className={`mono${late ? " late-date" : ""}`}>{formatDate(deal.close_date)}</span>],
              [
                "Organization",
                deal.organization ? (
                  <Link className="link" to={`/organizations/${deal.organization.id}`}>
                    {deal.organization.name}
                  </Link>
                ) : (
                  <span className="muted">No organization</span>
                ),
              ],
              [
                "Main contact",
                deal.contact ? (
                  <Link className="link" to={`/contacts/${deal.contact.id}`}>
                    {deal.contact.name}
                  </Link>
                ) : null,
              ],
            ]}
          />
        </Section>
        <Section title="Timeline" sub="Newest first">
          <Timeline activities={deal.timeline} />
        </Section>
      </div>
      {deleting && (
        <DeleteDialog
          kind="deals"
          record={deal}
          onClose={() => setDeleting(false)}
          onDeleted={() => navigate("/deals")}
        />
      )}
    </>
  );
}
