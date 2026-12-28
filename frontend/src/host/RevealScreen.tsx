// Onthulling van laag naar hoog en de ronde-punten; indeling: grote kaart + ladder.
import { Crown } from 'lucide-react';
import type { HostView } from '../../../backend/src/types';
import { Face } from '../lib/Avatar';
import { evaluate } from '../lib/ui';

export default function RevealScreen({ view }: { view: HostView }) {
  const r = view.reveal!;
  const n = r.places.length;

  // De plek waar de host nu is: met zinnen 2 stappen per plek, zonder 1
  const fromBottom = r.step === 0 ? -1 : Math.min(n - 1, r.hasQuips ? Math.floor((r.step - 1) / 2) : r.step - 1);
  const activeIdx = fromBottom >= 0 ? n - 1 - fromBottom : -1;
  const active = activeIdx >= 0 ? r.places[activeIdx] : null;
  const placeLabel = (idx: number) => (idx === 0 ? r.labels?.[0] : idx === n - 1 ? r.labels?.[1] : 'Middenmoot') ?? '';
  const shownId = active?.playerId ?? null;

  return (
    <>
      <div className="space-y-1">
        <div className="text-sm font-medium text-[#F2C94C]">
          {r.kind === 'fixed' ? 'Onthulling van laag naar hoog · Vaste volgorde' : 'Onthulling van laag naar hoog · Volgorde volgens de groep'}
        </div>
        <h2 className="font-display text-2xl lg:text-3xl font-extrabold text-[#F6F4EE]">{r.text}</h2>
      </div>

      {n === 0 && (
        <div className="flex-1 flex items-center justify-center">
          <div className="rounded-2xl bg-[#151A2A] border border-white/10 p-6 text-center space-y-2 max-w-xl">
            <div className="font-display text-xl font-bold text-[#F6F4EE]">Niemand heeft geantwoord</div>
            <p className="text-sm text-[#949BB0]">Zonder antwoorden is er geen groepsvolgorde. Niemand krijgt punten voor deze vraag.</p>
          </div>
        </div>
      )}

      {n > 0 && !r.showScores && (
        <div className="flex-1 grid grid-cols-[1.1fr_0.9fr] gap-5 items-stretch">
          {/* Links: grote kaart voor de plek die aan de beurt is */}
          {active ? (
            <div
              key={`spotlight-${activeIdx}`}
              className="animate-card-reveal rounded-3xl bg-[#161C2E] border border-[#F2C94C]/45 p-6 lg:p-7 flex flex-col items-center justify-center text-center gap-5"
            >
              <div className="text-xs font-mono font-semibold text-[#F2C94C] tracking-wide">
                Plek {active.rank} van {n}
                {placeLabel(activeIdx) && ` · ${placeLabel(activeIdx)}`}
              </div>
              {!shownId && active.quip ? (
                // Eerst alleen de grappige zin, groot in beeld; de avatar volgt pas bij de volgende stap
                <>
                  <p
                    key={`quip-${activeIdx}`}
                    className="animate-card-reveal font-display text-4xl lg:text-5xl font-extrabold text-[#F6F4EE] leading-tight tracking-tight max-w-xl"
                  >
                    “{active.quip}”
                  </p>
                  <span className="font-display font-bold text-xl text-[#949BB0]">Wie zou dit zijn?</span>
                </>
              ) : shownId ? (
                <>
                  {active.quip && (
                    <p className="font-display text-lg lg:text-xl font-semibold text-[#E2DFD7] leading-snug max-w-md">“{active.quip}”</p>
                  )}
                  <div key={shownId} className="animate-avatar-in flex flex-col items-center gap-3">
                    <div
                      className="p-2 rounded-[28px] border border-[#F2C94C]/50 shadow-2xl shadow-black/60"
                      style={{ backgroundColor: view.friends[shownId]?.avatar.bgTone }}
                    >
                      <Face friends={view.friends} id={shownId} size="3xl" />
                    </div>
                    <div className="flex items-center gap-2.5 pt-1">
                      {activeIdx === 0 && <Crown className="w-6 h-6 text-[#F2C94C]" />}
                      <span className="font-display font-extrabold text-3xl lg:text-4xl text-[#F6F4EE] tracking-tight">
                        {view.friends[shownId]?.name}
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {active.quip && (
                    <p className="font-display text-2xl lg:text-3xl font-bold text-[#E2DFD7] leading-snug max-w-lg">“{active.quip}”</p>
                  )}
                  <div className="flex flex-col items-center gap-3">
                    <div className="p-2 rounded-[28px] bg-[#111626] border border-white/12 shadow-xl shadow-black/50">
                      <Face friends={view.friends} id={null} size="3xl" />
                    </div>
                    <span className="font-display font-bold text-2xl text-[#949BB0] pt-1">Wie hoort hierbij?</span>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="rounded-3xl bg-[#151A2A] border border-white/10 p-8 flex flex-col items-center justify-center text-center gap-5">
              <Face friends={view.friends} id={null} size="3xl" />
              <div className="space-y-2 max-w-sm">
                <div className="font-display text-2xl font-extrabold text-[#F6F4EE]">De tijd zit erop!</div>
                <p className="text-sm text-[#949BB0] leading-relaxed">
                  We onthullen van laag naar hoog en beginnen bij plek {n}.{r.hasQuips ? ' Eerst de omschrijving, daarna pas de avatar.' : ''}
                </p>
              </div>
            </div>
          )}

          {/* Rechts: compacte ladder */}
          <div className="flex flex-col justify-center gap-2.5">
            {r.places.map((p, idx) => {
              const spotlight = idx === activeIdx;
              const shown = p.playerId !== null;
              return (
                <div
                  key={p.rank}
                  className={`rounded-2xl px-3.5 py-2.5 border flex items-center gap-3 transition-colors ${
                    spotlight ? 'bg-[#1D2438] border-[#F2C94C]/65' : shown ? 'bg-[#141928] border-white/10' : 'bg-[#101420] border-white/5 opacity-60'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-xl font-mono text-sm font-bold flex items-center justify-center shrink-0 tabular-nums ${
                      idx === 0 && shown ? 'bg-[#F2C94C] text-[#0A0C12]' : 'bg-white/8 text-[#F6F4EE]'
                    }`}
                  >
                    {p.rank}
                  </div>
                  <Face friends={view.friends} id={p.playerId} size="sm" revealed={shown} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-display font-bold text-sm text-[#F6F4EE] truncate">{shown ? view.friends[p.playerId!]?.name : 'Nog geheim'}</span>
                      {idx === 0 && shown && <Crown className="w-3.5 h-3.5 text-[#F2C94C] shrink-0" />}
                    </div>
                    <div className="text-xs text-[#A5ACBF] truncate">
                      {p.quip ?? (shown ? placeLabel(idx) : `Plek ${p.rank} · Nog niet onthuld`)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {n > 0 && r.showScores && r.answers && r.correctOrder && (
        <div className="flex-1 overflow-y-auto space-y-2">
          <div className="text-xs text-[#949BB0] flex items-center justify-between pb-1">
            <span>Scoreverdeling per speler (Groen = exact · Geel = 1 ernaast)</span>
            <span>Plek + Snelheid = Totaal</span>
          </div>
          <div className={`grid gap-2.5 ${r.answers.length > 10 ? 'grid-cols-3' : 'grid-cols-1 md:grid-cols-2'}`}>
            {[...r.answers]
              .sort((a, b) => b.total - a.total)
              .map((a) => {
                const evals = a.order ? evaluate(a.order, r.correctOrder!) : null;
                return (
                  <div key={a.playerId} className="rounded-xl bg-[#141928] border border-white/8 px-3.5 py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Face friends={view.friends} id={a.playerId} size="xs" />
                      <div className="min-w-0">
                        <div className="font-display font-semibold text-sm text-[#F6F4EE] truncate">{view.friends[a.playerId]?.name}</div>
                        <div className="text-[11px] font-mono text-[#949BB0] tabular-nums">
                          {a.seconds !== null ? `${a.seconds.toFixed(1)}s` : 'Geen antwoord'}
                        </div>
                      </div>
                    </div>
                    {a.order && evals ? (
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="flex items-center gap-1">
                          {a.order.map((pid, idx) => (
                            <div
                              key={pid}
                              title={view.friends[pid]?.name}
                              className={`rounded-lg ${evals[idx] === 'exact' ? 'ring-2 ring-emerald-400' : evals[idx] === 'near' ? 'ring-2 ring-amber-400' : 'opacity-40'}`}
                            >
                              <Face friends={view.friends} id={pid} size="xs" />
                            </div>
                          ))}
                        </div>
                        <div className="text-right min-w-[68px]">
                          <div className="font-mono font-bold text-sm text-[#F2C94C] tabular-nums">+{a.total}</div>
                          <div className="text-[10px] font-mono text-[#949BB0] tabular-nums">
                            {a.positionPoints}+{a.speedBonus}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <span className="font-mono text-xs text-[#7D859B]">0 pnt</span>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </>
  );
}
