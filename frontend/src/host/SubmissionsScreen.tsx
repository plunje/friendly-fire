// Inzendingen van het vooraf ranken.
// Anoniem voor de organisatie: per vraag alles bij elkaar (wie hoe vaak, op welke plek, opmerkingen zonder naam);
// per deelnemer alleen hoeveel vragen ingevuld. Inhoud komt los op (GET /prerankings), nooit via de host-SSE.
import { useCallback, useEffect, useState } from 'react';
import { Download, EyeOff, RefreshCw } from 'lucide-react';
import type { HostView, PreRankExport } from '../../../backend/src/types';
import { Face } from '../lib/Avatar';

export default function SubmissionsScreen({ token, view }: { token: string; view: HostView }) {
  const [data, setData] = useState<PreRankExport | null>(null);
  const [failed, setFailed] = useState(false);
  const [qIdx, setQIdx] = useState(0);

  const load = useCallback(() => {
    fetch(`/api/host/${token}/prerankings`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: PreRankExport) => {
        setData(d);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, [token]);

  // opnieuw ophalen als de tellers veranderen (iemand vult een nieuwe vraag in)
  const counts = JSON.stringify(view.preRankCounts ?? {});
  useEffect(load, [load, counts]);

  const questions = (data?.questions ?? []).filter((q) => q.nr !== null);
  const q = questions[qIdx];
  const total = Object.values(view.preRankCounts ?? {}).reduce((a, b) => a + b, 0);
  const base = `/api/host/${token}`;
  const link =
    'px-3.5 py-2 rounded-xl bg-white/8 hover:bg-white/14 text-[#F6F4EE] text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap';

  return (
    <div className="flex-1 flex flex-col gap-5">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <div className="text-xs font-medium text-[#F2C94C] flex items-center gap-1.5">
            <EyeOff className="w-3.5 h-3.5" />
            Anoniem · per vraag bij elkaar opgeteld · {total} rankings
          </div>
          <h2 className="font-display text-2xl font-extrabold text-[#F6F4EE] mt-0.5">Vooraf-rankings</h2>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button type="button" onClick={load} className={link}>
            <RefreshCw className="w-3.5 h-3.5 text-[#F2C94C]" />
            Verversen
          </button>
          <a href={`${base}/prerankings-samenvatting.csv`} className={link}>
            <Download className="w-3.5 h-3.5 text-[#F2C94C]" />
            CSV (samenvatting)
          </a>
          <a href={`${base}/prerankings.csv`} className={link}>
            <Download className="w-3.5 h-3.5 text-[#F2C94C]" />
            CSV (alle inzendingen)
          </a>
          <a href={`${base}/prerankings?download=1`} className={link}>
            <Download className="w-3.5 h-3.5 text-[#F2C94C]" />
            JSON
          </a>
        </div>
      </div>

      {failed && <div className="text-sm text-rose-300">Ophalen lukte niet. Probeer Verversen.</div>}

      <div className="flex-1 grid grid-cols-[0.75fr_1.25fr] gap-5 items-start">
        <div className="space-y-2">
          <div className="text-xs text-[#949BB0]">Wie heeft al ingevuld (alleen hoeveel, niet wat)</div>
          <div className="grid grid-cols-2 gap-1.5">
            {view.players.map((p) => {
              const n = view.preRankCounts?.[p.id] ?? 0;
              return (
                <div key={p.id} className="rounded-xl px-3 py-1.5 border bg-[#141928] border-white/8 flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Face friends={view.friends} id={p.id} size="xs" />
                    <span className="font-display font-semibold text-sm text-[#F6F4EE] truncate">{p.name}</span>
                  </div>
                  <span className={`text-xs font-mono tabular-nums shrink-0 ${n > 0 ? 'text-emerald-400' : 'text-[#7D859B]'}`}>
                    {n}/{view.questionCount}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl bg-[#141928] border border-white/10 p-5 flex flex-col gap-4">
          <div className="flex items-center gap-1 flex-wrap">
            {questions.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setQIdx(idx)}
                title={`${item.submissions} inzendingen`}
                className={`h-8 px-2.5 rounded-lg font-mono text-xs font-bold cursor-pointer tabular-nums ${
                  idx === qIdx
                    ? 'bg-[#F2C94C] text-[#0A0C12]'
                    : item.submissions > 0
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-white/8 text-[#949BB0] hover:text-[#F6F4EE]'
                }`}
              >
                {item.nr} <span className="opacity-70">· {item.submissions}</span>
              </button>
            ))}
          </div>

          {q && (
            <div>
              <div className="text-xs text-[#949BB0]">
                Vraag {q.nr}
                {q.subtitle && ` · ${q.subtitle}`} · {q.submissions} {q.submissions === 1 ? 'inzending' : 'inzendingen'}
              </div>
              <div className="font-display font-bold text-lg text-[#F6F4EE]">{q.text}</div>
            </div>
          )}

          {q && q.summary.length > 0 ? (
            <div className="space-y-2">
              {q.summary.map((r) => (
                <div key={r.playerId} className="rounded-xl bg-[#181E30] border border-white/8 px-3 py-2 flex items-start gap-3">
                  <Face friends={view.friends} id={r.playerId} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-display font-semibold text-sm text-[#F6F4EE]">{view.friends[r.playerId]?.name ?? r.playerId}</span>
                      <span className="text-xs font-mono tabular-nums text-[#C7C3B8] shrink-0">
                        {r.count}× · gem. plek {r.avg.toFixed(1).replace('.', ',')} · plekken {r.places.join(', ')}
                      </span>
                    </div>
                    {r.notes.length > 0 && (
                      <ul className="mt-1 space-y-0.5">
                        {r.notes.map((n, i) => (
                          <li key={i} className="text-xs text-[#C7C3B8]">
                            “{n}”
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center text-center text-sm text-[#7D859B] px-4 py-8 border border-dashed border-white/10 rounded-2xl">
              Nog geen inzendingen voor deze vraag.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
