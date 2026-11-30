import type { ColumnDef } from "@tanstack/react-table";
import { useState } from "react";
import { useNavigate } from "react-router";
import type { Organization } from "../../api/types";
import { DataTable, textSort } from "../../components/table/DataTable";
import { formatMoney } from "../../lib/money";
import { DeleteDialog } from "../forms/DeleteDialog";
import { useForms } from "../forms/FormHost";
import { RowActions } from "../RowActions";

const columns: ColumnDef<Organization, unknown>[] = [
  {
    id: "name",
    header: "Name",
    accessorFn: (o) => o.name,
    sortingFn: textSort,
    cell: (c) => <span className="name">{String(c.getValue())}</span>,
    meta: { width: "24%" },
  },
  { id: "industry", header: "Industry", accessorFn: (o) => o.industry ?? "", sortingFn: textSort },
  {
    id: "website",
    header: "Website",
    accessorFn: (o) => o.website ?? "",
    sortingFn: textSort,
    cell: (c) => String(c.getValue()) || <span className="muted">—</span>,
  },
  { id: "contacts", header: "Contacts", accessorFn: (o) => o.contacts_count, meta: { num: true, width: "10%" } },
  { id: "open_deals", header: "Open deals", accessorFn: (o) => o.open_deals_count, meta: { num: true, width: "11%" } },
  {
    id: "open_value",
    header: "Open pipeline",
    accessorFn: (o) => o.open_value,
    cell: (c) => formatMoney(Number(c.getValue())),
    meta: { num: true, width: "14%" },
  },
];

const searchText = (o: Organization) => `${o.name} ${o.industry ?? ""} ${o.website ?? ""}`;

export function OrganizationsTable({ data, search }: { data: Organization[]; search: string }) {
  const navigate = useNavigate();
  const forms = useForms();
  const [deleting, setDeleting] = useState<Organization | null>(null);
  return (
    <>
      <DataTable
        label="Organizations"
        data={data}
        columns={columns}
        search={search}
        searchText={searchText}
        noun="organizations"
        emptyText="No organizations yet"
        getRowId={(o) => String(o.id)}
        onRowClick={(o) => navigate(`/organizations/${o.id}`)}
        actions={(o) => (
          <RowActions name={o.name} onEdit={() => forms.openOrganization(o)} onDelete={() => setDeleting(o)} />
        )}
      />
      {deleting && <DeleteDialog kind="organizations" record={deleting} onClose={() => setDeleting(null)} />}
    </>
  );
}
