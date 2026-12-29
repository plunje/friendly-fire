// Tik op volgorde: de invoer tijdens het spel bij 5 opties of meer (anders SortableList), en bij het vooraf ranken van alle opties.
// De kaarten blijven op hun plek staan; tikken geeft het volgende nummer, nog eens tikken haalt het weg en de rest schuift op.
import { memo } from 'react';
import { RotateCcw, Undo2 } from 'lucide-react';
import type { Friends, ViewItem } from '../../../backend/src/types';
import { Face } from '../lib/Avatar';

function TapRanker({
  items,
  picked,
  friends,
  onChange,
  labels,
  disabled = false,
  dense = false
}: {
  /** vaste kaartvolgorde */
  items: ViewItem[];
  /** gekozen item-id's, plek 1 eerst */
  picked: number[];
  friends: Friends;
  onChange: (picked: number[]) => void;
  labels?: [string, string];
  disabled?: boolean;
  /** lagere kaarten, voor het vooraf ranken: daar staat meer boven en onder het raster */
  dense?: boolean;
}) {
  const n = items.length;
  const next = picked.length + 1;
  const [top, bottom] = labels ?? ['Het meest', 'Het minst'];
  const tap = (id: number) => onChange(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-1.5 select-none">
      <div className="h-7 flex items-center justify-between gap-2 px-0.5 text-xs leading-none shrink-0">
        <span className="truncate font-medium leading-5">
          {picked.length === n ? (
            <span className="text-emerald-400">
              {n}/{n} gekozen{!disabled && ' · tik om aan te passen'}
            </span>
          ) : (
            <span className="text-[#F2C94C]">
              Tik nummer {next}{' '}
              <span className="text-[#949BB0]">({next === 1 ? top : next === n ? bottom : `${picked.length}/${n} gekozen`})</span>
            </span>
          )}
        </span>
        {!disabled && picked.length > 0 && (
          <div className="flex items-center shrink-0 -mr-1">
            <button
              type="button"
              onClick={() => onChange(picked.slice(0, -1))}
              aria-label="Laatste keuze ongedaan maken"
              className="h-7 px-2 text-[#C7C3B8] flex items-center gap-1 cursor-pointer touch-manipulation"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Terug
            </button>
            <button
              type="button"
              onClick={() => onChange([])}
              aria-label="Alle keuzes wissen"
              className="h-7 px-2 text-[#949BB0] flex items-center gap-1 cursor-pointer touch-manipulation"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Wis
            </button>
          </div>
        )}
      </div>

      <div className={`flex-1 min-h-0 grid grid-cols-2 small:gap-1.5 ${dense ? 'gap-1.5' : 'gap-2'}`} style={{ gridTemplateRows: `repeat(${Math.ceil(n / 2)}, minmax(0, 1fr))` }}>
        {items.map((item) => {
          const idx = picked.indexOf(item.id);
          const chosen = idx !== -1;
          const first = idx === 0;
          const last = idx === n - 1;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => tap(item.id)}
              disabled={disabled}
              aria-pressed={chosen}
              className={`relative rounded-2xl border px-2 flex flex-col items-center justify-center text-center min-h-0 overflow-hidden touch-manipulation transition-colors small:gap-1 small:py-1 ${dense ? 'gap-0.5 py-1' : 'gap-1.5 py-2'} ${
                disabled ? 'cursor-default' : 'cursor-pointer active:scale-[0.97]'
              } ${first ? 'bg-[#21273C] border-[#F2C94C]' : chosen ? 'bg-[#1B2235] border-[#F2C94C]/55' : 'bg-[#151A2A] border-white/10'}`}
            >
              <span
                className={`absolute top-1.5 left-1.5 min-w-6 h-6 px-1 rounded-lg font-mono text-[13px] font-bold flex items-center justify-center tabular-nums leading-none ${
                  first ? 'bg-[#F2C94C] text-[#0A0C12]' : chosen ? 'bg-white/14 text-[#F6F4EE]' : 'border border-dashed border-white/20'
                }`}
              >
                {chosen && idx + 1}
              </span>
              {(first || last) && (
                <span className={`absolute top-2 right-2 text-[9px] font-medium leading-none ${first ? 'text-[#F2C94C]' : 'text-[#949BB0]'}`}>
                  {(first ? top : bottom).toLowerCase()}
                </span>
              )}
              <Face friends={friends} id={item.playerId} size={dense ? 'xs' : 'sm'} className={dense ? '' : 'small:scale-90'} />
              <span className="font-display font-semibold text-[#F6F4EE] leading-tight w-full text-[13.5px] small:text-[12.5px]">
                {friends[item.playerId]?.name ?? item.playerId}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between px-0.5 text-[10px] text-[#7D859B] leading-none shrink-0">
        <span>1 = {top}</span>
        <span>
          {n} = {bottom}
        </span>
      </div>
    </div>
  );
}

// memo: de aftelling rendert het formulier 5×/s opnieuw; de kaarten hoeven dan niet mee
export default memo(TapRanker);
