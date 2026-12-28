import { memo } from 'react';
import { DndContext, DragEndEvent, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { restrictToParentElement, restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import type { Friends, ViewItem } from '../../../backend/src/types';
import { Face } from '../lib/Avatar';
import type { SlotEval } from '../lib/ui';

const key = (item: ViewItem) => `item-${item.id}`; // dnd-kit kan niet met id 0

/** Eén versleepbare rij */
export function RowCard({
  friends,
  playerId,
  index,
  dragging = false,
  draggable = false,
  evaluation
}: {
  friends: Friends;
  playerId: string;
  index: number;
  dragging?: boolean;
  draggable?: boolean;
  evaluation?: SlotEval;
}) {
  let tone = 'border-white/10 bg-[#181D2C]';
  if (dragging) tone = 'border-[#F2C94C] bg-[#21283D] shadow-xl shadow-black/50 scale-[1.02]';
  else if (evaluation === 'exact') tone = 'border-emerald-500/70 bg-emerald-950/35';
  else if (evaluation === 'near') tone = 'border-amber-400/70 bg-amber-950/30';
  else if (evaluation === 'miss') tone = 'border-white/10 bg-[#161A26] opacity-75';

  return (
    <div className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-2xl border transition-shadow duration-150 ${tone}`}>
      <div
        className={`w-7 h-7 rounded-xl flex items-center justify-center font-mono text-xs font-bold tabular-nums shrink-0 ${
          index === 0 ? 'bg-[#F2C94C] text-[#0A0C12]' : 'bg-white/6 text-[#E2DFD7]'
        }`}
      >
        {index + 1}
      </div>
      {draggable && <GripVertical className="w-4 h-4 text-[#7D859B] shrink-0" aria-hidden="true" />}
      <Face friends={friends} id={playerId} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="font-display font-semibold text-[15px] leading-tight text-[#F6F4EE] truncate">
          {friends[playerId]?.name ?? playerId}
        </div>
        {evaluation && (
          <div className="text-[11px] font-medium mt-0.5">
            {evaluation === 'exact' && <span className="text-emerald-400">Exact goed (+100)</span>}
            {evaluation === 'near' && <span className="text-amber-300">1 plek ernaast (+50)</span>}
            {evaluation === 'miss' && <span className="text-[#949BB0]">Mis (0)</span>}
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ item, index, friends, disabled }: { item: ViewItem; index: number; friends: Friends; disabled: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: key(item), disabled });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, touchAction: 'none' }}
      className={`relative select-none ${isDragging ? 'z-30' : ''} ${disabled ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'}`}
      {...attributes}
      {...listeners}
    >
      <RowCard friends={friends} playerId={item.playerId} index={index} dragging={isDragging} draggable={!disabled} />
    </li>
  );
}

export function ListLabels({ labels, count, children, hint }: { labels?: [string, string]; count: number; children: React.ReactNode; hint?: string }) {
  return (
    <div className="flex flex-col gap-1.5 select-none">
      <div className="flex items-center justify-between px-1 text-[11px] font-medium text-[#F2C94C] tracking-wide">
        <span>1 · {labels?.[0] ?? 'bovenaan'}</span>
        {hint && <span className="text-[#949BB0]">{hint}</span>}
      </div>
      {children}
      <div className="flex items-center justify-between px-1 text-[11px] font-medium text-[#949BB0]">
        <span>
          {count} · {labels?.[1] ?? 'onderaan'}
        </span>
      </div>
    </div>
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
          <ol className="flex flex-col gap-2 relative">
            {items.map((item, i) => (
              <Row key={key(item)} item={item} index={i} friends={friends} disabled={disabled} />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
    </ListLabels>
  );
}

// memo: de aftelling rendert het formulier 5×/s opnieuw; de lijst hoeft dan niet mee
export default memo(SortableList);
