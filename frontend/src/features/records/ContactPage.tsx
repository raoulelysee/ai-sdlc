import { NotebookPen, Plus } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ApiError } from "../../api/client";
import { useContact } from "../../api/hooks";
import { PageTitle } from "../../components/layout/PageTitle";
import { StatusTag } from "../../components/ui/bits";
import { Timeline } from "../activities/Timeline";
import { DeleteDialog } from "../forms/DeleteDialog";
import { useForms } from "../forms/FormHost";
import { LoadError } from "../RowActions";
import { DealList, Details, EditDeleteButtons, NotFound, RecordSkeleton, Section } from "./parts";

export function ContactPage() {
  const id = Number(useParams().id);
  const { data: contact, error } = useContact(id);
  const forms = useForms();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);

  if (error)
    return error instanceof ApiError && error.status === 404 ? (
      <NotFound what="contact" />
    ) : (
      <LoadError what="this contact" />
    );
  if (!contact) return <RecordSkeleton />;

  return (
    <>
      <PageTitle title={contact.name}>
        <EditDeleteButtons
          name={contact.name}
          onEdit={() => forms.openContact(contact)}
          onDelete={() => setDeleting(true)}
        />
        <button
          className="btn btn-quiet"
          onClick={() =>
            forms.openDeal(undefined, { organization_id: contact.organization_id ?? undefined, contact_id: contact.id })
          }
        >
          <Plus className="ico" aria-hidden="true" />
          New deal
        </button>
        <button className="btn btn-primary" onClick={() => forms.openActivity(undefined, { contact_id: contact.id })}>
          <NotebookPen className="ico" aria-hidden="true" />
          Log activity
        </button>
      </PageTitle>
      <div className="record-grid">
        <div className="stack">
          <Section title="Details" action={<StatusTag status={contact.status} />}>
            <Details
              items={[
                [
                  "Organization",
                  contact.organization ? (
                    <Link className="link" to={`/organizations/${contact.organization.id}`}>
                      {contact.organization.name}
                    </Link>
                  ) : (
                    <span className="muted">No organization</span>
                  ),
                ],
                ["Job title", contact.job_title],
                [
                  "Email",
                  contact.email ? (
                    <a className="link" href={`mailto:${contact.email}`}>
                      {contact.email}
                    </a>
                  ) : null,
                ],
                ["Phone", contact.phone ? <span className="mono">{contact.phone}</span> : null],
              ]}
            />
          </Section>
          <Section title="Deals" sub={contact.deals.length}>
            <DealList deals={contact.deals} />
          </Section>
        </div>
        <Section title="Timeline" sub="Newest first">
          <Timeline activities={contact.timeline} />
        </Section>
      </div>
      {deleting && (
        <DeleteDialog
          kind="contacts"
          record={contact}
          onClose={() => setDeleting(false)}
          onDeleted={() => navigate("/contacts")}
        />
      )}
    </>
  );
}
