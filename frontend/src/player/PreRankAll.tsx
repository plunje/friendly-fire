// Vooraf ranken op de telefoon als iedereen alle opties rangschikt (RANK_MODE 'all'; anders PreRankSelect.tsx):
// eerst alles aantikken (Tik-raster), dan verschuiven en opmerkingen schrijven (Orden & quotes).
// Concept in localStorage, automatisch opslaan bij wisselen, opslaanbalk blijft in beeld, en
// slepen met de vinger pas na kort vasthouden, zodat vegen over een rij de pagina scrollt.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DndContext, MouseSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { restrictToParentElement, restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { CSS } from '@dnd-kit/utilities';
import { ArrowRight, Check, ChevronDown, ChevronUp, GripVertical, LayoutGrid, ListOrdered, MessageSquarePlus, Plus, Save, Sparkles, X } from 'lucide-react';
import type { Friends, PlayerView, PreRankEntry, PreRankQuestion } from '../../../backend/src/types';
import { Face } from '../lib/Avatar';
import TapRanker from './TapRanker';

/** Geen contextmenu of tekstselectie bij lang indrukken (iOS/Android) */
const noCallout = { WebkitTouchCallout: 'none', WebkitUserSelect: 'none' } as const;

type PreRank = NonNullable<PlayerView['preRank']>;
type Mode = 'tap' | 'refine';

interface Draft {
  order: string[];
  notes: Record<string, string>;
  dirty: boolean;
}

const conceptKey = (token: string, qid: string) => `rts-concept:${token}:${qid}`;

function readConcept(token: string, qid: string): Draft | null {
  try {
    const raw = localStorage.getItem(conceptKey(token, qid));
    if (!raw) return null;
    const c = JSON.parse(raw);
    return Array.isArray(c.order) ? { order: c.order, notes: c.notes ?? {}, dirty: true } : null;
  } catch {
    return null;
  }
}

function writeConcept(token: string, qid: string, d: Draft | null) {
  try {
    if (d) localStorage.setItem(conceptKey(token, qid), JSON.stringify({ order: d.order, notes: d.notes }));
    else localStorage.removeItem(conceptKey(token, qid));
  } catch {
    // vol of geblokkeerd: dan alleen in het geheugen
  }
}

function fromEntry(e: PreRankEntry | undefined): Draft {
  return { order: e?.order ?? [], notes: e?.notes ?? {}, dirty: false };
}

/** Alle opties van de vraag staan erin; oude rankings van 3 of meer zijn dat niet */
export function isComplete(q: PreRankQuestion, order: string[] | undefined) {
  return Boolean(order) && q.options.every((id) => order!.includes(id));
}

/** Concept van deze telefoon, anders wat er is opgeslagen; zonder id's die niet (meer) bij de vraag horen */
function loadDraft(token: string, q: PreRankQuestion, entry: PreRankEntry | undefined): Draft {
  const d = readConcept(token, q.id) ?? fromEntry(entry);
  return { ...d, order: d.order.filter((id) => q.options.includes(id)) };
}

function savedLabel(ms: number) {
  const d = new Date(ms);
  const time = d.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString() ? `om ${time}` : `op ${d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })} om ${time}`;
}

