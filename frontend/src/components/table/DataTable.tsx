import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type Row,
  type SortingState,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useMemo, useRef, useState, type ReactNode } from "react";

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData, TValue> {
    num?: boolean;
    width?: string;
  }
}

/** Case-insensitive text sort. */
export function textSort<T>(a: Row<T>, b: Row<T>, columnId: string): number {
  return String(a.getValue(columnId) ?? "").localeCompare(String(b.getValue(columnId) ?? ""), "en", {
    sensitivity: "base",
  });
}

const VIRTUAL_FROM = 150;
const ROW_HEIGHT = 48;

export function DataTable<T>({
  label,
  data,
  columns,
  search,
  searchText,
  noun,
  getRowId,
  onRowClick,
  actions,
  emptyText,
}: {
  label: string;
  data: T[];
  columns: ColumnDef<T, unknown>[];
  search: string;
  /** The text a row is searched by, across its main columns. */
  searchText: (row: T) => string;
  /** Plural noun for the no-match message. */
  noun: string;
  getRowId: (row: T) => string;
  onRowClick: (row: T) => void;
  actions?: (row: T) => ReactNode;
  emptyText: string;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Rows are built once per data change; each keystroke only filters them (R4.6: instant at 5,000 rows).
  const index = useMemo(() => new Map(data.map((row) => [row, searchText(row).toLowerCase()])), [data, searchText]);
  const query = search.trim().toLowerCase();

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter: query },
    onSortingChange: setSorting,
    getRowId,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    // One check per row, against the row's whole search text, rather than one per column.
    getColumnCanGlobalFilter: (column) => column.getIndex() === 0,
    globalFilterFn: (row, _columnId, value: string) => index.get(row.original)?.includes(value) ?? false,
    sortDescFirst: false,
    enableSortingRemoval: true,
  });

  const rows = table.getRowModel().rows;
  const virtual = rows.length >= VIRTUAL_FROM;
  const virtualizer = useVirtualizer({
    count: virtual ? rows.length : 0,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 12,
  });

  const colCount = columns.length + (actions ? 1 : 0);
  let body: ReactNode;
  if (rows.length === 0) {
    body = (
      <tr>
        <td colSpan={colCount} className="empty">
          {query ? `No ${noun} match "${search.trim()}"` : emptyText}
        </td>
      </tr>
    );
  } else if (virtual) {
    const items = virtualizer.getVirtualItems();
    const top = items.length ? items[0].start : 0;
    const bottom = items.length ? virtualizer.getTotalSize() - items[items.length - 1].end : 0;
    body = (
      <>
        {top > 0 && <tr aria-hidden="true" style={{ height: top }} />}
        {items.map((item) => renderRow(rows[item.index]))}
        {bottom > 0 && <tr aria-hidden="true" style={{ height: bottom }} />}
      </>
    );
  } else {
    body = rows.map(renderRow);
  }

  function renderRow(row: Row<T>) {
    return (
      <tr key={row.id} onClick={() => onRowClick(row.original)}>
        {row.getVisibleCells().map((cell) => (
          <td key={cell.id} className={cell.column.columnDef.meta?.num ? "num mono" : undefined}>
            {flexRender(cell.column.columnDef.cell, cell.getContext())}
          </td>
        ))}
        {actions && (
          <td className="actions" onClick={(e) => e.stopPropagation()}>
            <span className="row-actions">{actions(row.original)}</span>
          </td>
        )}
      </tr>
    );
  }

  return (
    <div className="table-panel panel">
      <div className="table-scroll" ref={scrollRef}>
        <table className="dt" aria-label={label} aria-rowcount={rows.length}>
          <colgroup>
            {columns.map((c, i) => (
              <col key={i} style={{ width: c.meta?.width }} />
            ))}
            {actions && <col style={{ width: "96px" }} />}
          </colgroup>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      className={header.column.columnDef.meta?.num ? "num" : undefined}
                      aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : "none"}
                    >
                      <button type="button" onClick={header.column.getToggleSortingHandler()}>
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {sorted === "asc" && <ArrowUp className="ico" aria-hidden="true" style={{ width: 13 }} />}
                        {sorted === "desc" && <ArrowDown className="ico" aria-hidden="true" style={{ width: 13 }} />}
                      </button>
                    </th>
                  );
                })}
                {actions && (
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                )}
              </tr>
            ))}
          </thead>
          <tbody>{body}</tbody>
        </table>
      </div>
    </div>
  );
}
