import { Check } from 'lucide-react';
import type { HostView } from '../../../backend/src/types';
import { TimerBar, useCountdown } from '../lib/Countdown';
import { Face } from '../lib/Avatar';

export default function QuestionScreen({ view, clockOffset }: { view: HostView; clockOffset: number }) {
  const q = view.question!;
  const { left, fraction, urgent } = useCountdown(q.startedAt, q.deadline, clockOffset);
  const n = q.items.length;
  const answered = q.participants.filter((id) => q.answered.includes(id)).length;

  return (
    <>
      <div className="flex items-start justify-between gap-6">
        <div className="space-y-2 flex-1">
          <div className="text-sm font-medium text-[#F2C94C]">
            {q.kind === 'fixed' ? 'Vaste volgorde · Feitenvraag' : 'Groepsvolgorde · Gemiddelde van iedereen telt'}
          </div>
          <h2 className="font-display text-3xl lg:text-4xl font-extrabold text-[#F6F4EE] leading-tight">{q.text}</h2>
          {q.subtitle && <p className="text-sm text-[#A5ACBF]">{q.subtitle}</p>}
        </div>
        <div className="shrink-0 rounded-2xl bg-[#161B2B] border border-white/10 px-5 py-3 text-center min-w-[110px]">
          <div className="text-[11px] font-medium text-[#949BB0]">Tijd over</div>
          <div className={`font-mono text-4xl font-bold tabular-nums mt-0.5 ${urgent ? 'text-rose-400' : 'text-[#F2C94C]'}`}>{left}s</div>
        </div>
      </div>

      <TimerBar fraction={fraction} urgent={urgent} thick />

      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-[#949BB0]">
          <span>De {n} vrienden om te rangschikken (willekeurige volgorde)</span>
          {q.labels && (
            <span>
              1 = {q.labels[0]} · {n} = {q.labels[1]}
            </span>
          )}
        </div>
        <div className={`grid gap-3.5 ${n === 5 ? 'grid-cols-5' : 'grid-cols-4'}`}>
          {q.items.map((item) => (
            <div key={item.id} className="rounded-2xl bg-[#151A2A] border border-white/10 p-4 flex flex-col items-center text-center gap-3">
              <Face friends={view.friends} id={item.playerId} size="xl" />
              <div className="font-display font-bold text-lg text-[#F6F4EE]">{view.friends[item.playerId]?.name}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="pt-2 border-t border-white/8 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#949BB0]">Antwoorden binnengekomen (antwoorden blijven geheim)</span>
          <span className="font-mono font-semibold text-[#F6F4EE] tabular-nums">
            {answered} / {q.participants.length}
          </span>
        </div>
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
          {q.participants.map((id) => {
            const done = q.answered.includes(id);
            return (
              <div
                key={id}
                className={`rounded-xl px-2 py-1.5 border flex items-center gap-1.5 transition-colors ${
                  done ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300' : 'bg-[#131724] border-white/6 text-[#7D859B]'
                }`}
              >
                <Face friends={view.friends} id={id} size="xs" className="!w-5 !h-5 !rounded-md" />
                {done && <Check className="w-3.5 h-3.5 shrink-0" />}
                <span className="text-xs font-medium truncate">{view.friends[id]?.name}</span>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
