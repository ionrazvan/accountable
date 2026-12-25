import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
  type ClientRect,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type KeyboardCoordinateGetter,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Plus } from 'lucide-react';
import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useDeals, useMoveDeal, type Deal } from '../api';
import { columns, RECENT_DAYS, totals } from '../board';
import { LateBadge } from '../components/Badge';
import { DealForm } from '../components/DealForm';
import { Load, PageTitle } from '../components/PageState';
import { formatDate, isLate, money, today, wholeMoney } from '../format';
import { isOpen, STAGE_COLOR, STAGES, type Stage } from '../stages';

export function Pipeline() {
  const query = useDeals();
  const [adding, setAdding] = useState<Stage | null>(null);
  return (
    <div className="flex h-[calc(100vh-48px)] min-h-[560px] flex-col">
      <Load query={query}>{(deals) => <Board deals={deals} onAdd={setAdding} />}</Load>
      {adding && <DealForm stage={adding} onClose={() => setAdding(null)} />}
    </div>
  );
}

type Order = Record<Stage, number[]>;

const CARDS_AT_A_TIME = 12;

// What's under the pointer, so that an empty column or the space below the cards can be dropped on.
// With the keyboard there is no pointer, and the top of the moving card stands in for it.
const collisions: CollisionDetection = (args) => {
  const rect = args.collisionRect;
  const under = pointerWithin({
    ...args,
    pointerCoordinates: args.pointerCoordinates ?? {
      x: rect.left + rect.width / 2,
      y: rect.top + 10,
    },
  });
  // With the pointer between columns or off the board, the card stays where it is. Picking the
  // nearest card instead can flip it between two columns until React gives up.
  if (under.length === 0)
    return args.pointerCoordinates ? [{ id: args.active.id }] : closestCorners(args);
  const column = under.find(({ id }) => typeof id === 'string');
  const list = column && document.getElementById(`list-${column.id}`)?.getBoundingClientRect();
  const y = args.pointerCoordinates?.y;
  const outside =
    list && y !== undefined
      ? y < list.top
        ? 'above'
        : y > list.bottom
          ? 'below'
          : undefined
      : undefined;
  // On a column's heading or button, only the column counts: cards scrolled out of sight still
  // reach under them.
  if (column && outside) return [{ ...column, data: { ...column.data, outside } }];
  const cards = under.filter(({ id }) => typeof id === 'number');
  return cards.length ? cards : under;
};

/** Whether a dragged card is lower than the other cards drawn in its column. */
function isBelowCards(active: DragEndEvent['active'], ids: number[]) {
  const others = ids
    .filter((id) => id !== active.id)
    .map((id) => document.getElementById(`card-${id}`));
  const last = others
    .filter((card) => card !== null)
    .pop()
    ?.getBoundingClientRect();
  const top = active.rect.current.translated?.top;
  return !!last && top !== undefined && top > last.top + last.height / 2;
}

const columnOf = (order: Order, id: number | string) =>
  typeof id === 'string' ? (id as Stage) : STAGES.find((stage) => order[stage].includes(id))!;

