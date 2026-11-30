import { Pencil, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import type { Contact, Deal } from "../../api/types";
import { LateTag, Skeleton, StageTag, StatusTag } from "../../components/ui/bits";
import { formatDate, isLate, localToday } from "../../lib/dates";
import { formatMoney } from "../../lib/money";

export function Section({
  title,
  sub,
  action,
  children,
}: {
  title: string;
  sub?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="panel p" aria-label={title}>
      <div className="ph">
        <h2>{title}</h2>
        {sub && <span className="sub">{sub}</span>}
        {action}
      </div>
      {children}
    </section>
  );
}

export function EditDeleteButtons({
  name,
  onEdit,
  onDelete,
}: {
  name: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <>
      <button className="btn btn-quiet" onClick={onEdit} aria-label={`Edit ${name}`}>
        <Pencil className="ico" aria-hidden="true" />
        Edit
      </button>
      <button className="btn btn-quiet" onClick={onDelete} aria-label={`Delete ${name}`}>
        <Trash2 className="ico" aria-hidden="true" />
        Delete
      </button>
    </>
  );
}

export function DealList({ deals }: { deals: Deal[] }) {
  const today = localToday();
  if (deals.length === 0) return <p className="muted">No deals yet</p>;
  return (
    <ul className="list" aria-label="Deals">
      {deals.map((d) => (
        <li key={d.id}>
          <span style={{ display: "grid", gap: 2 }}>
            <Link className="link" to={`/deals/${d.id}`}>
              {d.name}
            </Link>
            <span className="muted mono" style={{ fontSize: 12 }}>
              <span className={isLate(d.stage, d.close_date, today) ? "late-date" : undefined}>
                {formatDate(d.close_date)}
              </span>
            </span>
          </span>
          <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {isLate(d.stage, d.close_date, today) && <LateTag />}
            <StageTag stage={d.stage} />
            <span className="mono">{formatMoney(d.value)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function ContactList({ contacts }: { contacts: Contact[] }) {
  if (contacts.length === 0) return <p className="muted">No contacts yet</p>;
  return (
    <ul className="list" aria-label="Contacts">
      {contacts.map((c) => (
        <li key={c.id}>
          <span style={{ display: "grid", gap: 2 }}>
            <Link className="link" to={`/contacts/${c.id}`}>
              {c.name}
            </Link>
            <span className="muted" style={{ fontSize: 12 }}>
              {c.job_title ?? "—"}
            </span>
          </span>
          <StatusTag status={c.status} />
        </li>
      ))}
    </ul>
  );
}

export function Details({ items }: { items: Array<[string, ReactNode]> }) {
  return (
    <dl className="details">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value ?? <span className="muted">—</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

export function RecordSkeleton() {
  return (
    <div className="record-grid" aria-label="Loading">
      <div className="panel p" style={{ display: "grid", gap: 16 }}>
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} style={{ width: `${80 - i * 7}%` }} />
        ))}
      </div>
      <div className="panel p" style={{ display: "grid", gap: 16 }}>
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} style={{ width: `${95 - (i % 4) * 10}%` }} />
        ))}
      </div>
    </div>
  );
}

export function NotFound({ what }: { what: string }) {
  return (
    <div className="panel empty">
      This {what} doesn't exist any more.{" "}
      <Link className="link" to="/">
        Back to the dashboard
      </Link>
    </div>
  );
}
