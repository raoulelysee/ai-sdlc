import * as Popover from "@radix-ui/react-popover";
import { ChevronDown } from "lucide-react";
import { useId, useMemo, useState, type KeyboardEvent } from "react";

export interface PickerOption {
  id: number;
  label: string;
  hint?: string | null;
}

const MAX_SHOWN = 50;

/** A searchable dropdown (R5.3). Arrow keys move, Enter chooses, Escape closes. */
export function Picker({
  id,
  options,
  value,
  onChange,
  placeholder,
  noun,
  invalid,
  describedBy,
  allowNone = false,
  onBlur,
}: {
  id: string;
  options: PickerOption[];
  value: number | null | undefined;
  onChange: (value: number | null) => void;
  placeholder: string;
  /** Plural, for the empty message: No organizations match "xyz". */
  noun: string;
  invalid?: boolean;
  describedBy?: string;
  allowNone?: boolean;
  onBlur?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listId = useId();
  const selected = options.find((o) => o.id === value);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const found = q ? options.filter((o) => `${o.label} ${o.hint ?? ""}`.toLowerCase().includes(q)) : options;
    return found.slice(0, MAX_SHOWN);
  }, [options, query]);

  const rows: Array<PickerOption | null> = allowNone && !query ? [null, ...matches] : matches;

  function choose(option: PickerOption | null) {
    onChange(option ? option.id : null);
    setOpen(false);
    setQuery("");
    onBlur?.();
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, rows.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (rows.length > 0) choose(rows[Math.min(active, rows.length - 1)]);
    }
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setActive(0);
        if (!next) {
          setQuery("");
          onBlur?.();
        }
      }}
    >
      <Popover.Trigger asChild>
        <button
          id={id}
          type="button"
          className="input picker-button"
          role="combobox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-haspopup="listbox"
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
        >
          {selected ? <span>{selected.label}</span> : <span className="placeholder">{placeholder}</span>}
          <ChevronDown className="ico" aria-hidden="true" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="picker-pop" align="start" sideOffset={4}>
          <input
            className="input"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-label={`Search ${noun}`}
            placeholder={`Search ${noun}`}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
          />
          <ul className="picker-list" role="listbox" id={listId} aria-label={noun}>
            {rows.length === 0 && (
              <li className="none" role="presentation">
                No {noun} match "{query}"
              </li>
            )}
            {rows.map((option, i) => (
              <li
                key={option ? option.id : "none"}
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(option)}
                onKeyDown={(e) => e.key === "Enter" && choose(option)}
                tabIndex={-1}
              >
                {option ? (
                  <>
                    {option.label}
                    {option.hint && <span className="muted"> · {option.hint}</span>}
                  </>
                ) : (
                  <span className="muted">None</span>
                )}
              </li>
            ))}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