// Left and right go to the next column, up and down to the next place in this one.
const ARROWS: Record<string, [across: number, down: number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** The column an arrow key leads to, and the card there to take the place of, if there is one. */
function nextPlace(order: Order, at: number | string, [across, down]: [number, number]) {
  const stage = columnOf(order, at);
  const index = typeof at === 'string' ? order[stage].length : order[stage].indexOf(at);
  const target = STAGES[STAGES.indexOf(stage) + across];
  if (!target) return;
  const cards = order[target];
  // Another column may not have drawn as far down as this one, so go no further than it surely has.
  const lowest = across ? Math.min(cards.length, CARDS_AT_A_TIME - 1) : cards.length - 1;
  const card = cards[Math.max(0, Math.min(index + down, lowest))];
  return { target, card, last: cards.at(-1) };
}

/** Where on the screen that place is, scrolling to it if needed. */
function coordinatesOf(
  { target, card, last }: { target: Stage; card?: number; last?: number },
  droppableRects: Map<UniqueIdentifier, ClientRect>,
) {
  if (card !== undefined) {
    const element = document.getElementById(`card-${card}`);
    element?.scrollIntoView({ block: 'nearest' });
    const rect = element?.getBoundingClientRect() ?? droppableRects.get(card);
    return rect && { x: rect.left, y: rect.top };
  }
  // Past the last card: the free space under it.
  const column = droppableRects.get(target);
  const above = last === undefined ? undefined : droppableRects.get(last);
  return (
    column && { x: column.left + 6, y: above ? above.top + above.height + 6 : column.top + 150 }
  );
}

function Board({ deals, onAdd }: { deals: Deal[]; onAdd: (stage: Stage) => void }) {
  const move = useMoveDeal();
  const day = today();
  const shown = useMemo(() => columns(deals, day), [deals, day]);
  const byId = useMemo(() => new Map(deals.map((deal) => [deal.id, deal])), [deals]);
  const saved = useMemo(
    () =>
      Object.fromEntries(STAGES.map((stage) => [stage, shown[stage].map((d) => d.id)])) as Order,
    [shown],
  );
  // The order while a card is in the air. It only counts for the deals it was made from, so it gives
  // way as soon as the moved deals arrive, without a flash of the old places.
  const [drag, setDrag] = useState<{ from: Deal[]; order: Order; active: number | null } | null>(
    null,
  );
  const current = drag && drag.from === deals ? drag : null;
  const order = current?.order ?? saved;
  const active = current?.active != null ? byId.get(current.active) : undefined;

  const latestOrder = useRef(order);
  useLayoutEffect(() => {
    latestOrder.current = order;
  });

  const keyboardMoves: KeyboardCoordinateGetter = (
    event,
    { context: { active, over, droppableRects } },
  ) => {
    const step = ARROWS[event.code];
    if (!step || !active) return;
    event.preventDefault();
    const next = nextPlace(latestOrder.current, over?.id ?? active.id, step);
    return next && coordinatesOf(next, droppableRects);
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    // Space picks a card up and drops it, which leaves Enter to open the deal.
    useSensor(KeyboardSensor, {
      coordinateGetter: keyboardMoves,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter', 'Tab'] },
    }),
  );

  function onDragOver({ active, over }: DragOverEvent) {
    if (!over) return;
    const id = active.id as number;
    const from = columnOf(order, id);
    const to = columnOf(order, over.id);
    if (from === to) return;
    const target = [...order[to]];
    // Over the column itself: the end of it, or of what's drawn of a long one.
    let index =
      typeof over.id === 'string'
        ? Math.min(target.length, CARDS_AT_A_TIME - 1)
        : target.indexOf(over.id as number);
    const below =
      active.rect.current.translated &&
      active.rect.current.translated.top > over.rect.top + over.rect.height / 2;
    if (typeof over.id === 'number' && below) index += 1;
    target.splice(index, 0, id);
    setDrag({
      from: deals,
      active: id,
      order: { ...order, [from]: order[from].filter((i) => i !== id), [to]: target },
    });
  }

  function onDragEnd({ active, over, collisions }: DragEndEvent) {
    const id = active.id as number;
    if (!over) return setDrag(null);
    const stage = columnOf(order, id);
    let cards = order[stage];
    const from = cards.indexOf(id);
    if (typeof over.id === 'number' && cards.includes(over.id))
      cards = arrayMove(cards, from, cards.indexOf(over.id));
    // No card is under the pointer. Below the cards or on the column's button means the end of the
    // column, and so does its heading for a card from another column.
    else if (over.id === stage) {
      const outside = collisions?.[0]?.data?.outside;
      const toEnd =
        outside === 'below' ||
        (outside === 'above' && byId.get(id)!.stage !== stage) ||
        isBelowCards(active, cards);
      if (toEnd) cards = arrayMove(cards, from, cards.length - 1);
    }
    const index = cards.indexOf(id);
    if (stage === byId.get(id)!.stage && saved[stage].indexOf(id) === index) return setDrag(null);
    setDrag({ from: deals, active: null, order: { ...order, [stage]: cards } });
    move({ id, stage, afterId: index > 0 ? cards[index - 1] : null });
  }

  const open = totals(deals.filter((deal) => isOpen(deal.stage)));
  const name = (id: number | string) =>
    typeof id === 'string' ? `the ${id} column` : (byId.get(id)?.name ?? '');
  const place = (id: number | string) => `${name(id)}, in ${columnOf(order, id)}`;

  return (
    <>
      <header className="mb-5 flex items-center gap-3.5">
        <div className="mr-auto">
          <PageTitle>Pipeline</PageTitle>
        </div>
        {(
          [
            ['Open pipeline', open.value],
            ['Expected revenue', open.expected],
          ] as const
        ).map(([label, cents]) => (
          <div
            key={label}
            className="flex items-baseline gap-3 rounded-[14px] bg-panel px-[18px] py-[9px]"
          >
            <span className="text-sm font-semibold">{label}</span>
            <b className="font-mono text-xl tracking-tighter">{wholeMoney(cents)}</b>
          </div>
        ))}
        <button
          type="button"
          className="btn btn-primary rounded-[14px] px-5 py-[13px]"
          onClick={() => onAdd('New')}
        >
          Add deal
        </button>
      </header>
      {deals.length === 0 && (
        <p className="mb-3 rounded-2xl bg-panel px-4 py-3 text-sm">
          No deals yet. Use "Add deal" to put your first one on the board.
        </p>
      )}
      <DndContext
        sensors={sensors}
        collisionDetection={collisions}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={() => setDrag(null)}
        onDragStart={({ active }) =>
          setDrag({ from: deals, order: saved, active: active.id as number })
        }
        accessibility={{
          screenReaderInstructions: {
            draggable:
              'Press space to pick up a deal, the arrow keys to move it, space to drop it and escape to put it back. Press enter to open it.',
          },
          announcements: {
            onDragStart: ({ active }) => `Picked up ${name(active.id)}.`,
            onDragOver: ({ over }) => (over ? `Over ${place(over.id)}.` : undefined),
            onDragEnd: ({ active, over }) =>
              over ? `Dropped ${name(active.id)}.` : `${name(active.id)} was put back.`,
            onDragCancel: ({ active }) => `${name(active.id)} was put back.`,
          },
        }}
      >
        <div className="grid min-h-0 flex-1 grid-cols-6 gap-2.5">
          {STAGES.map((stage) => (
            <Column
              key={stage}
              stage={stage}
              ids={order[stage]}
              byId={byId}
              total={totals(shown[stage])}
              onAdd={onAdd}
            />
          ))}
        </div>
        {/* The landing animation isn't CSS, so reduced motion has to switch it off here. */}
        <DragOverlay
          dropAnimation={
            window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? null : undefined
          }
        >
          {active && <CardFace deal={active} lifted />}
        </DragOverlay>
      </DndContext>
    </>
  );
}

interface ColumnProps {
  stage: Stage;
  ids: number[];
  byId: Map<number, Deal>;
  total: ReturnType<typeof totals>;
  onAdd: (stage: Stage) => void;
}

function Column({ stage, ids, byId, total, onAdd }: ColumnProps) {
  const { setNodeRef } = useDroppable({ id: stage });
  // A long column draws only its first cards, and more as it is scrolled, so that dragging stays quick.
  const [limit, setLimit] = useState(CARDS_AT_A_TIME);
  const drawn = useMemo(() => ids.slice(0, limit), [ids, limit]);
  const listRef = useRef<HTMLUListElement>(null);
  // Draw more when the end of what's drawn is near, or in view because the window is tall.
  const drawMore = useCallback(() => {
    const list = listRef.current!;
    if (list.scrollHeight - list.scrollTop - list.clientHeight < 400 && limit < ids.length)
      setLimit(limit + CARDS_AT_A_TIME);
  }, [limit, ids.length]);
  // Observing calls back at once, and again whenever the list changes size. A layout effect, because
  // useEffect would disconnect too late: the observer could fire once the list has left the page.
  useLayoutEffect(() => {
    const observer = new ResizeObserver(drawMore);
    observer.observe(listRef.current!);
    return () => observer.disconnect();
  }, [drawMore]);
  return (
    <section
      ref={setNodeRef}
      aria-label={stage}
      className="bg-column flex min-h-0 flex-col rounded-[20px] p-1.5"
    >
      <div className={`rounded-[15px] px-3.5 py-[13px] ${STAGE_COLOR[stage]}`}>
        <h2 className="flex justify-between font-bold">
          {stage}
          <span className="font-mono text-sm" aria-label={`${total.count} deals`}>
            {total.count}
          </span>
        </h2>
        <p className="mt-2.5 font-mono text-[21px] font-bold tracking-tighter">
          {wholeMoney(total.value)}
        </p>
        <p className="text-[13px] font-medium">{wholeMoney(total.expected)} expected</p>
        <p className="min-h-5 text-[13px] font-medium">
          {!isOpen(stage) && `Last ${RECENT_DAYS} days`}
        </p>
      </div>
      <SortableContext items={drawn} strategy={verticalListSortingStrategy}>
        <ul
          id={`list-${stage}`}
          ref={listRef}
          onScroll={drawMore}
          className="mt-1.5 flex min-h-16 flex-1 flex-col gap-1.5 overflow-y-auto rounded-[14px] [scrollbar-width:none]"
        >
          {drawn.map((id) => {
            const deal = byId.get(id);
            return deal && <Card key={id} deal={deal} />;
          })}
        </ul>
      </SortableContext>
      <button
        type="button"
        className="hover:bg-column-hover mt-1 flex items-center justify-center gap-1.5 rounded-xl py-2 text-sm font-semibold"
        aria-label={`Add deal to ${stage}`}
        onClick={() => onAdd(stage)}
      >
        <Plus size={15} aria-hidden /> Add deal
      </button>
    </section>
  );
}

const Card = memo(function Card({ deal }: { deal: Deal }) {
  const navigate = useNavigate();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: deal.id,
  });
  return (
    <li className="shrink-0">
      <div
        ref={setNodeRef}
        id={`card-${deal.id}`}
        style={{ transform: CSS.Translate.toString(transform), transition }}
        {...attributes}
        {...listeners}
        role="button"
        tabIndex={0}
        className="rounded-[14px] focus-visible:-outline-offset-3"
        onClick={() => navigate(`/deals/${deal.id}`)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !isDragging) navigate(`/deals/${deal.id}`);
          else listeners?.onKeyDown(event);
        }}
      >
        {/* While it's being dragged, its place shows as a gap. */}
        <div className={isDragging ? 'invisible' : ''}>
          <CardFace deal={deal} />
        </div>
      </div>
    </li>
  );
});

// Dragging redraws every card's wrapper; memo keeps their contents from being redrawn too.
const CardFace = memo(function CardFace({ deal, lifted }: { deal: Deal; lifted?: boolean }) {
  return (
    <article
      className={`rounded-[14px] bg-panel px-[13px] pt-[13px] pb-3 ${lifted ? 'rotate-2 cursor-grabbing shadow-xl' : ''}`}
    >
      <h3 className="text-[15px] leading-snug font-bold break-words">{deal.name}</h3>
      <p className="text-muted truncate text-[13px]">{deal.organization_name}</p>
      <p className="mt-3 flex items-center justify-between">
        <b className="font-mono tracking-tight">{money(deal.value_cents)}</b>
        <span className="bg-page rounded-md px-1.5 py-0.5 text-[13px] font-semibold">
          {deal.probability}%
        </span>
      </p>
      <p className="text-muted mt-[5px] flex min-h-5 items-center justify-between gap-1 whitespace-nowrap font-mono text-xs">
        {formatDate(deal.close_date)}
        {isLate(deal) && (
          <span className="font-sans">
            <LateBadge />
          </span>
        )}
      </p>
    </article>
  );
});
