// Onthulling van laag naar hoog en de ronde-punten.
// Past altijd op één scherm, ook met 8 plekken en 16 spelers.
import { Fragment } from 'react';
import { Check, Crown, Eye, Minus, Plus } from 'lucide-react';
import type { Friends, HostView } from '../../../backend/src/types';
import { Face } from '../lib/Avatar';
import { evaluate, type SlotEval } from '../lib/ui';

type Reveal = NonNullable<HostView['reveal']>;

/** Goud, zilver, brons; daaronder rustig */
const PODIUM = [
  { card: 'bg-[#1E2235] border-[#F2C94C]/75 shadow-2xl shadow-[#F2C94C]/10', text: 'text-[#F2C94C]', badge: 'bg-[#F2C94C] text-[#0A0C12]', quote: 'border-[#F2C94C]/80' },
  { card: 'bg-[#181F31] border-slate-300/55 shadow-xl shadow-black/50', text: 'text-slate-200', badge: 'bg-slate-200 text-[#0A0C12]', quote: 'border-slate-300/65' },
  { card: 'bg-[#1B1D2D] border-amber-500/60 shadow-xl shadow-black/50', text: 'text-amber-400', badge: 'bg-amber-500 text-[#0A0C12]', quote: 'border-amber-500/70' }
];
const REST = { card: 'bg-[#151A2A] border-[#F2C94C]/35', text: 'text-[#F2C94C]', badge: 'bg-white/8 text-[#F6F4EE]', quote: 'border-[#F2C94C]/40' };
const podium = (idx: number) => PODIUM[idx] ?? REST;

export default function RevealScreen({ view, onNext }: { view: HostView; onNext: () => void }) {
  const r = view.reveal!;
  const n = r.places.length;
  const couples = r.target === 'couples';
  const scores = r.showScores && r.answers && r.correctOrder;

  return (
    <>
      <div className="space-y-0.5 shrink-0">
        <div className="text-sm font-medium text-[#F2C94C]">
          {couples && 'Stellenronde · '}
          {scores
            ? 'Ronde-punten'
            : `Onthulling van laag naar hoog · ${r.kind === 'fixed' ? 'Vaste volgorde' : 'Volgorde volgens de groep'}`}
        </div>
        <h2 className="font-display text-2xl font-extrabold text-[#F6F4EE] leading-tight">{r.text}</h2>
      </div>

      {n === 0 && (
        <div className="flex-1 flex items-center justify-center">
          <div className="rounded-2xl bg-[#151A2A] border border-white/10 p-6 text-center space-y-2 max-w-xl">
            <div className="font-display text-xl font-bold text-[#F6F4EE]">Niemand heeft geantwoord</div>
            <p className="text-sm text-[#949BB0]">Zonder antwoorden is er geen groepsvolgorde. Niemand krijgt punten voor deze vraag.</p>
          </div>
        </div>
      )}
      {n > 0 && !scores && <Places friends={view.friends} r={r} onNext={onNext} />}
      {scores && <Scores friends={view.friends} r={r} answers={r.answers!} correct={r.correctOrder!} />}
    </>
  );
}

