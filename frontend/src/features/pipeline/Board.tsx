import {
  closestCorners,
  DndContext,
  pointerWithin,
  type CollisionDetection,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Plus } from "lucide-react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { memo, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import type { Deal, StageKey } from "../../api/types";
import { formatMoney } from "../../lib/money";
import { columns as toColumns, neighbours, type Totals } from "../../lib/pipeline";
import { STAGES, type Stage } from "../../lib/stages";
import { useForms } from "../forms/FormHost";
import { CardBody, cardClass } from "./Card";
import { useMoveDeal } from "./useMoveDeal";

type Columns = Record<StageKey, number[]>;
const COLUMN_PREFIX = "column:";
// Long columns mount only the cards in view (plus a few either side). dnd-kit re-renders every mounted
// card on each drag state change, so 2,000 mounted cards made a drop take over a second (STATUS, phase 5 spike).
const VIRTUAL_FROM = 40;
const CARD_SLOT = 120; // card (fixed 110px, every card the same size) plus the 10px gap below it

// A card under the mouse wins. In the gap between cards, the nearest card of the column under the mouse wins.
// Corners across the whole board only decide when the mouse is over no column (keyboard moves). Corners alone
// could pick a card of the column the card came from while the mouse was in another, so the card bounced
// between the two columns until React stopped it ("Maximum update depth exceeded") and the drop was lost.
const MEASURING = { droppable: { strategy: MeasuringStrategy.Always } };

const collisions: CollisionDetection = (args) => {
  const under = pointerWithin(args);
  const cardHit = under.find((c) => !String(c.id).startsWith(COLUMN_PREFIX));
  if (cardHit) return [cardHit];
  const columnHit = under.find((c) => String(c.id).startsWith(COLUMN_PREFIX));
  if (columnHit) {
    const stage = String(columnHit.id).slice(COLUMN_PREFIX.length);
    const inColumn = args.droppableContainers.filter((d) => d.data.current?.sortable?.containerId === stage);
    return inColumn.length ? closestCorners({ ...args, droppableContainers: inColumn }) : [columnHit];
  }
  // Mouse in the gap between two columns: no target, so the card stays where it is until the mouse enters a column.
  // (Corners here picked a card of one column, then, after the layout shifted, of the other, endlessly.)
  return args.pointerCoordinates ? [] : closestCorners(args);
};

const SortableCard = memo(function SortableCard({ deal, today }: { deal: Deal; today: string }) {
  const navigate = useNavigate();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: deal.id });
  return (
    <div
      ref={setNodeRef}
      className={cardClass(deal, today)}
      data-testid={`card-${deal.id}`}
      style={{ transform: CSS.Translate.toString(transform), transition, opacity: isDragging ? 0.35 : undefined }}
      {...attributes}
      {...listeners}
      role="button"
      tabIndex={0}
      aria-roledescription="deal card"
      aria-label={`${deal.name}, ${formatMoney(deal.value)}`}
      onClick={() => navigate(`/deals/${deal.id}`)}
      onKeyDown={(e) => {
        listeners?.onKeyDown?.(e);
        if (e.key === "Enter" && !e.defaultPrevented) navigate(`/deals/${deal.id}`);
      }}
    >
      <CardBody deal={deal} today={today} />
    </div>
  );
});

/** The cards a column mounts: all of them, or only those in view once the column is long. */
function useColumnRows(ids: number[]) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const virtual = ids.length >= VIRTUAL_FROM;
  const virtualizer = useVirtualizer({
    count: virtual ? ids.length : 0,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => CARD_SLOT,
    overscan: 6,
    getItemKey: (i) => ids[i],
  });
  const items = virtualizer.getVirtualItems();
  const rows = virtual
    ? items.map((item) => ({ id: ids[item.index], index: item.index }))
    : ids.map((id, index) => ({ id, index }));
  const top = virtual && items.length ? items[0].start : 0;
  const bottom = virtual && items.length ? virtualizer.getTotalSize() - items[items.length - 1].end : 0;
  return { scrollRef, virtual, virtualizer, rows, top, bottom };
}