export default function PreRankAll({ token, view, onBack }: { token: string; view: PlayerView; onBack: () => void }) {
  const preRank = view.preRank as PreRank;
  const { questions, mine } = preRank;
  const friends = view.friends;

  // savedHere: wat op dit apparaat net compleet is opgeslagen, zodat de knop naar de volgende vraag niet op de SSE-update hoeft te wachten
  const [savedHere, setSavedHere] = useState<Record<string, boolean>>({});
  const isDone = (x: PreRankQuestion) => savedHere[x.id] || isComplete(x, mine[x.id]?.order);

  const [qIdx, setQIdx] = useState(() => Math.max(0, questions.findIndex((x) => !isDone(x))));
  const q = questions[qIdx];
  const entry = mine[q.id];

  const [draft, setDraft] = useState<Draft>(() => loadDraft(token, q, entry));
  const [mode, setMode] = useState<Mode>(() => (isComplete(q, draft.order) ? 'refine' : 'tap'));
  const [openNote, setOpenNote] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // concept ververst vanuit de server alleen als het niet gewijzigd is
  const savedAt = entry?.savedAt ?? 0;
  useEffect(() => {
    setDraft((d) => (d.dirty ? d : loadDraft(token, q, entry)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedAt]);

  /** Alleen een volledige ranking gaat naar de server; tot die tijd blijft het concept op deze telefoon */
  const saveable = (d: Draft) => d.dirty && isComplete(q, d.order);

  const update = (order: string[], notes: Record<string, string>) => {
    const next = { order, notes, dirty: true };
    setDraft(next);
    setError(null);
    writeConcept(token, q.id, order.length === 0 && !entry && !Object.values(notes).some((t) => t.trim()) ? null : next);
  };

  const send = useCallback(
    async (qid: string, d: Draft, keepalive = false) => {
      const notes = Object.fromEntries(Object.entries(d.notes).filter(([id, t]) => d.order.includes(id) && t.trim()));
      const res = await fetch(`/api/player/${token}/prerank`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ questionId: qid, order: d.order, notes }),
        keepalive
      }).catch(() => null);
      if (res?.ok) {
        writeConcept(token, qid, null);
        setSavedHere((s) => ({ ...s, [qid]: true }));
      }
      return res?.ok ?? false;
    },
    [token]
  );

  const save = async () => {
    if (!saveable(draft)) return;
    setOpenNote(null);
    setSaving(true);
    const ok = await send(q.id, draft);
    setSaving(false);
    if (ok) setDraft((d) => (d === draft ? { ...d, dirty: false } : d));
    else setError('Opslaan lukte niet. Probeer het nog eens.');
  };

  /** Bij wisselen of terug: gewijzigd en compleet → eerst opslaan; anders blijft het concept in localStorage */
  const leave = async () => {
    if (saveable(draft)) await send(q.id, draft);
  };

  const showMode = (m: Mode) => {
    setOpenNote(null);
    setMode(m);
    window.scrollTo({ top: 0 });
  };

  const goTo = async (i: number) => {
    if (i === qIdx) return;
    await leave();
    const nq = questions[i];
    const d = loadDraft(token, nq, mine[nq.id]);
    setQIdx(i);
    setDraft(d);
    setError(null);
    showMode(isComplete(nq, d.order) ? 'refine' : 'tap');
  };

  const back = async () => {
    await leave();
    onBack();
  };

  // tab dicht of telefoon op slot: gewijzigd en compleet → met keepalive versturen
  const onHideRef = useRef(() => {});
  onHideRef.current = () => {
    if (document.visibilityState === 'hidden' && saveable(draft)) void send(q.id, draft, true);
  };
  useEffect(() => {
    const onHide = () => onHideRef.current();
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);

  // het tik-raster werkt met nummers: de plek in options (per speler vast geschud door de server)
  const optionKey = q.options.join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const cards = useMemo(() => q.options.map((playerId, id) => ({ id, playerId })), [optionKey]);

  // muis: direct slepen; vinger: eerst kort vasthouden
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 280, tolerance: 8 } })
  );
  const move = (from: number, to: number) => {
    if (from >= 0 && to >= 0 && to < draft.order.length && from !== to) update(arrayMove(draft.order, from, to), draft.notes);
  };
  const onDragEnd = (e: DragEndEvent) => {
    if (e.over) move(draft.order.indexOf(String(e.active.id)), draft.order.indexOf(String(e.over.id)));
  };

  const couples = q.target === 'couples';
  const n = q.options.length;
  const complete = isComplete(q, draft.order);
  const missing = q.options.filter((id) => !draft.order.includes(id));
  const noteCount = draft.order.filter((id) => draft.notes[id]?.trim()).length;
  const stored = isDone(q) && !draft.dirty;
  const next = questions.findIndex((x, i) => i !== qIdx && !isDone(x));
  const [top, bottom] = q.labels ?? ['Het meest', 'Het minst'];

  const primary = 'bg-[#F2C94C] hover:bg-[#F5D46B] active:scale-[0.98] text-[#0A0C12]';
  const button = 'min-h-[44px] rounded-2xl font-display font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer';

  return (
    // negatieve marges: zo past het tik-raster met 8 kaarten op een gewone telefoon zonder scrollen
    <div className="flex-1 flex flex-col gap-2.5 select-none -mt-3 -mb-[max(env(safe-area-inset-bottom),1rem)]">
      {/* Vraagkeuze en voortgang */}
      <div className="space-y-1.5">
        {/* bij veel vragen komen de nummers op een eigen regel */}
        <div className={`flex justify-between gap-x-2 ${questions.length > 7 ? 'flex-col' : 'items-center'}`}>
          <div className="flex items-center min-w-0">
            <button
              type="button"
              onClick={back}
              aria-label="Terug naar welkom"
              className="w-8 h-8 -ml-2 shrink-0 rounded-lg text-[#C7C3B8] hover:text-[#F6F4EE] flex items-center justify-center cursor-pointer"
            >
              <ArrowRight className="w-4 h-4 rotate-180" />
            </button>
            <span className="text-[11px] font-medium text-[#F2C94C] truncate">
              Vraag {qIdx + 1}/{questions.length} · {n} {couples ? 'stellen' : 'personen'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-[3px] shrink-0">
            {questions.map((item, i) => {
              const done = isDone(item);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Vraag ${i + 1}${done ? ' (klaar)' : ''}`}
                  aria-current={i === qIdx}
                  className={`w-7 h-7 small:w-6 rounded-lg font-mono text-[11px] font-bold flex items-center justify-center transition-colors cursor-pointer ${
                    i === qIdx
                      ? 'bg-[#F2C94C] text-[#0A0C12]'
                      : done
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/45'
                        : 'bg-white/6 text-[#949BB0] hover:text-[#F6F4EE]'
                  }`}
                >
                  {done && i !== qIdx ? <Check className="w-3.5 h-3.5" /> : i + 1}
                </button>
              );
            })}
          </div>
        </div>
        <h2 className="font-display text-[15px] font-bold text-[#F6F4EE] leading-snug">{q.text}</h2>
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1 rounded-full bg-white/8 overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${complete ? 'bg-emerald-400' : 'bg-[#F2C94C]'}`}
              style={{ width: `${(draft.order.length / n) * 100}%` }}
            />
          </div>
          <span className={`text-[10px] font-mono font-semibold tabular-nums ${complete ? 'text-emerald-400' : 'text-[#949BB0]'}`}>
            {draft.order.length}/{n} gerankt
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1 p-0.5 rounded-xl bg-[#131724] border border-white/8">
        {(['tap', 'refine'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => showMode(m)}
            aria-pressed={mode === m}
            className={`px-2 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              mode === m ? 'bg-[#21283D] text-[#F6F4EE]' : 'text-[#949BB0] hover:text-[#F6F4EE]'
            }`}
          >
            {m === 'tap' ? <LayoutGrid className="w-3.5 h-3.5 text-[#F2C94C]" /> : <ListOrdered className="w-3.5 h-3.5 text-[#F2C94C]" />}
            {m === 'tap' ? 'Tik-raster' : 'Orden & quotes'}
            {m === 'refine' && (
              <span className={`font-mono text-[10px] tabular-nums ${noteCount > 0 ? 'text-emerald-400' : 'text-[#F2C94C]'}`}>
                ({noteCount}/{n})
              </span>
            )}
          </button>
        ))}
      </div>

      {mode === 'tap' ? (
        <div className="flex-1 min-h-[290px] flex flex-col">
          <TapRanker
            items={cards}
            picked={draft.order.map((id) => q.options.indexOf(id))}
            friends={friends}
            onChange={(picked) => update(picked.map((i) => q.options[i]), draft.notes)}
            labels={q.labels}
            dense
          />
        </div>
      ) : draft.order.length === 0 ? (
        <div className="flex-1 rounded-2xl border border-dashed border-white/12 bg-[#121625] p-4 flex flex-col items-center justify-center text-center gap-2.5">
          <p className="text-xs text-[#949BB0] max-w-[240px]">
            Kies eerst alle {n} {couples ? 'stellen' : 'personen'} via het snelle tik-raster.
          </p>
          <button
            type="button"
            onClick={() => showMode('tap')}
            className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-[#F6F4EE] text-xs font-semibold cursor-pointer"
          >
            Open tik-raster
          </button>
        </div>
      ) : (
        <div className="flex-1 flex flex-col gap-1.5">
          <div className="rounded-xl bg-[#F2C94C]/10 border border-[#F2C94C]/35 px-2.5 py-2 flex items-start gap-2 leading-snug">
            <Sparkles className="w-4 h-4 text-[#F2C94C] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="text-[11px] font-bold text-[#F2C94C]">Leukste onderdeel · optioneel</div>
              <p className="text-[11px] text-[#E2DFD7]">
                Schrijf korte opmerkingen bij je keuzes. We gebruiken ze op de avond zelf, groot op tv en zonder jouw naam. Ook leuk:
                waarom {couples ? 'een stel' : 'iemand'} juist onderaan staat.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] text-[#949BB0] px-0.5">
            <span className="text-[#F2C94C]">1 · {top}</span>
            <span>
              {noteCount} van {n} ingevuld
            </span>
          </div>

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis, restrictToParentElement]}
            onDragStart={() => navigator.vibrate?.(15)}
            onDragEnd={onDragEnd}
          >
            <SortableContext items={draft.order} strategy={verticalListSortingStrategy}>
              <ol className="relative flex flex-col gap-1.5">
                {draft.order.map((id, i) => (
                  <Row
                    key={id}
                    id={id}
                    index={i}
                    last={i === draft.order.length - 1}
                    bottom={i === n - 1}
                    couple={couples}
                    friends={friends}
                    note={draft.notes[id] ?? ''}
                    open={openNote === id}
                    locked={openNote !== null}
                    onOpen={(o) => setOpenNote(o ? id : null)}
                    onNote={(text) => update(draft.order, { ...draft.notes, [id]: text })}
                    onMove={(delta) => move(i, i + delta)}
                  />
                ))}
              </ol>
            </SortableContext>
          </DndContext>

          {missing.length > 0 && (
            <div className="mt-1 rounded-xl bg-[#111522] border border-dashed border-white/12 p-2 space-y-1.5">
              <div className="text-[10px] font-medium text-[#949BB0]">Nog toe te voegen ({missing.length}):</div>
              <div className="flex flex-wrap gap-1.5">
                {missing.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => update([...draft.order, id], draft.notes)}
                    className="rounded-lg bg-[#181E30] hover:bg-[#232B45] border border-white/10 px-2 py-1.5 text-[11px] font-medium text-[#F6F4EE] flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3 text-[#F2C94C]" />
                    {friends[id]?.name ?? id}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="text-[10px] text-[#7D859B] px-0.5">
            {n} · {bottom}
          </div>
        </div>
      )}

      {/* Opslaan en verder: blijft onderaan in beeld */}
      <div className="sticky bottom-0 z-40 -mx-4 mt-auto px-4 pt-1.5 pb-[max(env(safe-area-inset-bottom),0.625rem)] space-y-1.5 bg-[#0D101A] border-t border-white/8">
        {error && <div className="text-center text-[11px] text-rose-300">{error}</div>}
        {mode === 'tap' && !complete && (
          <div className="text-center text-[10.5px] text-[#F2C94C]/90 flex items-center justify-center gap-1">
            <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
            Hierna: grappige opmerkingen voor de tv (optioneel)
          </div>
        )}
        {stored ? (
          <div className="flex gap-2">
            <div className={`${button} flex-1 bg-emerald-500/20 border border-emerald-500/50 text-emerald-300`}>
              <Check className="w-4 h-4" />
              Opgeslagen
            </div>
            <button type="button" onClick={() => (next === -1 ? back() : goTo(next))} className={`${button} flex-1 ${primary}`}>
              {next === -1 ? 'Klaar, terug' : `Vraag ${next + 1}`}
              {next !== -1 && <ArrowRight className="w-4 h-4" />}
            </button>
          </div>
        ) : !complete ? (
          <button type="button" onClick={() => showMode('tap')} className={`${button} w-full bg-white/8 border border-white/10 text-[#C7C3B8]`}>
            Nog {missing.length} kiezen ({draft.order.length}/{n})
          </button>
        ) : mode === 'tap' && noteCount === 0 ? (
          <>
            <button type="button" onClick={() => showMode('refine')} className={`${button} w-full ${primary}`}>
              <MessageSquarePlus className="w-4 h-4" />
              Voeg grappige opmerkingen toe
            </button>
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="w-full h-9 rounded-xl bg-white/6 hover:bg-white/10 border border-white/10 text-[#C7C3B8] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Opslaan…' : 'Opslaan zonder opmerkingen'}
            </button>
          </>
        ) : (
          <button type="button" onClick={save} disabled={saving} className={`${button} w-full ${primary}`}>
            <Save className="w-4 h-4" />
            {saving ? 'Opslaan…' : `Opslaan voor ${view.me.name}`}
          </button>
        )}
        {stored && entry && (
          <div className="text-center text-[10px] text-[#7D859B]">
            Compleet opgeslagen {savedLabel(entry.savedAt)}
            {noteCount > 0 && ` · ${noteCount} ${noteCount === 1 ? 'opmerking' : 'opmerkingen'}`}
          </div>
        )}
        {!complete && isDone(q) && (
          <div className="text-center text-[10px] text-[#7D859B]">Je vorige ranking blijft staan tot je deze opslaat.</div>
        )}
      </div>
    </div>
  );
}

/** Eén rij in Orden & quotes: slepen of ▲/▼, met daaronder de opmerking */
function Row({
  id,
  index,
  last,
  bottom,
  couple,
  friends,
  note,
  open,
  locked,
  onOpen,
  onNote,
  onMove
}: {
  id: string;
  index: number;
  last: boolean;
  /** staat op de allerlaatste plek van de vraag */
  bottom: boolean;
  couple: boolean;
  friends: Friends;
  note: string;
  open: boolean;
  /** er staat een opmerking open: dan niet slepen */
  locked: boolean;
  onOpen: (open: boolean) => void;
  onNote: (text: string) => void;
  onMove: (delta: -1 | 1) => void;
}) {
  const { listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, disabled: locked });
  const name = friends[id]?.name ?? id;
  const arrow = 'w-8 h-8 rounded-lg flex items-center justify-center text-[#C7C3B8] hover:bg-white/10 disabled:opacity-25 cursor-pointer touch-manipulation';
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition, ...noCallout }}
      onContextMenu={(e) => !open && e.preventDefault()}
      className={`rounded-xl border ${isDragging ? 'relative z-30 bg-[#21283D] border-[#F2C94C] shadow-xl shadow-black/50' : 'bg-[#181D2C] border-white/10'} ${
        locked ? '' : 'cursor-grab active:cursor-grabbing'
      }`}
      {...listeners}
    >
      <div className="flex items-center gap-1.5 pl-2 pr-1 py-1">
        <span
          className={`w-5 h-5 rounded-md font-mono text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums ${
            index === 0 ? 'bg-[#F2C94C] text-[#0A0C12]' : 'bg-white/8 text-[#E2DFD7]'
          }`}
        >
          {index + 1}
        </span>
        <GripVertical className="w-3.5 h-3.5 text-[#7D859B] shrink-0" aria-hidden="true" />
        <Face friends={friends} id={id} size="xs" className="scale-[0.88] origin-left -mr-0.5" />
        <span className="min-w-0 flex-1 font-display font-semibold text-[13px] leading-tight text-[#F6F4EE]">{name}</span>
        <div className="flex items-center shrink-0">
          <button type="button" onClick={() => onMove(-1)} disabled={index === 0} aria-label={`Zet ${name} hoger`} className={arrow}>
            <ChevronUp className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => onMove(1)} disabled={last} aria-label={`Zet ${name} lager`} className={arrow}>
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="px-2 pb-2">
        {open ? (
          <div className="flex items-center gap-1.5">
            {/* 16px: anders zoomt iOS in bij het typen */}
            <input
              type="text"
              autoFocus
              value={note}
              maxLength={280}
              onChange={(e) => onNote(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onOpen(false)}
              enterKeyHint="done"
              aria-label={`Opmerking bij ${name}`}
              placeholder={`Waarom ${couple ? 'staan' : 'staat'} ${name} ${bottom ? 'onderaan' : 'hier'}?`}
              className="flex-1 min-w-0 h-9 rounded-lg bg-[#0D101A] border border-[#F2C94C]/65 focus:border-[#F2C94C] focus:outline-none px-2.5 text-[16px] text-[#F6F4EE] placeholder:text-[#7D859B] placeholder:text-xs select-text"
            />
            {note && (
              <button
                type="button"
                onClick={() => onNote('')}
                aria-label="Wis opmerking"
                className="w-8 h-9 rounded-lg bg-white/6 hover:bg-white/12 text-[#949BB0] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpen(false)}
              className="px-2.5 h-9 rounded-lg bg-[#F2C94C] text-[#0A0C12] text-[11px] font-bold shrink-0 cursor-pointer"
            >
              Klaar
            </button>
          </div>
        ) : note.trim() ? (
          <button
            type="button"
            onClick={() => onOpen(true)}
            className="w-full rounded-lg bg-emerald-500/12 border border-emerald-500/35 hover:border-emerald-400/60 px-2.5 py-2 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
          >
            <span className="text-[11px] text-emerald-100 truncate">“{note.trim()}”</span>
            <span className="text-[10px] font-semibold text-emerald-300 shrink-0">Bewerk</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onOpen(true)}
            className="w-full rounded-lg bg-[#F2C94C]/10 hover:bg-[#F2C94C]/18 border border-dashed border-[#F2C94C]/45 px-2.5 py-2 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#F2C94C]">
              <MessageSquarePlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Schrijf grappige opmerking
            </span>
            <span className="text-[10px] text-[#C7C3B8] shrink-0">optioneel</span>
          </button>
        )}
      </div>
    </li>
  );
}