function Places({ friends, r, onNext }: { friends: Friends; r: Reveal; onNext: () => void }) {
  const n = r.places.length;
  const couples = r.target === 'couples';
  // De plek waar de host nu is: met zinnen 2 stappen per plek, zonder 1
  const fromBottom = r.step === 0 ? -1 : Math.min(n - 1, r.hasQuips ? Math.floor((r.step - 1) / 2) : r.step - 1);
  const activeIdx = fromBottom >= 0 ? n - 1 - fromBottom : -1;
  const active = activeIdx >= 0 ? r.places[activeIdx] : null;
  const shownId = active?.playerId ?? null;
  const style = podium(activeIdx);
  const top3 = activeIdx < 3;
  const who = couples ? 'Welk stel hoort hierbij?' : 'Wie hoort hierbij?';
  const placeLabel = (idx: number) => (idx === 0 ? r.labels?.[0] : idx === n - 1 ? r.labels?.[1] : 'Middenmoot') ?? '';
  const heading = active && [n > 4 && top3 && 'Top 3', `Plek ${active.rank} van ${n}`, placeLabel(activeIdx)].filter(Boolean).join(' · ');
  // Eerst alleen de zin, groot over het hele scherm; de volgende stap laat zien wie het is
  const quote = active && !shownId ? active.quip : null;

  return (
    <div className="relative flex-1 min-h-0 flex flex-col">
      <div className={`flex-1 min-h-0 grid grid-cols-[1.05fr_0.95fr] gap-4 transition-opacity duration-200 ${quote ? 'opacity-25' : ''}`}>
        {active && shownId ? (
          <div
            key={`spotlight-${activeIdx}`}
            className={`animate-card-reveal rounded-3xl border px-6 py-4 flex flex-col items-center justify-center text-center gap-4 min-h-0 overflow-hidden ${style.card}`}
          >
            <div className={`text-sm font-mono font-semibold tracking-wide ${style.text}`}>{heading}</div>
            {active.quip && <p className="font-display text-xl font-semibold text-[#E2DFD7] leading-snug max-w-md">“{active.quip}”</p>}
            <div key={shownId} className="animate-avatar-in flex flex-col items-center gap-3">
              <div className="p-2 rounded-[28px] border border-white/20 shadow-2xl shadow-black/60" style={{ backgroundColor: friends[shownId]?.avatar.bgTone }}>
                <Face friends={friends} id={shownId} size={top3 ? '3xl' : '2xl'} />
              </div>
              <div className="flex items-center gap-2.5">
                {activeIdx === 0 && <Crown className="w-7 h-7 text-[#F2C94C]" />}
                <span className="font-display font-extrabold text-4xl text-[#F6F4EE] tracking-tight">{friends[shownId]?.name}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl bg-[#151A2A] border border-white/10 p-6 flex flex-col items-center justify-center text-center gap-5 min-h-0 overflow-hidden">
            <Face friends={friends} id={null} couple={couples} size="2xl" />
            {!active && (
              <div className="space-y-2 max-w-sm">
                <div className="font-display text-2xl font-extrabold text-[#F6F4EE]">De tijd zit erop!</div>
                <p className="text-base text-[#949BB0] leading-relaxed">
                  We tellen af van plek {n} naar 1.
                  {r.hasQuips && ` Eerst de omschrijving, daarna pas ${couples ? 'het stel' : 'wie het is'}.`}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Rechts: alle plekken */}
        <div className="flex flex-col justify-center min-h-0 gap-1.5">
          {r.places.map((p, idx) => {
            const shown = p.playerId !== null;
            return (
              <Fragment key={p.rank}>
                {idx === 3 && n > 4 && <div className="h-px bg-white/10 mx-2 my-0.5 shrink-0" />}
                <div
                  className={`flex-1 min-h-0 max-h-20 rounded-xl px-3 border flex items-center gap-3 overflow-hidden transition-colors ${
                    idx === activeIdx ? 'bg-[#1D2438] border-[#F2C94C]/70' : shown ? 'bg-[#141928] border-white/10' : 'bg-[#101420] border-white/5 opacity-60'
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-lg font-mono text-sm font-bold flex items-center justify-center shrink-0 tabular-nums ${
                      shown ? podium(idx).badge : REST.badge
                    }`}
                  >
                    {p.rank}
                  </div>
                  <Face friends={friends} id={p.playerId} size="sm" revealed={shown} couple={couples} />
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="flex items-center gap-1.5">
                      <span className="font-display font-bold text-base text-[#F6F4EE] truncate">{shown ? friends[p.playerId!]?.name : 'Nog geheim'}</span>
                      {idx === 0 && shown && <Crown className="w-4 h-4 text-[#F2C94C] shrink-0" />}
                    </div>
                    <div className="text-xs text-[#A5ACBF] truncate">{p.quip ?? (shown ? placeLabel(idx) : 'Nog niet onthuld')}</div>
                  </div>
                </div>
              </Fragment>
            );
          })}
        </div>
      </div>

      {quote && (
        <div key={`quote-${activeIdx}`} className="absolute inset-0 z-20 flex items-center justify-center rounded-3xl bg-[#0A0C12]/80 backdrop-blur-md p-4">
          <div
            className={`animate-card-reveal w-full h-full max-w-4xl rounded-3xl bg-[#141928]/95 border shadow-2xl shadow-black/70 px-12 py-6 flex flex-col items-center justify-center text-center gap-6 ${style.quote}`}
          >
            <div className={`text-base font-mono font-semibold tracking-wide ${style.text}`}>{heading}</div>
            {/* opmerkingen mogen lang zijn (280 tekens): dan een maat kleiner */}
            <p className={`font-display font-extrabold text-[#F6F4EE] leading-[1.16] tracking-tight max-w-3xl ${quote.length > 140 ? 'text-3xl' : 'text-[44px]'}`}>
              “{quote}”
            </p>
            <div className="flex flex-col items-center gap-3">
              <span className="font-display font-semibold text-lg text-[#A5ACBF]">{who}</span>
              <button
                type="button"
                onClick={onNext}
                className="px-6 py-3 rounded-2xl bg-[#F2C94C] hover:bg-[#F5D46B] active:scale-[0.98] text-[#0A0C12] font-display font-bold text-base flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-black/40"
              >
                <Eye className="w-5 h-5" />
                {couples ? 'Onthul stel' : 'Onthul avatar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const CHIP: Record<SlotEval, { icon: typeof Check; tone: string }> = {
  exact: { icon: Check, tone: 'bg-emerald-500/20 border-emerald-400/75 text-emerald-200' },
  near: { icon: Plus, tone: 'bg-amber-500/18 border-amber-400/75 border-dashed text-amber-200' },
  miss: { icon: Minus, tone: 'bg-[#0E121E] border-white/8 text-[#8089A0]' }
};

/** Korte aanduiding op een blokje: de naam van een speler, of de initialen van een stel ("M&A"); de legenda toont ze voluit */
function short(friends: Friends, id: string): string {
  const f = friends[id];
  if (!f?.members) return f?.name ?? id;
  return f.members.map((m) => friends[m]?.name[0] ?? '?').join('&');
}

function Scores({ friends, r, answers, correct }: { friends: Friends; r: Reveal; answers: NonNullable<Reveal['answers']>; correct: string[] }) {
  const couples = r.target === 'couples';
  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2">
      <div className="shrink-0 rounded-2xl bg-[#131827] border border-white/8 px-3 py-2 space-y-1.5">
        <div className="flex items-center justify-between text-xs text-[#949BB0]">
          <span>Juiste volgorde</span>
          <span className="flex items-center gap-4">
            <span className="flex items-center gap-1 text-emerald-400">
              <Check className="w-3.5 h-3.5" /> Exact +100
            </span>
            <span className="flex items-center gap-1 text-amber-300">
              <Plus className="w-3.5 h-3.5" /> 1 ernaast +50
            </span>
            <span className="flex items-center gap-1">
              <Minus className="w-3.5 h-3.5" /> Mis
            </span>
            <span>Plek + snelheid = totaal</span>
          </span>
        </div>
        <div className="flex justify-between gap-1.5">
          {correct.map((id, i) => (
            <span key={id} className={`flex items-baseline gap-1 whitespace-nowrap font-semibold text-[#F6F4EE] ${couples ? 'text-[13px]' : 'text-base'}`}>
              <span className="font-mono font-bold text-[#F2C94C] tabular-nums">{i + 1}</span>
              {friends[id]?.name}
            </span>
          ))}
        </div>
      </div>

      {/* 2 kolommen, bij 16 spelers 8 rijen; van boven naar beneden op score */}
      <div
        className="flex-1 min-h-0 grid grid-flow-col grid-cols-2 gap-x-3 gap-y-1.5"
        style={{ gridTemplateRows: `repeat(${Math.max(4, Math.ceil(answers.length / 2))}, minmax(0, 1fr))` }}
      >
        {[...answers]
          .sort((a, b) => b.total - a.total)
          .map((a) => {
            const evals = a.order ? evaluate(a.order, correct) : null;
            return (
              <div key={a.playerId} className="rounded-xl bg-[#141928] border border-white/8 px-2 flex items-center gap-2 min-w-0 overflow-hidden">
                <Face friends={friends} id={a.playerId} size="xs" />
                <div className="w-[62px] shrink-0 leading-tight">
                  <div className="font-display font-semibold text-[15px] text-[#F6F4EE] truncate">{friends[a.playerId]?.name}</div>
                  <div className="text-[11px] font-mono text-[#949BB0] tabular-nums">{a.seconds !== null ? `${a.seconds.toFixed(1)}s` : '–'}</div>
                </div>
                {a.order && evals ? (
                  <>
                    <div className="flex-1 min-w-0 grid gap-1" style={{ gridTemplateColumns: `repeat(${a.order.length}, minmax(0, 1fr))` }}>
                      {a.order.map((id, i) => {
                        const { icon: Icon, tone } = CHIP[evals[i]];
                        return (
                          <div key={id} title={friends[id]?.name} className={`rounded-md border py-1 flex flex-col items-center gap-0.5 leading-none ${tone}`}>
                            <span className={`font-semibold whitespace-nowrap tracking-tight ${couples ? 'text-xs' : 'text-[11px]'}`}>{short(friends, id)}</span>
                            <Icon className="w-3 h-3" aria-hidden="true" />
                          </div>
                        );
                      })}
                    </div>
                    <div className="w-[54px] shrink-0 text-right leading-tight font-mono tabular-nums">
                      <div className="font-bold text-base text-[#F2C94C]">+{a.total}</div>
                      <div className="text-[10px] text-[#949BB0]">
                        {a.positionPoints}+{a.speedBonus}
                      </div>
                    </div>
                  </>
                ) : (
                  <span className="flex-1 text-right font-mono text-xs text-[#7D859B]">Geen antwoord · 0 pnt</span>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
}
