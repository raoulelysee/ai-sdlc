import { Plus } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { ApiError } from "../../api/client";
import { useOrganization } from "../../api/hooks";
import { PageTitle } from "../../components/layout/PageTitle";
import { formatMoney } from "../../lib/money";
import { Timeline } from "../activities/Timeline";
import { DeleteDialog } from "../forms/DeleteDialog";
import { useForms } from "../forms/FormHost";
import { LoadError } from "../RowActions";
import { ContactList, DealList, Details, EditDeleteButtons, NotFound, RecordSkeleton, Section } from "./parts";

export function OrganizationPage() {
  const id = Number(useParams().id);
  const { data: org, error } = useOrganization(id);
  const forms = useForms();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);

  if (error)
    return error instanceof ApiError && error.status === 404 ? (
      <NotFound what="organization" />
    ) : (
      <LoadError what="this organization" />
    );
  if (!org) return <RecordSkeleton />;

  return (
    <>
      <PageTitle title={org.name}>
        <EditDeleteButtons
          name={org.name}
          onEdit={() => forms.openOrganization(org)}
          onDelete={() => setDeleting(true)}
        />
        <button className="btn btn-primary" onClick={() => forms.openDeal(undefined, { organization_id: org.id })}>
          <Plus className="ico" aria-hidden="true" />
          New deal
        </button>
      </PageTitle>
      <div className="record-grid">
        <div className="stack">
          <Section title="Details">
            <Details
              items={[
                ["Industry", org.industry],
                ["Website", org.website],
                ["Open pipeline", <span className="mono">{formatMoney(org.open_value)}</span>],
                ["Notes", org.notes],
              ]}
            />
          </Section>
          <Section
            title="Contacts"
            sub={org.contacts.length}
            action={
              <button
                className="btn btn-quiet btn-sm"
                onClick={() => forms.openContact(undefined, { organization_id: org.id })}
              >
                <Plus className="ico" aria-hidden="true" />
                New contact
              </button>
            }
          >
            <ContactList contacts={org.contacts} />
          </Section>
          <Section title="Deals" sub={org.deals.length}>
            <DealList deals={org.deals} />
          </Section>
        </div>
        <Section title="Timeline" sub="Everything with this organization, its contacts and its deals, newest first">
          <Timeline activities={org.timeline} />
        </Section>
      </div>
      {deleting && (
        <DeleteDialog
          kind="organizations"
          record={org}
          onClose={() => setDeleting(false)}
          onDeleted={() => navigate("/organizations")}
        />
      )}
    </>
  );
}
