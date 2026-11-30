import type { ColumnDef } from "@tanstack/react-table";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { useDeals } from "../../api/hooks";
import type { Deal } from "../../api/types";
import { PageTitle } from "../../components/layout/PageTitle";
import { DataTable, textSort } from "../../components/table/DataTable";
import { LateTag, SearchBox, StageTag } from "../../components/ui/bits";
import { formatDate, isLate, localToday } from "../../lib/dates";
import { formatMoney } from "../../lib/money";
import { STAGE_KEYS } from "../../lib/stages";
import { DeleteDialog } from "../forms/DeleteDialog";
import { useForms } from "../forms/FormHost";
import { TableSkeleton } from "../organizations/OrganizationsPage";
import { LoadError, RowActions } from "../RowActions";

function dealColumns(today: string): ColumnDef<Deal, unknown>[] {
  return [
    {
      id: "name",
      header: "Name",
      accessorFn: (d) => d.name,
      sortingFn: textSort,
      cell: (c) => (
        <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
          <span className="name">{String(c.getValue())}</span>
          {isLate(c.row.original.stage, c.row.original.close_date, today) && <LateTag />}
        </span>
      ),
      meta: { width: "21%" },
    },
    {
      id: "organization",
      header: "Organization",
      accessorFn: (d) => d.organization_name ?? "",
      sortingFn: textSort,
      cell: (c) => String(c.getValue()) || <span className="muted">No organization</span>,
    },
    {
      id: "contact",
      header: "Main contact",
      accessorFn: (d) => d.contact_name ?? "",
      sortingFn: textSort,
      cell: (c) => String(c.getValue()) || <span className="muted">—</span>,
    },
    {
      id: "stage",
      header: "Stage",
      accessorFn: (d) => STAGE_KEYS.indexOf(d.stage),
      cell: (c) => <StageTag stage={c.row.original.stage} />,
      meta: { width: "10%" },
    },
    {
      id: "value",
      header: "Value",
      accessorFn: (d) => d.value,
      cell: (c) => formatMoney(Number(c.getValue())),
      meta: { num: true, width: "10%" },
    },
    {
      id: "probability",
      header: "Probability",
      accessorFn: (d) => d.probability,
      cell: (c) => `${String(c.getValue())}%`,
      meta: { num: true, width: "9%" },
    },
    {
      id: "expected",
      header: "Expected",
      accessorFn: (d) => d.expected,
      cell: (c) => formatMoney(Number(c.getValue())),
      meta: { num: true, width: "10%" },
    },
    {
      id: "close_date",
      header: "Close date",
      accessorFn: (d) => d.close_date ?? "",
      cell: (c) => {
        const d = c.row.original;
        const late = isLate(d.stage, d.close_date, today);
        return <span className={late ? "late-date" : undefined}>{formatDate(d.close_date)}</span>;
      },
      meta: { num: true, width: "11%" },
    },
  ];
}

const searchText = (d: Deal) => `${d.name} ${d.organization_name ?? ""} ${d.contact_name ?? ""} ${d.stage}`;

export function DealsTable({ data, search }: { data: Deal[]; search: string }) {
  const navigate = useNavigate();
  const forms = useForms();
  const [deleting, setDeleting] = useState<Deal | null>(null);
  const today = localToday();
  const columns = useMemo(() => dealColumns(today), [today]);
  return (
    <>
      <DataTable
        label="Deals"
        data={data}
        columns={columns}
        search={search}
        searchText={searchText}
        noun="deals"
        emptyText="No deals yet"
        getRowId={(d) => String(d.id)}
        onRowClick={(d) => navigate(`/deals/${d.id}`)}
        actions={(d) => <RowActions name={d.name} onEdit={() => forms.openDeal(d)} onDelete={() => setDeleting(d)} />}
      />
      {deleting && <DeleteDialog kind="deals" record={deleting} onClose={() => setDeleting(null)} />}
    </>
  );
}

export function DealsPage() {
  const { data, isError } = useDeals();
  const [search, setSearch] = useState("");
  const forms = useForms();
  // The table lists deals by name; the API sends them in board order.
  const sorted = useMemo(
    () => (data ? [...data].sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id) : undefined),
    [data],
  );
  return (
    <>
      <PageTitle title="Deals" count={data?.length}>
        <SearchBox label="Search deals" placeholder="Search deals" value={search} onChange={setSearch} />
        <button className="btn btn-primary" onClick={() => forms.openDeal()}>
          <Plus className="ico" aria-hidden="true" />
          New deal
        </button>
      </PageTitle>
      {isError ? <LoadError what="deals" /> : sorted ? <DealsTable data={sorted} search={search} /> : <TableSkeleton />}
    </>
  );
}