function Column({
  stage,
  ids,
  byId,
  totals,
  maxOpenValue,
  today,
}: {
  stage: Stage;
  ids: number[];
  byId: Map<number, Deal>;
  totals: Totals;
  maxOpenValue: number;
  today: string;
}) {
  const forms = useForms();
  const { setNodeRef } = useDroppable({ id: `${COLUMN_PREFIX}${stage.key}` });
  const { scrollRef, virtual, virtualizer, rows, top, bottom } = useColumnRows(ids);
  return (
    <section
      className={`col${stage.open ? "" : " closed"}`}
      aria-label={stage.name}
      data-testid={`column-${stage.key}`}
    >
      {/* Header filled with the stage colour; every header has the same height (closed stages keep an empty bar slot). */}
      <div className={`ch panel ch-${stage.key}`}>
        <div className="n">
          <h2>{stage.name}</h2>
          <span className="c" aria-label={`${totals.count} deals`}>
            {totals.count}
          </span>
          <button
            className="plus"
            aria-label={`Add a deal at ${stage.name}`}
            onClick={() => forms.openDeal(undefined, { stage: stage.key })}
          >
            <Plus className="ico" aria-hidden="true" />
          </button>
        </div>
        <div className="v" data-testid={`value-${stage.key}`}>
          {formatMoney(totals.value)}
        </div>
        <div className="e">
          {stage.open ? (
            <>
              <b data-testid={`expected-${stage.key}`}>{formatMoney(totals.expected)}</b> expected
            </>
          ) : (
            "Closed, not in open totals"
          )}
        </div>
        <div className={`share${stage.open ? "" : " none"}`} aria-hidden="true">
          {stage.open && <div style={{ width: `${maxOpenValue ? (100 * totals.value) / maxOpenValue : 0}%` }} />}
        </div>
      </div>
      <SortableContext id={stage.key} items={ids} strategy={verticalListSortingStrategy}>
        <div
          className="cards"
          ref={(el) => {
            setNodeRef(el);
            scrollRef.current = el;
          }}
          role="list"
          aria-label={`${stage.name} deals`}
        >
          {top > 0 && <div aria-hidden="true" style={{ height: top, flex: "none" }} />}
          {rows.map(({ id, index }) => {
            const deal = byId.get(id);
            return deal ? (
              <div
                role="listitem"
                key={id}
                data-index={index}
                ref={virtual ? virtualizer.measureElement : undefined}
                className="slot"
              >
                <SortableCard deal={deal} today={today} />
              </div>
            ) : null;
          })}
          {bottom > 0 && <div aria-hidden="true" style={{ height: bottom, flex: "none" }} />}
          {ids.length === 0 && <p className="col-empty">{stage.open ? "No deals at this stage yet" : "None yet"}</p>}
        </div>
      </SortableContext>
    </section>
  );
}

/** Six columns; drag between and within them (R7.1-R7.4). `shown` is after quick filter and search. */
export function Board({
  deals,
  shown,
  totals,
  today,
}: {
  deals: Deal[];
  shown: Deal[];
  totals: Record<StageKey, Totals>;
  today: string;
}) {
  const move = useMoveDeal();
  const byId = useMemo(() => new Map(deals.map((d) => [d.id, d])), [deals]);
  const settled = useMemo(() => toColumns(shown), [shown]);
  const [dragging, setDragging] = useState<{ id: number; from: StageKey; columns: Columns } | null>(null);
  const cols = dragging?.columns ?? settled;
  const maxOpenValue = Math.max(...STAGES.filter((s) => s.open).map((s) => totals[s.key].value), 0);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const containerOf = (id: string | number, c: Columns): StageKey | null => {
    if (typeof id === "string" && id.startsWith(COLUMN_PREFIX)) return id.slice(COLUMN_PREFIX.length) as StageKey;
    return (Object.keys(c) as StageKey[]).find((k) => c[k].includes(Number(id))) ?? null;
  };

  function onDragStart(e: DragStartEvent) {
    const id = Number(e.active.id);
    setDragging({ id, from: byId.get(id)!.stage, columns: settled });
  }

  function onDragOver(e: DragOverEvent) {
    if (!dragging || !e.over) return;
    const c = dragging.columns;
    const from = containerOf(e.active.id, c);
    const to = containerOf(e.over.id, c);
    if (!from || !to || from === to) return;
    const id = dragging.id;
    const target = c[to];
    const overIndex = target.indexOf(Number(e.over.id));
    const index = overIndex >= 0 ? overIndex : target.length;
    setDragging({
      ...dragging,
      columns: {
        ...c,
        [from]: c[from].filter((x) => x !== id),
        [to]: [...target.slice(0, index), id, ...target.slice(index)],
      },
    });
  }

  function onDragEnd(e: DragEndEvent) {
    const state = dragging;
    setDragging(null);
    if (!state || !e.over) return;
    let c = state.columns;
    const to = containerOf(e.active.id, c)!;
    const overId = Number(e.over.id);
    if (containerOf(e.over.id, c) === to && c[to].includes(overId) && overId !== state.id) {
      const list = c[to];
      c = { ...c, [to]: arrayMove(list, list.indexOf(state.id), list.indexOf(overId)) };
    }
    const ids = c[to];
    if (to === state.from && JSON.stringify(ids) === JSON.stringify(settled[to])) return; // dropped where it was
    move.mutate({ id: state.id, stage: to, ...neighbours(ids, state.id) });
  }

  const active = dragging ? byId.get(dragging.id) : undefined;
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisions}
      // Re-measure while dragging: once a card joins another column the old positions are stale.
      measuring={MEASURING}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDragging(null)}
    >
      <div className="board">
        {STAGES.map((s) => (
          <Column
            key={s.key}
            stage={s}
            ids={cols[s.key]}
            byId={byId}
            totals={totals[s.key]}
            maxOpenValue={maxOpenValue}
            today={today}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>
        {active ? (
          <div className={`${cardClass(active, today)} lifted`}>
            <CardBody deal={active} today={today} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
