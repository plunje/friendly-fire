// Telefoon van een speler.
import { useEffect, useState, type ReactNode } from 'react';
import { Check, Clock, EyeOff, Hourglass, ListOrdered, Sparkles, Trophy } from 'lucide-react';
import type { PlayerView, ViewItem } from '../../../backend/src/types';
import { post, useView } from '../lib/useView';
import { TimerBar, useCountdown } from '../lib/Countdown';
import { ConnectionBanner, InvalidLink, Loading, evaluate } from '../lib/ui';
import { Avatar, Face } from '../lib/Avatar';
import SortableList, { ListLabels, RowCard } from './SortableList';
import PreRankBuilder from './PreRankBuilder';

type Question = NonNullable<PlayerView['question']>;

function Header({ view }: { view: PlayerView }) {
  const { me } = view;
  return (
    <div className="px-5 pt-[max(env(safe-area-inset-top),0.75rem)] pb-2.5 border-b border-white/8 flex items-center justify-between bg-[#111524]">
      <div className="flex items-center gap-2.5 min-w-0">
        <Avatar avatar={me.avatar} name={me.name} id={me.id} size="xs" />
        <div className="min-w-0">
          <div className="font-display font-semibold text-sm text-[#F6F4EE] truncate">{me.name}</div>
          {me.tagline && <div className="text-[11px] text-[#949BB0] truncate">{me.tagline}</div>}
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
  const saved = questions.filter((q) => view.preRank?.mine[q.id]).length;
  return (
    <div className="flex-1 flex flex-col justify-between py-3 text-center">
      <div className="space-y-2.5">
        <div className="text-xs font-medium tracking-wide text-[#F2C94C]">Oudejaarsavond · Persoonlijke link</div>
        <h2 className="font-display text-2xl font-bold text-[#F6F4EE] leading-tight">Hoi {me.name}, we spelen Friendly Fire!</h2>
        <p className="text-sm text-[#A5ACBF] leading-relaxed max-w-[300px] mx-auto">
          Op oudejaarsavond raden we hoe de groep over elkaar denkt. Help ons alvast de vragen te maken: zet per vraag
          minstens 3 vrienden in volgorde, en schrijf er gerust een (gemene) opmerking bij.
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
        Tip: sleep de 4 vrienden straks snel in volgorde en druk op Bevestig voor snelheidsbonus.
      </div>
    </div>
  );
}

function QuestionHeader({ view, q, clockOffset }: { view: PlayerView; q: Question; clockOffset: number }) {
  const { left, fraction, urgent } = useCountdown(q.startedAt, q.deadline, clockOffset);
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#949BB0] font-medium">
          Vraag {view.questionNumber} van {view.questionCount} · {q.kind === 'fixed' ? 'Feit' : 'Groep'}
        </span>
        <span className={`font-mono font-bold tabular-nums flex items-center gap-1 ${urgent ? 'text-rose-400' : 'text-[#F2C94C]'}`}>
          <Clock className="w-3.5 h-3.5" />
          {left}s
        </span>
      </div>
      <TimerBar fraction={fraction} urgent={urgent} />
      <h2 className="font-display text-[17px] font-bold text-[#F6F4EE] leading-snug pt-0.5">{q.text}</h2>
    </div>
  );
}

function AnswerForm({ token, view, q, clockOffset }: { token: string; view: PlayerView; q: Question; clockOffset: number }) {
  const [items, setItems] = useState<ViewItem[]>(q.items);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { left } = useCountdown(q.startedAt, q.deadline, clockOffset);
  const timeUp = left === 0;

  const submit = async () => {
    setSending(true);
    setError(null);
    const res = await post(`/api/player/${token}/answer`, { questionIndex: view.questionNumber - 1, order: items.map((i) => i.id) });
    setSending(false);
    if (!res.ok && res.error !== 'already_answered') setError(res.error === 'not_accepting' ? 'Te laat!' : 'Dat ging mis, probeer nog eens');
  };

  return (
    <>
      <SortableList items={items} friends={view.friends} onChange={setItems} labels={q.labels} disabled={timeUp} />
      <div className="pt-1">
        {error && <div className="text-center text-sm text-rose-400 font-semibold mb-2">{error}</div>}
        <button
          type="button"
          onClick={submit}
          disabled={sending || timeUp}
          className="w-full min-h-[48px] rounded-2xl bg-[#F2C94C] hover:bg-[#F5D46B] active:scale-[0.98] text-[#0A0C12] font-display font-bold text-base transition-all cursor-pointer disabled:opacity-40"
        >
          {timeUp ? 'Tijd is op' : sending ? 'Versturen…' : 'Bevestig volgorde'}
        </button>
      </div>
    </>
  );
}

