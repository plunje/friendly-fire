// Eindstand: podium voor de top 3 en de rest in een lijst. Gelijke scores delen een trede.
import { Trophy } from 'lucide-react';
import type { HostView, StandingRow } from '../../../backend/src/types';
import { Face } from '../lib/Avatar';

function Step({ view, rows, place }: { view: HostView; rows: StandingRow[]; place: 1 | 2 | 3 }) {
  if (rows.length === 0) return <div />;
  const winner = place === 1;
  return (
    <div
      className={
        winner
          ? 'rounded-3xl bg-[#1E253A] border border-[#F2C94C]/70 p-5 flex flex-col items-center text-center gap-3 shadow-xl shadow-black/40'
          : 'rounded-2xl bg-[#161B2B] border border-white/12 p-4 flex flex-col items-center text-center gap-2.5'
      }
    >
      {winner ? (
        <div className="w-9 h-9 rounded-xl bg-[#F2C94C] text-[#0A0C12] flex items-center justify-center">
          <Trophy className="w-5 h-5" />
        </div>
      ) : (
        <span className={`font-mono text-xs font-bold ${place === 3 ? 'text-amber-400' : 'text-[#C7C3B8]'}`}>{place}e plaats</span>
      )}
      <div className="flex flex-wrap justify-center gap-2">
        {rows.map((r) => (
          <Face key={r.playerId} friends={view.friends} id={r.playerId} size={rows.length > 2 ? 'md' : winner && rows.length === 1 ? 'xl' : 'lg'} />
        ))}
      </div>
      <div className={winner ? `font-display font-extrabold ${rows.length > 2 ? 'text-lg' : 'text-2xl'} text-[#F2C94C]` : 'font-display font-bold text-lg text-[#F6F4EE]'}>
        {rows.map((r) => r.name).join(' & ')}
      </div>
      <div className={`font-mono font-bold tabular-nums ${winner ? 'text-lg text-[#F6F4EE]' : 'text-base text-[#C7C3B8]'}`}>{rows[0].total} pnt</div>
    </div>
  );
}

export default function FinalScreen({ view }: { view: HostView }) {
  const byRank = (rank: number) => view.standings.filter((r) => r.rank === rank);
  const rest = view.standings.filter((r) => r.rank > 3);
  return (
    <div className="flex-1 flex flex-col justify-between gap-4">
      <div className="text-center space-y-1">
        <div className="text-sm font-medium text-[#F2C94C]">Eindstand · Friendly Fire Oudejaarsavond</div>
        <h2 className="font-display text-4xl font-extrabold text-[#F6F4EE]">De winnaar van vanavond</h2>
      </div>

      <div className="grid grid-cols-3 gap-4 items-end max-w-3xl mx-auto w-full pt-2">
        <Step view={view} rows={byRank(2)} place={2} />
        <Step view={view} rows={byRank(1)} place={1} />
        <Step view={view} rows={byRank(3)} place={3} />
      </div>

      {rest.length > 0 && (
        <div className="grid grid-cols-5 gap-1.5 pt-2 border-t border-white/8">
          {rest.map((row) => (
            <div key={row.playerId} className="rounded-xl bg-[#131724] border border-white/6 px-3 py-1.5 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-[#949BB0] tabular-nums">{row.rank}.</span>
                <Face friends={view.friends} id={row.playerId} size="xs" className="!w-6 !h-6 !rounded-lg" />
                <span className="font-medium text-[#F6F4EE] truncate">{row.name}</span>
              </div>
              <span className="font-mono text-[#C7C3B8] tabular-nums">{row.total}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
