import { Plus } from "lucide-react";
import { useState } from "react";
import { useOrganizations } from "../../api/hooks";
import { PageTitle } from "../../components/layout/PageTitle";
import { SearchBox, Skeleton } from "../../components/ui/bits";
import { useForms } from "../forms/FormHost";
import { LoadError } from "../RowActions";
import { OrganizationsTable } from "./OrganizationsTable";

export function OrganizationsPage() {
  const { data, isError } = useOrganizations();
  const [search, setSearch] = useState("");
  const forms = useForms();
  return (
    <>
      <PageTitle title="Organizations" count={data?.length}>
        <SearchBox
          label="Search organizations"
          placeholder="Search organizations"
          value={search}
          onChange={setSearch}
        />
        <button className="btn btn-primary" onClick={() => forms.openOrganization()}>
          <Plus className="ico" aria-hidden="true" />
          New organization
        </button>
      </PageTitle>
      {isError ? (
        <LoadError what="organizations" />
      ) : data ? (
        <OrganizationsTable data={data} search={search} />
      ) : (
        <TableSkeleton />
      )}
    </>
  );
}

export function TableSkeleton() {
  return (
    <div className="panel" style={{ padding: 20, display: "grid", gap: 18 }} aria-label="Loading">
      {Array.from({ length: 8 }, (_, i) => (
        <Skeleton key={i} style={{ width: `${90 - (i % 3) * 12}%` }} />
      ))}
    </div>
  );
}
