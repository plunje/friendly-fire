// Sleeplijst: de invoer tijdens het spel bij weinig opties (anders TapRanker), en de rijen van het resultaat.
import { memo, type ReactNode } from 'react';
import { DndContext, DragEndEvent, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { restrictToParentElement, restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { CSS } from '@dnd-kit/utilities';
import { Check, GripVertical, Minus, Plus, type LucideIcon } from 'lucide-react';
import type { Friends, ViewItem } from '../../../backend/src/types';
import { Face } from '../lib/Avatar';
import type { SlotEval } from '../lib/ui';

const key = (item: ViewItem) => `item-${item.id}`; // dnd-kit kan niet met id 0

const EVAL: Record<SlotEval, { icon: LucideIcon; text: string; tone: string }> = {
  exact: { icon: Check, text: 'Goed +100', tone: 'text-emerald-400' },
  near: { icon: Plus, text: 'Bijna +50', tone: 'text-amber-300' },
  miss: { icon: Minus, text: 'Mis 0', tone: 'text-[#949BB0]' }
};

/** Eén rij; vult de hoogte die de lijst hem geeft */
function RowCard({
  friends,
  playerId,
  index,
  dragging = false,
  draggable = false,
  evaluation,
  roomy
}: {
  friends: Friends;
  playerId: string;
  index: number;
  dragging?: boolean;
  draggable?: boolean;
  evaluation?: SlotEval;
  /** weinig opties: grotere avatar en naam */
  roomy: boolean;
}) {
  let tone = 'border-white/10 bg-[#181D2C]';
  if (dragging) tone = 'border-[#F2C94C] bg-[#21283D] shadow-xl shadow-black/50 scale-[1.015]';
  else if (evaluation === 'exact') tone = 'border-emerald-500/75 bg-emerald-950/35';
  else if (evaluation === 'near') tone = 'border-amber-400/75 bg-amber-950/30';
  else if (evaluation === 'miss') tone = 'border-white/8 bg-[#151925] opacity-80';
  const ev = evaluation && EVAL[evaluation];

  return (
    <div className={`h-full flex items-center gap-2.5 small:gap-2 ${roomy ? 'px-3 rounded-2xl' : 'px-2 rounded-xl'} border transition-shadow duration-150 ${tone}`}>
      <div
        className={`w-6 h-6 small:w-5 small:h-5 rounded-lg flex items-center justify-center font-mono text-xs small:text-[11px] font-bold tabular-nums shrink-0 ${
          index === 0 ? 'bg-[#F2C94C] text-[#0A0C12]' : 'bg-white/8 text-[#E2DFD7]'
        }`}
      >
        {index + 1}
      </div>
      {draggable && <GripVertical className="w-4 h-4 text-[#7D859B] shrink-0" aria-hidden="true" />}
      <Face friends={friends} id={playerId} size={roomy ? 'sm' : 'xs'} className="small:scale-[0.88] origin-left" />
      <div
        className={`min-w-0 flex-1 font-display font-semibold leading-none text-[#F6F4EE] whitespace-nowrap ${roomy ? 'text-base small:text-sm' : 'text-sm small:text-[13px]'}`}
      >
        {friends[playerId]?.name ?? playerId}
      </div>
      {ev && (
        <span className={`shrink-0 flex items-center gap-0.5 font-mono font-semibold text-[11px] tabular-nums whitespace-nowrap ${ev.tone}`}>
          <ev.icon className="w-3.5 h-3.5" aria-hidden="true" />
          {ev.text}
        </span>
      )}
    </div>
  );
}

/** Rijen verdelen de beschikbare hoogte, zodat 8 rijen zonder scrollen passen en 6 rijen niet te groot worden */
const LIST = 'relative flex-1 min-h-0 flex flex-col justify-center gap-1.5 small:gap-1';
const row = (count: number) => `flex-1 min-h-0 ${isRoomy(count) ? 'max-h-[76px]' : 'max-h-14'}`;
const isRoomy = (count: number) => count <= 5;

function Row({ item, index, count, friends, disabled }: { item: ViewItem; index: number; count: number; friends: Friends; disabled: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: key(item), disabled });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, touchAction: 'none' }}
      className={`${row(count)} relative select-none ${isDragging ? 'z-30' : ''} ${disabled ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'}`}
      {...attributes}
      {...listeners}
    >
      <RowCard friends={friends} playerId={item.playerId} index={index} dragging={isDragging} draggable={!disabled} roomy={isRoomy(count)} />
    </li>
  );
}

function ListLabels({ labels, count, children, hint }: { labels?: [string, string]; count: number; children: ReactNode; hint?: string }) {
  return (
    <div className="flex-1 min-h-0 flex flex-col gap-1 select-none">
      <div className="flex items-center justify-between px-0.5 text-[11px] font-medium leading-none shrink-0">
        <span className="text-[#F2C94C]">1 · {labels?.[0] ?? 'bovenaan'}</span>
        {hint && <span className="text-[#949BB0]">{hint}</span>}
      </div>
      {children}
      <div className="px-0.5 text-[10px] font-medium leading-none text-[#7D859B] shrink-0">
        {count} · {labels?.[1] ?? 'onderaan'}
      </div>
    </div>
  );
}

/** De eigen volgorde na afloop, per rij goed, één ernaast of mis */
export function ResultList({ order, evals, friends, labels }: { order: string[]; evals: SlotEval[]; friends: Friends; labels?: [string, string] }) {
  return (
    <ListLabels labels={labels} count={order.length}>
      <ol className={LIST}>
        {order.map((id, i) => (
          <li key={id} className={row(order.length)}>
            <RowCard friends={friends} playerId={id} index={i} evaluation={evals[i]} roomy={isRoomy(order.length)} />
          </li>
        ))}
      </ol>
    </ListLabels>
  );
}

function SortableList({
  items,
  friends,
  onChange,
  disabled = false,
  labels
}: {
  items: ViewItem[];
  friends: Friends;
  onChange: (items: ViewItem[]) => void;
  disabled?: boolean;
  labels?: [string, string];
}) {
  // Eén sensor voor muis en vinger: slepen begint na 4 px beweging, zonder wachttijd.
  // De lijst scrollt nooit (touch-action: none op de rijen), dus er is geen conflict met scrollen.
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = items.findIndex((i) => key(i) === e.active.id);
    const to = items.findIndex((i) => key(i) === e.over!.id);
    onChange(arrayMove(items, from, to));
  };

  return (
    <ListLabels labels={labels} count={items.length} hint={disabled ? undefined : 'Sleep om te ordenen'}>
      <DndContext sensors={sensors} collisionDetection={closestCenter} modifiers={[restrictToVerticalAxis, restrictToParentElement]} onDragEnd={onDragEnd}>
        <SortableContext items={items.map(key)} strategy={verticalListSortingStrategy}>
          <ol className={LIST}>
            {items.map((item, i) => (
              <Row key={key(item)} item={item} index={i} count={items.length} friends={friends} disabled={disabled} />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
    </ListLabels>
  );
}

// memo: de aftelling rendert het formulier 5×/s opnieuw; de lijst hoeft dan niet mee
export default memo(SortableList);
