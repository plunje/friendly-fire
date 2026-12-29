import { Check } from 'lucide-react';
import type { HostView } from '../../../backend/src/types';
import { TimerBar, useCountdown } from '../lib/Countdown';
import { Face } from '../lib/Avatar';

export default function QuestionScreen({ view, clockOffset }: { view: HostView; clockOffset: number }) {
  const q = view.question!;
  const { left, fraction, urgent } = useCountdown(q.startedAt, q.deadline, clockOffset);
  const n = q.items.length;
  const couples = q.target === 'couples';
  const answered = q.participants.filter((id) => q.answered.includes(id)).length;

  // 4 of 5: één rij; 6 t/m 8: twee gelijke rijen (3x2 of 4x2)
  const cols = n <= 5 ? n : Math.ceil(n / 2);

  return (
    <>
      <div className="flex items-start justify-between gap-6 shrink-0">
        <div className="space-y-1 flex-1">
          <div className="text-sm font-medium text-[#F2C94C]">
            {couples && 'Stellenronde · '}
            {q.kind === 'fixed' ? 'Vaste volgorde · Feitenvraag' : 'Groepsvolgorde · Gemiddelde van iedereen telt'}
          </div>
          <h2 className="font-display text-3xl font-extrabold text-[#F6F4EE] leading-tight">{q.text}</h2>
        </div>
        <div className="shrink-0 rounded-2xl bg-[#161B2B] border border-white/10 px-5 py-2 text-center min-w-[104px]">
          <div className="text-[11px] font-medium text-[#949BB0]">Tijd over</div>
          <div className={`font-mono text-4xl font-bold tabular-nums leading-tight ${urgent ? 'text-rose-400' : 'text-[#F2C94C]'}`}>{left}s</div>
        </div>
      </div>

      <div className="shrink-0">
        <TimerBar fraction={fraction} urgent={urgent} thick />
      </div>

      <div className="flex-1 min-h-0 flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs text-[#949BB0] shrink-0">
          <span>
            De {n} {couples ? 'stellen' : 'vrienden'} om te rangschikken (willekeurige volgorde)
          </span>
          {q.labels && (
            <span>
              1 = {q.labels[0]} · {n} = {q.labels[1]}
            </span>
          )}
        </div>
        <div className="flex-1 min-h-0 grid auto-rows-fr gap-2.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {q.items.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl bg-[#151A2A] border border-white/10 px-3 py-2 flex flex-col items-center justify-center text-center gap-2 min-h-0 overflow-hidden"
            >
              {/* een duo bestaat uit twee losse avatars van een maat kleiner */}
              <Face friends={view.friends} id={item.playerId} size={n <= (couples ? 4 : 5) ? '2xl' : couples ? 'xl' : 'lg'} />
              <div className={`font-display font-bold leading-tight text-[#F6F4EE] ${n <= 4 ? 'text-2xl' : 'text-xl'}`}>{view.friends[item.playerId]?.name}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="pt-2 border-t border-white/8 space-y-1.5 shrink-0">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#949BB0]">Antwoorden binnengekomen (antwoorden blijven geheim)</span>
          <span className="font-mono font-semibold text-[#F6F4EE] tabular-nums">
            {answered} / {q.participants.length}
          </span>
        </div>
        <div className="grid grid-cols-8 gap-1.5">
          {q.participants.map((id) => {
            const done = q.answered.includes(id);
            return (
              <div
                key={id}
                className={`rounded-xl px-2 py-1 border flex items-center gap-1.5 min-w-0 transition-colors ${
                  done ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300' : 'bg-[#131724] border-white/6 text-[#7D859B]'
                }`}
              >
                <Face friends={view.friends} id={id} size="xs" className="!w-5 !h-5 !rounded-md" />
                <span className="text-[13px] font-medium truncate flex-1">{view.friends[id]?.name}</span>
                {done && <Check className="w-3.5 h-3.5 shrink-0" />}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
