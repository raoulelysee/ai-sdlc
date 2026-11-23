import { Search } from "lucide-react";
import type { CSSProperties } from "react";
import type { StageKey, Status } from "../../api/types";
import { stage } from "../../lib/stages";

export function SearchBox({
  value,
  onChange,
  label,
  placeholder = "Search",
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
}) {
  return (
    <label className="search">
      <Search className="ico" aria-hidden="true" />
      <span className="sr-only">{label}</span>
      <input type="search" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

const STATUS_LABEL: Record<Status, string> = { lead: "Lead", qualified: "Qualified", customer: "Customer" };

export function StatusTag({ status }: { status: Status }) {
  return <span className={`tag tag-${status}`}>{STATUS_LABEL[status]}</span>;
}

export function statusLabel(status: Status) {
  return STATUS_LABEL[status];
}

export function StageTag({ stage: key }: { stage: StageKey }) {
  return <span className={`tag stage-${key}`}>{stage(key).name}</span>;
}

export function LateTag() {
  return <span className="tag tag-late">Late</span>;
}

export function Skeleton({ style }: { style?: CSSProperties }) {
  return <div className="skeleton" aria-hidden="true" style={{ height: 14, ...style }} />;
}

export function plural(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}