function QuestionPhase({ token, view, clockOffset }: { token: string; view: PlayerView; clockOffset: number }) {
  const q = view.question!;
  if (!q.participating) {
    return (
      <Centered icon={<Hourglass className="w-6 h-6" />} kicker={`Vraag ${view.questionNumber} loopt al`} title="Je doet mee vanaf de volgende vraag">
        Kijk ondertussen mee op het grote scherm.
      </Centered>
    );
  }
  return (
    <div className="flex-1 flex flex-col justify-between gap-3">
      <QuestionHeader view={view} q={q} clockOffset={clockOffset} />
      {q.myAnswer ? (
        <>
          <SortableList
            items={q.myAnswer.map((id) => q.items.find((i) => i.id === id)!)}
            friends={view.friends}
            onChange={() => {}}
            labels={q.labels}
            disabled
          />
          <div className="pt-1">
            <div className="w-full min-h-[48px] rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 px-4 py-2.5 flex items-center justify-center gap-2 text-sm font-semibold">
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
    <div className="rounded-2xl bg-[#141826] border border-white/8 px-4 py-3 flex items-center justify-between text-xs">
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
            <div className="flex items-start justify-between gap-1.5">
              {r.myOrder.map((pid, i) => (
                <div key={pid} className="flex flex-col items-center gap-1 flex-1 min-w-0">
                  <span className="text-[10px] font-mono text-[#949BB0]">#{i + 1}</span>
                  <Face friends={view.friends} id={pid} size="xs" />
                  <span className="text-[11px] text-[#F6F4EE] truncate max-w-full">{view.friends[pid]?.name}</span>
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
    <div className="flex-1 flex flex-col justify-between gap-3">
      <div className="rounded-2xl bg-[#151B2B] border border-white/10 p-4 text-center space-y-1.5">
        <div className="text-xs font-medium text-[#949BB0]">Jouw resultaat · Vraag {view.questionNumber}</div>
        {score ? (
          <>
            <div className="font-display text-4xl font-extrabold text-[#F2C94C] tabular-nums">+{score.total}</div>
            <div className="text-xs text-[#C7C3B8] font-mono tabular-nums">
              {score.positionPoints} plekpunten · +{score.speedBonus} snelheid
            </div>
          </>
        ) : (
          <>
            <div className="font-display text-2xl font-bold text-rose-400">Geen antwoord</div>
            <div className="text-xs text-[#949BB0]">0 punten deze ronde</div>
          </>
        )}
      </div>
      {r.myOrder && evals && (
        <ListLabels labels={r.labels} count={r.myOrder.length}>
          <div className="flex flex-col gap-2">
            {r.myOrder.map((pid, i) => (
              <RowCard key={pid} friends={view.friends} playerId={pid} index={i} evaluation={evals[i]} />
            ))}
          </div>
        </ListLabels>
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

  return (
    <div className="min-h-dvh max-w-[430px] mx-auto flex flex-col bg-[#0D101A]">
      <ConnectionBanner status={status} />
      <Header view={view} />
      <div className="flex-1 flex flex-col p-4 pb-[max(env(safe-area-inset-bottom),1rem)]">
        {view.phase === 'teaser' &&
          (preparing && view.preRank ? (
            <PreRankBuilder token={token} view={view} onBack={() => setPreparing(false)} />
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
