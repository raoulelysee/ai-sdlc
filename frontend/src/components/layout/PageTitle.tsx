import type { ReactNode } from "react";

export function PageTitle({ title, count, children }: { title: string; count?: number; children?: ReactNode }) {
  return (
    <div className="title-row">
      <h1>{title}</h1>
      {count !== undefined && <span className="date mono">{count.toLocaleString("en-US")}</span>}
      {children && <div className="actions">{children}</div>}
    </div>
  );
}
