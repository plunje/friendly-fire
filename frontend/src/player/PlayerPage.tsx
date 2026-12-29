// Telefoon van een speler.
import { useEffect, useState, type ReactNode } from 'react';
import { Check, Clock, EyeOff, Hourglass, ListOrdered, Sparkles, Trophy } from 'lucide-react';
import type { PlayerView, ViewItem } from '../../../backend/src/types';
import { post, useView } from '../lib/useView';
import { TimerBar, useCountdown } from '../lib/Countdown';
import { ConnectionBanner, InvalidLink, Loading, evaluate } from '../lib/ui';
import { Avatar, Face } from '../lib/Avatar';
import SortableList, { ResultList } from './SortableList';
import TapRanker from './TapRanker';
import PreRankAll, { isComplete } from './PreRankAll';
import PreRankSelect from './PreRankSelect';

type Question = NonNullable<PlayerView['question']>;

function Header({ view, compact }: { view: PlayerView; compact: boolean }) {
  const { me } = view;
  return (
    <div
      className={`shrink-0 border-b border-white/8 flex items-center justify-between bg-[#111524] ${
        compact ? 'px-3 pt-[max(env(safe-area-inset-top),0.375rem)] pb-1.5' : 'px-5 pt-[max(env(safe-area-inset-top),0.75rem)] pb-2.5'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <Avatar avatar={me.avatar} name={me.name} id={me.id} size="xs" className={compact ? '!w-7 !h-7 !rounded-xl' : ''} />
        <div className="min-w-0">
          <div className="font-display font-semibold text-sm text-[#F6F4EE] truncate">{me.name}</div>
          {me.tagline && !compact && <div className="text-[11px] text-[#949BB0] truncate">{me.tagline}</div>}
        </div>
      </div>
      <div className="text-right shrink-0">
        {view.phase === 'teaser' ? (
          <span className="text-[11px] font-medium text-[#F2C94C]">31 dec</span>
        ) : (
          <div className="text-xs font-mono tabular-nums text-[#F6F4EE]">
            {view.myTotal} <span className="text-[#949BB0]">pnt</span>
          </div>
        )}
      </div>
    </div>
  );
}

function Teaser({ view, onPrepare }: { view: PlayerView; onPrepare: () => void }) {
  const { me } = view;
  const questions = view.preRank?.questions ?? [];
  const all = view.preRank?.mode === 'all';
  const saved = questions.filter((q) => {
    const order = view.preRank?.mine[q.id]?.order;
    return all ? isComplete(q, order) : Boolean(order);
  }).length;
  return (
    <div className="flex-1 flex flex-col justify-between py-3 text-center">
      <div className="space-y-2.5">
        <div className="text-xs font-medium tracking-wide text-[#F2C94C]">Oudejaarsavond · Persoonlijke link</div>
        <h2 className="font-display text-2xl font-bold text-[#F6F4EE] leading-tight">Hoi {me.name}, we spelen Friendly Fire!</h2>
        <p className="text-sm text-[#A5ACBF] leading-relaxed max-w-[300px] mx-auto">
          Op oudejaarsavond raden we hoe de groep over elkaar denkt. Zet alvast per vraag {all ? 'alle' : 'minstens 3'} vrienden
          (of stellen) in volgorde, liefst met een prikkelende opmerking. Die gebruiken we op de avond zelf, zonder jouw naam.
        </p>
      </div>
      <div className="my-4 flex flex-col items-center gap-2.5">
        <div className="p-2 rounded-3xl bg-[#161B2B] border border-white/10">
          <Avatar avatar={me.avatar} name={me.name} id={me.id} size="xl" />
        </div>
        <div className="text-xs text-[#949BB0]">
          {saved} van {questions.length} rankings opgeslagen
        </div>
      </div>
      <div className="space-y-2.5">
        {questions.length > 0 && (
          <button
            type="button"
            onClick={onPrepare}
            className="w-full min-h-[48px] rounded-2xl bg-[#F2C94C] hover:bg-[#F5D46B] active:scale-[0.98] text-[#0A0C12] font-display font-bold text-base flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <ListOrdered className="w-4 h-4" />
            {saved > 0 ? 'Bewerk jouw rankings' : 'Maak alvast je ranking'}
          </button>
        )}
        <div className="rounded-2xl bg-[#141826] border border-white/8 px-4 py-3 text-left flex items-start gap-2.5">
          <EyeOff className="w-4 h-4 text-[#F2C94C] shrink-0 mt-0.5" />
          <p className="text-xs text-[#A5ACBF] leading-relaxed">
            <span className="font-semibold text-[#F6F4EE]">Anoniem.</span> De organisatie ziet alleen per vraag alles bij elkaar
            opgeteld, niet wat jij hebt ingevuld.
          </p>
        </div>
        <p className="text-[11px] text-[#7D859B]">Aanpassen kan via deze link, tot de avond begint.</p>
      </div>
    </div>
  );
}

function Lobby({ view }: { view: PlayerView }) {
  const { me } = view;
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center px-2 py-6 gap-5">
      <Avatar avatar={me.avatar} name={me.name} id={me.id} size="xl" />
      <div className="space-y-2">
        <div className="text-xs font-medium text-[#F2C94C]">Ingelogd als {me.name}</div>
        <h2 className="font-display text-2xl font-bold text-[#F6F4EE]">Kijk naar het scherm</h2>
        <p className="text-sm text-[#949BB0] max-w-[260px] mx-auto">Je bent binnen. Wacht tot de presentator de eerste vraag start.</p>
      </div>
      <div className="w-full rounded-2xl bg-[#151A2A] border border-white/8 p-3.5 text-xs text-[#A5ACBF]">
        Tip: {view.input === 'drag' ? 'sleep de vrienden of stellen straks snel in' : 'tik de vrienden of stellen straks snel aan in'} de juiste volgorde en druk op Bevestig voor snelheidsbonus.
      </div>
    </div>
  );
}

function QuestionHeader({ view, q, clockOffset }: { view: PlayerView; q: Question; clockOffset: number }) {
  const { left, fraction, urgent } = useCountdown(q.startedAt, q.deadline, clockOffset);
  return (
    <div className="space-y-1.5 shrink-0">
      <div className="flex items-center justify-between text-xs leading-none">
        <span className="text-[#949BB0] font-medium">
          Vraag {view.questionNumber} van {view.questionCount} · {q.target === 'couples' && 'Stellen · '}
          {q.kind === 'fixed' ? 'Feit' : 'Groep'}
        </span>
        <span className={`font-mono font-bold tabular-nums flex items-center gap-1 ${urgent ? 'text-rose-400' : 'text-[#F2C94C]'}`}>
          <Clock className="w-3.5 h-3.5" />
          {left}s
        </span>
      </div>
      <TimerBar fraction={fraction} urgent={urgent} />
      <h2 className="font-display text-[15px] small:text-[13px] font-bold text-[#F6F4EE] leading-tight">{q.text}</h2>
    </div>
  );
}

function AnswerForm({ token, view, q, clockOffset }: { token: string; view: PlayerView; q: Question; clockOffset: number }) {
  const drag = view.input === 'drag';
  const [items, setItems] = useState<ViewItem[]>(q.items); // slepen: de volgorde zelf
  const [picked, setPicked] = useState<number[]>([]); // tikken: gekozen id's
  const [cards] = useState(q.items); // vaste kaarten, ook als er een nieuwe view binnenkomt
  const missing = drag ? 0 : cards.length - picked.length;
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { left } = useCountdown(q.startedAt, q.deadline, clockOffset);
  const timeUp = left === 0;

  const submit = async () => {
    setSending(true);
    setError(null);
    const res = await post(`/api/player/${token}/answer`, { questionIndex: view.questionNumber - 1, order: drag ? items.map((i) => i.id) : picked });
    setSending(false);
    if (!res.ok && res.error !== 'already_answered') setError(res.error === 'not_accepting' ? 'Te laat!' : 'Dat ging mis, probeer nog eens');
  };

  return (
    <>
      {drag ? (
        <SortableList items={items} friends={view.friends} onChange={setItems} labels={q.labels} disabled={timeUp} />
      ) : (
        <TapRanker items={cards} picked={picked} friends={view.friends} onChange={setPicked} labels={q.labels} disabled={timeUp || sending} />
      )}
      <div className="shrink-0">
        {error && <div className="text-center text-sm text-rose-400 font-semibold mb-1.5">{error}</div>}
        <button
          type="button"
          onClick={submit}
          disabled={sending || timeUp || missing > 0}
          className="w-full h-12 small:h-11 rounded-2xl bg-[#F2C94C] hover:bg-[#F5D46B] active:scale-[0.98] text-[#0A0C12] font-display font-bold text-base transition-all cursor-pointer disabled:opacity-40"
        >
          {timeUp ? 'Tijd is op' : sending ? 'Versturen…' : missing > 0 ? `Kies nog ${missing}` : 'Bevestig volgorde'}
        </button>
      </div>
    </>
  );
}

function QuestionPhase({ token, view, clockOffset }: { token: string; view: PlayerView; clockOffset: number }) {
  const q = view.question!;
  const drag = view.input === 'drag';
  if (!q.participating) {
    return (
      <Centered icon={<Hourglass className="w-6 h-6" />} kicker={`Vraag ${view.questionNumber} loopt al`} title="Je doet mee vanaf de volgende vraag">
        Kijk ondertussen mee op het grote scherm.
      </Centered>
    );
  }
  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between gap-2 small:gap-1.5">
      <QuestionHeader view={view} q={q} clockOffset={clockOffset} />
      {q.myAnswer ? (
        <>
          {drag ? (
            <SortableList
              items={q.myAnswer.map((id) => q.items.find((i) => i.id === id)!)}
              friends={view.friends}
              onChange={() => {}}
              labels={q.labels}
              disabled
            />
          ) : (
            <TapRanker items={q.items} picked={q.myAnswer} friends={view.friends} onChange={() => {}} labels={q.labels} disabled />
          )}
          <div className="shrink-0">
            <div className="w-full h-12 small:h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 px-4 py-2.5 flex items-center justify-center gap-2 text-sm font-semibold">
              <Check className="w-4 h-4 shrink-0" />
              <span>Ingediend — wacht op de rest</span>
            </div>
          </div>
        </>
      ) : (
        <AnswerForm key={view.questionNumber} token={token} view={view} q={q} clockOffset={clockOffset} />
      )}
    </div>
  );
}

function Centered({ icon, kicker, title, children }: { icon: ReactNode; kicker: string; title: string; children?: ReactNode }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 px-2">
      <div className="w-12 h-12 rounded-2xl bg-[#191F31] border border-[#F2C94C]/30 flex items-center justify-center text-[#F2C94C]">{icon}</div>
      <div className="space-y-1.5">
        <div className="text-xs font-medium text-[#F2C94C]">{kicker}</div>
        <h3 className="font-display text-xl font-bold text-[#F6F4EE]">{title}</h3>
        {children && <p className="text-sm text-[#949BB0]">{children}</p>}
      </div>
    </div>
  );
}

function MyStanding({ view }: { view: PlayerView }) {
  return (
    <div className="shrink-0 rounded-xl bg-[#141826] border border-white/8 px-3.5 py-2 flex items-center justify-between text-xs">
      <span className="text-[#949BB0]">Jouw tussenstand</span>
      <span className="font-mono font-bold text-[#F6F4EE] tabular-nums">
        {view.myRank}e van {view.playerCount} · {view.myTotal} pnt
      </span>
    </div>
  );
}

function RevealPhase({ view }: { view: PlayerView }) {
  const r = view.reveal!;
  const n = r.places.length;
  const revealed = r.places.filter((p) => p.playerId).length;

  if (n === 0) {
    return (
      <Centered icon={<Sparkles className="w-6 h-6" />} kicker="Groepsvraag" title="Niemand heeft geantwoord">
        Geen groepsvolgorde, dus geen punten deze ronde.
      </Centered>
    );
  }

  if (!r.complete) {
    return (
      <div className="flex-1 flex flex-col justify-center gap-6 py-1">
        <Centered
          icon={<Sparkles className="w-6 h-6" />}
          kicker="Onthulling op het scherm"
          title={revealed === 0 ? 'Van laag naar hoog…' : `${revealed} van ${n} onthuld`}
        >
          Kijk naar de tv! Zodra de volledige volgorde bekend is, verschijnen hier jouw punten.
        </Centered>
        {r.myOrder && (
          <div className="w-full rounded-2xl bg-[#151A2A] border border-white/8 p-3 text-left">
            <div className="text-xs text-[#949BB0] mb-2">Jouw ingediende volgorde</div>
            {/* van boven naar beneden lezen: eerst de linkerkolom */}
            <div className="grid grid-flow-col gap-1.5 grid-cols-2" style={{ gridTemplateRows: `repeat(${Math.ceil(n / 2)}, auto)` }}>
              {r.myOrder.map((pid, i) => (
                <div key={pid} className="flex items-center gap-1.5 min-w-0 rounded-xl bg-[#111524] border border-white/6 px-1.5 py-1.5">
                  <span className="text-[11px] font-mono text-[#949BB0] shrink-0">{i + 1}</span>
                  {/* stellen zonder duo: anders passen lange namen niet */}
                  {r.target !== 'couples' && <Face friends={view.friends} id={pid} size="xs" className="!w-6 !h-6 !rounded-lg" />}
                  <span className="text-xs text-[#F6F4EE] truncate">{view.friends[pid]?.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const score = view.myResult;
  const evals = r.myOrder && r.correctOrder ? evaluate(r.myOrder, r.correctOrder) : null;
  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between gap-2 small:gap-1.5">
      <div className="shrink-0 rounded-2xl bg-[#151B2B] border border-white/10 px-3.5 py-2 flex items-center justify-between gap-2">
        <div>
          <div className="text-[11px] font-medium text-[#949BB0]">Jouw resultaat · Vraag {view.questionNumber}</div>
          {score ? (
            <div className="font-display text-2xl font-extrabold text-[#F2C94C] tabular-nums leading-tight">+{score.total}</div>
          ) : (
            <div className="font-display text-lg font-bold text-rose-400 leading-tight">Geen antwoord</div>
          )}
        </div>
        <div className="text-right text-[11px] font-mono tabular-nums text-[#C7C3B8] leading-relaxed">
          {score ? (
            <>
              {score.positionPoints} plekpunten
              <br />+{score.speedBonus} snelheid
            </>
          ) : (
            '0 punten'
          )}
        </div>
      </div>
      {r.myOrder && evals && (
        <ResultList order={r.myOrder} evals={evals} friends={view.friends} labels={r.labels} />
      )}
      <MyStanding view={view} />
    </div>
  );
}

function StandingsPhase({ view }: { view: PlayerView }) {
  return (
    <div className="flex-1 flex flex-col justify-between gap-3 py-1">
      <div className="rounded-2xl bg-[#161C2E] border border-[#F2C94C]/35 p-4 flex items-center justify-between">
        <div>
          <div className="text-xs text-[#F2C94C] font-medium">Jouw positie</div>
          <div className="font-display text-2xl font-bold text-[#F6F4EE] mt-0.5">{view.myRank}e plaats</div>
        </div>
        <div className="text-right">
          <div className="text-xs text-[#949BB0]">Totaalscore</div>
          <div className="font-mono text-2xl font-bold text-[#F2C94C] tabular-nums">{view.myTotal}</div>
        </div>
      </div>
      <div className="flex-1 space-y-1.5 overflow-y-auto pr-0.5">
        {view.standings.map((row) => {
          const isMe = row.playerId === view.me.id;
          return (
            <div
              key={row.playerId}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border ${isMe ? 'bg-[#20273D] border-[#F2C94C]/60' : 'bg-[#141825] border-white/6'}`}
            >
              <span className="w-5 font-mono text-xs font-bold text-[#949BB0] tabular-nums">{row.rank}.</span>
              <Face friends={view.friends} id={row.playerId} size="xs" />
              <span className="flex-1 text-sm font-medium text-[#F6F4EE] truncate">
                {row.name} {isMe ? '(jij)' : ''}
              </span>
              {row.round > 0 && <span className="font-mono text-[11px] text-emerald-400 tabular-nums">+{row.round}</span>}
              <span className="font-mono text-xs font-semibold text-[#F6F4EE] tabular-nums">{row.total}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function FinalPhase({ view }: { view: PlayerView }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center gap-5 py-4">
      <div className="w-16 h-16 rounded-3xl bg-[#F2C94C]/15 border border-[#F2C94C]/50 flex items-center justify-center text-[#F2C94C]">
        <Trophy className="w-8 h-8" />
      </div>
      <Avatar avatar={view.me.avatar} name={view.me.name} id={view.me.id} size="xl" />
      <div className="space-y-1.5">
        <div className="text-xs font-medium text-[#F2C94C]">Eindstand Oudejaarsavond</div>
        <h2 className="font-display text-3xl font-extrabold text-[#F6F4EE]">
          {view.myRank === 1 ? 'Jij hebt gewonnen!' : `Jij eindigde op plek ${view.myRank}`}
        </h2>
        <p className="font-mono text-lg text-[#C7C3B8] tabular-nums">{view.myTotal} punten totaal</p>
      </div>
      <div className="text-xs text-[#949BB0] max-w-[250px]">Gelukkig nieuwjaar! Kijk op het grote scherm voor het volledige podium.</div>
    </div>
  );
}

export default function PlayerPage({ token }: { token: string }) {
  const { view, clockOffset, status } = useView<PlayerView>(`/api/player/${token}/events`);
  // lokale stand in de teaser: vooraf ranken; valt vanzelf weg als de fase verandert
  const [preparing, setPreparing] = useState(false);
  const phase = view?.phase;
  useEffect(() => {
    if (phase && phase !== 'teaser') setPreparing(false);
  }, [phase]);
  if (status === 'invalid') return <InvalidLink />;
  if (!view) return <Loading />;
  const PreRank = view.preRank?.mode === 'all' ? PreRankAll : PreRankSelect;

  // vraag en onthulling vullen precies het zichtbare scherm, zodat de knop altijd in beeld is. Alleen als er echt te weinig
  // hoogte is (telefoon op zijn kant) kun je scrollen.
  const fit = view.phase === 'question' || view.phase === 'reveal';
  return (
    <div className={`${fit ? 'h-dvh' : 'min-h-dvh'} max-w-[430px] mx-auto flex flex-col bg-[#0D101A]`}>
      <ConnectionBanner status={status} />
      <Header view={view} compact={fit} />
      <div
        className={`flex-1 flex flex-col ${
          fit
            ? 'min-h-0 overflow-y-auto px-3 pt-2.5 pb-[max(env(safe-area-inset-bottom),0.625rem)] *:min-h-[440px]'
            : 'p-4 pb-[max(env(safe-area-inset-bottom),1rem)]'
        }`}
      >
        {view.phase === 'teaser' &&
          (preparing && view.preRank ? (
            <PreRank token={token} view={view} onBack={() => setPreparing(false)} />
          ) : (
            <Teaser view={view} onPrepare={() => setPreparing(true)} />
          ))}
        {view.phase === 'lobby' && <Lobby view={view} />}
        {view.phase === 'question' && view.question && <QuestionPhase token={token} view={view} clockOffset={clockOffset} />}
        {view.phase === 'reveal' && view.reveal && <RevealPhase view={view} />}
        {view.phase === 'standings' && <StandingsPhase view={view} />}
        {view.phase === 'final' && <FinalPhase view={view} />}
      </div>
    </div>
  );
}
