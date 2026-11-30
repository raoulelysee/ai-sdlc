import type { ColumnDef } from "@tanstack/react-table";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { useContacts } from "../../api/hooks";
import type { Contact, Status } from "../../api/types";
import { PageTitle } from "../../components/layout/PageTitle";
import { DataTable, textSort } from "../../components/table/DataTable";
import { SearchBox, StatusTag } from "../../components/ui/bits";
import { DeleteDialog } from "../forms/DeleteDialog";
import { useForms } from "../forms/FormHost";
import { TableSkeleton } from "../organizations/OrganizationsPage";
import { LoadError, RowActions } from "../RowActions";

const STATUS_ORDER: Record<Status, number> = { lead: 0, qualified: 1, customer: 2 };

const columns: ColumnDef<Contact, unknown>[] = [
  {
    id: "name",
    header: "Name",
    accessorFn: (c) => c.name,
    sortingFn: textSort,
    cell: (c) => <span className="name">{String(c.getValue())}</span>,
    meta: { width: "19%" },
  },
  {
    id: "status",
    header: "Status",
    accessorFn: (c) => STATUS_ORDER[c.status],
    cell: (c) => <StatusTag status={c.row.original.status} />,
    meta: { width: "11%" },
  },
  {
    id: "organization",
    header: "Organization",
    accessorFn: (c) => c.organization_name ?? "",
    sortingFn: textSort,
    cell: (c) => String(c.getValue()) || <span className="muted">No organization</span>,
  },
  { id: "job_title", header: "Job title", accessorFn: (c) => c.job_title ?? "", sortingFn: textSort },
  { id: "email", header: "Email", accessorFn: (c) => c.email ?? "", sortingFn: textSort, meta: { width: "20%" } },
  {
    id: "phone",
    header: "Phone",
    accessorFn: (c) => c.phone ?? "",
    sortingFn: textSort,
    cell: (c) => <span className="mono">{String(c.getValue())}</span>,
    meta: { width: "13%" },
  },
];

const searchText = (c: Contact) =>
  `${c.name} ${c.organization_name ?? ""} ${c.job_title ?? ""} ${c.email ?? ""} ${c.phone ?? ""}`;

const FILTERS: Array<{ key: Status | "all"; label: string }> = [
  { key: "all", label: "All" },
  { key: "lead", label: "Lead" },
  { key: "qualified", label: "Qualified" },
  { key: "customer", label: "Customer" },
];

export function ContactsTable({ data, search }: { data: Contact[]; search: string }) {
  const navigate = useNavigate();
  const forms = useForms();
  const [status, setStatus] = useState<Status | "all">("all");
  const [deleting, setDeleting] = useState<Contact | null>(null);

  // Counts are for all contacts, whatever the search says (R4.4).
  const counts = useMemo(() => {
    const out: Record<string, number> = { all: data.length, lead: 0, qualified: 0, customer: 0 };
    for (const c of data) out[c.status] += 1;
    return out;
  }, [data]);
  const shown = useMemo(() => (status === "all" ? data : data.filter((c) => c.status === status)), [data, status]);

  return (
    <>
      <div className="chips" role="group" aria-label="Filter by status" style={{ marginBottom: 14 }}>
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            className="chip"
            aria-pressed={status === f.key}
            onClick={() => setStatus(f.key)}
          >
            {f.label} <b>{counts[f.key].toLocaleString("en-US")}</b>
          </button>
        ))}
      </div>
      <DataTable
        label="Contacts"
        data={shown}
        columns={columns}
        search={search}
        searchText={searchText}
        noun="contacts"
        emptyText={status === "all" ? "No contacts yet" : "No contacts with this status yet"}
        getRowId={(c) => String(c.id)}
        onRowClick={(c) => navigate(`/contacts/${c.id}`)}
        actions={(c) => (
          <RowActions name={c.name} onEdit={() => forms.openContact(c)} onDelete={() => setDeleting(c)} />
        )}
      />
      {deleting && <DeleteDialog kind="contacts" record={deleting} onClose={() => setDeleting(null)} />}
    </>
  );
}

export function ContactsPage() {
  const { data, isError } = useContacts();
  const [search, setSearch] = useState("");
  const forms = useForms();
  return (
    <>
      <PageTitle title="Contacts" count={data?.length}>
        <SearchBox label="Search contacts" placeholder="Search contacts" value={search} onChange={setSearch} />
        <button className="btn btn-primary" onClick={() => forms.openContact()}>
          <Plus className="ico" aria-hidden="true" />
          New contact
        </button>
      </PageTitle>
      {isError ? (
        <LoadError what="contacts" />
      ) : data ? (
        <ContactsTable data={data} search={search} />
      ) : (
        <TableSkeleton />
      )}
    </>
  );
}
