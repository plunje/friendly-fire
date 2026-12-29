import type { HostView } from '../../../backend/src/types';
import { Face } from '../lib/Avatar';

export default function StandingsScreen({ view }: { view: HostView }) {
  return (
    <div className="flex-1 flex flex-col justify-between gap-4">
      <div>
        <div className="text-sm font-medium text-[#F2C94C]">
          {view.skipped ? 'Vraag overgeslagen · Geen punten toegekend' : `Stand na vraag ${view.questionNumber} van ${view.questionCount}`}
        </div>
        <h2 className="font-display text-3xl font-extrabold text-[#F6F4EE] mt-0.5">Tussenstand</h2>
      </div>

      <div className={`grid gap-x-3.5 ${view.standings.length > 10 ? 'grid-cols-2 gap-y-1.5' : 'grid-cols-1 md:grid-cols-2 gap-y-2.5'}`}>
        {view.standings.map((row) => {
          const leader = row.rank === 1;
          return (
            <div
              key={row.playerId}
              className={`rounded-2xl px-4 ${view.standings.length > 10 ? 'py-1' : 'py-3'} border flex items-center justify-between gap-3 ${leader ? 'bg-[#1D2337] border-[#F2C94C]/55' : 'bg-[#141928] border-white/8'}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-8 h-8 rounded-xl font-mono text-sm font-bold flex items-center justify-center shrink-0 tabular-nums ${
                    leader ? 'bg-[#F2C94C] text-[#0A0C12]' : 'bg-white/8 text-[#F6F4EE]'
                  }`}
                >
                  {row.rank}
                </div>
                <Face friends={view.friends} id={row.playerId} size="sm" />
                <div className="min-w-0">
                  <div className="font-display font-bold text-base text-[#F6F4EE] truncate">{row.name}</div>
                  {row.round > 0 && <div className="text-xs font-mono text-emerald-400 tabular-nums">+{row.round} deze ronde</div>}
                </div>
              </div>
              <div className="font-mono text-xl font-bold text-[#F6F4EE] tabular-nums shrink-0">{row.total}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
