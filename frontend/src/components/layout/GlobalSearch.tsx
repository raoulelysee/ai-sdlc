import { useQuery } from "@tanstack/react-query";
import { Building2, DollarSign, Search, User } from "lucide-react";
import { useId, useMemo, useState, type KeyboardEvent } from "react";
import { useNavigate } from "react-router";
import { api } from "../../api/client";
import { keys } from "../../api/hooks";
import type { Contact, Deal, Organization } from "../../api/types";

interface Hit {
  key: string;
  label: string;
  hint: string;
  to: string;
  kind: "organization" | "contact" | "deal";
}

const ICONS = { organization: Building2, contact: User, deal: DollarSign };

/** Jump to any organization, contact or deal by name. Lists load the first time the box is used. */
export function GlobalSearch() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [used, setUsed] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();

  const orgs = useQuery({
    queryKey: keys.list("organizations"),
    queryFn: () => api<Organization[]>("GET", "/organizations"),
    enabled: used,
  });
  const contacts = useQuery({
    queryKey: keys.list("contacts"),
    queryFn: () => api<Contact[]>("GET", "/contacts"),
    enabled: used,
  });
  const deals = useQuery({ queryKey: keys.list("deals"), queryFn: () => api<Deal[]>("GET", "/deals"), enabled: used });

  const hits = useMemo<Hit[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const pick = <T,>(rows: T[] | undefined, name: (r: T) => string, make: (r: T) => Hit) =>
      (rows ?? [])
        .filter((r) => name(r).toLowerCase().includes(q))
        .slice(0, 4)
        .map(make);
    return [
      ...pick(
        orgs.data,
        (o) => o.name,
        (o) => ({
          key: `o${o.id}`,
          label: o.name,
          hint: o.industry ?? "Organization",
          to: `/organizations/${o.id}`,
          kind: "organization" as const,
        }),
      ),
      ...pick(
        contacts.data,
        (c) => c.name,
        (c) => ({
          key: `c${c.id}`,
          label: c.name,
          hint: c.organization_name ?? "Contact",
          to: `/contacts/${c.id}`,
          kind: "contact" as const,
        }),
      ),
      ...pick(
        deals.data,
        (d) => d.name,
        (d) => ({
          key: `d${d.id}`,
          label: d.name,
          hint: d.organization_name ?? "Deal",
          to: `/deals/${d.id}`,
          kind: "deal" as const,
        }),
      ),
    ];
  }, [query, orgs.data, contacts.data, deals.data]);

  function go(hit: Hit) {
    navigate(hit.to);
    setQuery("");
    setOpen(false);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, hits.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && hits[active]) {
      go(hits[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  const showList = open && query.trim().length > 0;
  return (
    <div style={{ position: "relative" }}>
      <label className="search">
        <Search className="ico" aria-hidden="true" />
        <span className="sr-only">Search everything</span>
        <input
          type="search"
          placeholder="Search"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          value={query}
          onFocus={() => {
            setUsed(true);
            setOpen(true);
          }}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
        />
      </label>
      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Search results"
          className="picker-pop picker-list"
          style={{ position: "absolute", top: 42, right: 0, width: 340, listStyle: "none" }}
        >
          {hits.length === 0 && (
            <li className="none" role="presentation">
              Nothing matches "{query.trim()}"
            </li>
          )}
          {hits.map((hit, i) => {
            const Icon = ICONS[hit.kind];
            return (
              <li
                key={hit.key}
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => go(hit)}
                onKeyDown={(e) => e.key === "Enter" && go(hit)}
                tabIndex={-1}
                style={{ display: "flex", gap: 8, alignItems: "center" }}
              >
                <Icon className="ico muted" aria-hidden="true" />
                <span>{hit.label}</span>
                <span className="muted" style={{ marginLeft: "auto", fontSize: 12 }}>
                  {hit.hint}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
