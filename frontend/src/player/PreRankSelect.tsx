// Vooraf ranken op de telefoon als je zelf een selectie kiest (RANK_MODE 'selection'; anders PreRankAll.tsx).
// Geen ▲/▼; slepen via de greep (alleen daar touch-action: none) zodat de pagina
// scrollt; auto-scroll aan de randen; minimaal 3; vragen gaan op volgorde open; concept van 1–2 in localStorage.
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ArrowRight, Check, EyeOff, GripVertical, Lock, Plus, RotateCcw, Save, X } from 'lucide-react';
import type { PlayerView, PreRankEntry, PreRankQuestion } from '../../../backend/src/types';
import { Face } from '../lib/Avatar';

const MIN_PRERANK = 3;
const LONG_PRESS = 280;
/** Geen contextmenu of tekstselectie bij lang indrukken (iOS/Android) */
const noCallout = { WebkitTouchCallout: 'none', WebkitUserSelect: 'none' } as const;

type PreRank = NonNullable<PlayerView['preRank']>;

interface Draft {
  order: string[];
  notes: Record<string, string>;
  dirty: boolean;
}

interface ActiveDrag {
  id: string;
  x: number;
  y: number;
  offsetX: number;
  offsetY: number;
  width: number;
}

interface DropTarget {
  list: 'used' | 'unused';
  insertIndex: number;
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

/** Concept van deze telefoon, anders wat er is opgeslagen; zonder id's die niet (meer) bij de vraag horen */
function loadDraft(token: string, q: PreRankQuestion, entry: PreRankEntry | undefined): Draft {
  const d = readConcept(token, q.id) ?? fromEntry(entry);
  return { ...d, order: d.order.filter((id) => q.options.includes(id)) };
}

/** Mag dit concept naar de server? Leeg (= wissen, alleen als er iets stond) of minstens 3 */
function saveable(d: Draft, entry: PreRankEntry | undefined) {
  return d.dirty && (d.order.length >= MIN_PRERANK || (d.order.length === 0 && Boolean(entry)));
}

function savedLabel(ms: number) {
  const d = new Date(ms);
  const time = d.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString() ? `om ${time}` : `op ${d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })} om ${time}`;
}

export default function PreRankSelect({ token, view, onBack }: { token: string; view: PlayerView; onBack: () => void }) {
  const preRank = view.preRank as PreRank;
  const { questions, mine } = preRank;
  const friends = view.friends;

  // vragen gaan op volgorde open; wissen van een eerdere vraag sluit latere niet weer af
  // savedHere: wat op dit apparaat net is opgeslagen, zodat "Volgende vraag" niet op de SSE-update hoeft te wachten
  const [savedHere, setSavedHere] = useState<Record<string, boolean>>({});
  const isFilled = (qid: string) => savedHere[qid] ?? Boolean(mine[qid]);
  const lastFilled = questions.reduce((max, q, i) => (isFilled(q.id) ? i : max), -1);
  const isOpen = (i: number) => i <= lastFilled + 1;

  const [qIdx, setQIdx] = useState(() => Math.min(lastFilled + 1, questions.length - 1));
  const q = questions[qIdx];
  const entry = mine[q.id];

  const [draft, setDraft] = useState<Draft>(() => loadDraft(token, q, entry));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  // concept ververst vanuit de server alleen als het niet gewijzigd is
  const savedAt = entry?.savedAt ?? 0;
  useEffect(() => {
    setDraft((d) => (d.dirty ? d : loadDraft(token, q, entry)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedAt]);

  const draftRef = useRef(draft);
  draftRef.current = draft;
  const entryRef = useRef(entry);
  entryRef.current = entry;
  const qidRef = useRef(q.id);
  qidRef.current = q.id;

  const update = (order: string[], notes: Record<string, string>) => {
    const next = { order, notes, dirty: true };
    setDraft(next);
    setJustSaved(false);
    setError(null);
    writeConcept(token, q.id, order.length === 0 && !entry ? null : next);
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
        setSavedHere((s) => ({ ...s, [qid]: d.order.length > 0 }));
      }
      return res?.ok ?? false;
    },
    [token]
  );

  const save = async () => {
    if (!saveable(draft, entry)) return;
    setSaving(true);
    const ok = await send(q.id, draft);
    setSaving(false);
    if (ok) {
      setDraft({ ...draft, dirty: false });
      setJustSaved(true);
    } else setError('Opslaan lukte niet. Probeer het nog eens.');
  };

  /** Bij wisselen of terug: gewijzigd en geldig → eerst opslaan; anders blijft het concept in localStorage */
  const leave = async () => {
    const d = draftRef.current;
    if (saveable(d, entryRef.current)) await send(q.id, d);
  };

  const goTo = async (i: number) => {
    if (i === qIdx || !isOpen(i)) return;
    await leave();
    const nq = questions[i];
    setQIdx(i);
    setDraft(loadDraft(token, nq, mine[nq.id]));
    setJustSaved(false);
    setError(null);
    window.scrollTo({ top: 0 });
  };

  const back = async () => {
    await leave();
    onBack();
  };

  // tab dicht of telefoon op slot: gewijzigd en geldig → met keepalive versturen
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState !== 'hidden') return;
      const d = draftRef.current;
      if (saveable(d, entryRef.current)) void send(qidRef.current, d, true);
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [send]);

  // ---------- slepen ----------

  const usedRef = useRef<HTMLDivElement>(null);
  const unusedRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<ActiveDrag | null>(null);
  const [target, setTarget] = useState<DropTarget | null>(null);
  const dragRef = useRef<ActiveDrag | null>(null);
  dragRef.current = drag;
  const targetRef = useRef<DropTarget | null>(null);
  targetRef.current = target;

  const computeTarget = (x: number, y: number): DropTarget | null => {
    const used = usedRef.current;
    if (used) {
      const r = used.getBoundingClientRect();
      if (x >= r.left - 16 && x <= r.right + 16 && y >= r.top - 24 && y <= r.bottom + 16) {
        const rows = Array.from(used.querySelectorAll<HTMLElement>('[data-used-row="true"]'));
        let insertIndex = rows.length;
        for (let i = 0; i < rows.length; i++) {
          const rr = rows[i].getBoundingClientRect();
          if (y < rr.top + rr.height / 2) {
            insertIndex = i;
            break;
          }
        }
        return { list: 'used', insertIndex };
      }
    }
    const unused = unusedRef.current;
    if (unused) {
      const r = unused.getBoundingClientRect();
      if (x >= r.left - 16 && x <= r.right + 16 && y >= r.top - 12 && y <= r.bottom + 24) return { list: 'unused', insertIndex: 0 };
    }
    return null;
  };

  const dragging = drag !== null;
  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: PointerEvent) => {
      setDrag((d) => (d ? { ...d, x: e.clientX, y: e.clientY } : null));
      setTarget(computeTarget(e.clientX, e.clientY));
    };
    const onUp = () => {
      const d = dragRef.current;
      const t = targetRef.current;
      const cur = draftRef.current;
      if (d && t) {
        const order = [...cur.order];
        const existing = order.indexOf(d.id);
        if (t.list === 'used') {
          let at = t.insertIndex;
          if (existing !== -1) {
            order.splice(existing, 1);
            if (existing < at) at -= 1;
          }
          order.splice(Math.max(0, Math.min(order.length, at)), 0, d.id);
          if (order.join() !== cur.order.join()) update(order, cur.notes);
        } else if (existing !== -1) {
          order.splice(existing, 1);
          const notes = { ...cur.notes };
          delete notes[d.id];
          update(order, notes);
        }
      }
      setDrag(null);
      setTarget(null);
    };
    // auto-scroll aan de randen, zodat "Wel gebruikt" bereikbaar is vanuit de onderste rij
    let raf = 0;
    const tick = () => {
      const d = dragRef.current;
      if (d) {
        const edge = 70;
        const h = window.innerHeight;
        const dy = d.y < edge ? -Math.ceil((edge - d.y) / 5) : d.y > h - edge ? Math.ceil((d.y - (h - edge)) / 5) : 0;
        if (dy !== 0) {
          window.scrollBy(0, dy);
          setTarget(computeTarget(d.x, d.y));
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    // de pagina staat scrollen overal toe (touch-action auto); tijdens het slepen houdt dit het scrollen tegen
    const noScroll = (e: TouchEvent) => e.preventDefault();
    window.addEventListener('touchmove', noScroll, { passive: false });
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('touchmove', noScroll);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragging]);

  /**
   * Muis: direct slepen. Touch: kort vasthouden (LONG_PRESS ms zonder te bewegen), zodat vegen over een kaart
   * gewoon de pagina scrollt (na feedback: met de greep was scrollen lastig).
   */
  const [pressing, setPressing] = useState<string | null>(null);
  const pendingRef = useRef<(() => void) | null>(null);
  useEffect(() => () => pendingRef.current?.(), []);

  const startDrag = (e: ReactPointerEvent<HTMLElement>, id: string, card: HTMLElement | null) => {
    const el = e.target as HTMLElement;
    if (el.closest('button') || el.closest('input')) return;
    const rect = (card ?? e.currentTarget).getBoundingClientRect();
    const begin = (x: number, y: number) => {
      setDrag({ id, x, y, offsetX: x - rect.left, offsetY: y - rect.top, width: rect.width });
      setTarget(computeTarget(x, y));
    };
    if (e.pointerType === 'mouse') {
      e.preventDefault();
      begin(e.clientX, e.clientY);
      return;
    }
    pendingRef.current?.();
    const x0 = e.clientX;
    const y0 = e.clientY;
    let x = x0;
    let y = y0;
    const pointerId = e.pointerId;
    const cancel = () => {
      clearTimeout(timer);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', cancel);
      window.removeEventListener('pointercancel', cancel);
      pendingRef.current = null;
      setPressing(null);
    };
    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      x = ev.clientX;
      y = ev.clientY;
      if (Math.hypot(x - x0, y - y0) > 8) cancel(); // dat is vegen: de browser scrollt
    };
    const timer = setTimeout(() => {
      cancel();
      navigator.vibrate?.(15);
      begin(x, y);
    }, LONG_PRESS);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', cancel);
    window.addEventListener('pointercancel', cancel);
    pendingRef.current = cancel;
    setPressing(id);
  };

  const add = (id: string) => !draft.order.includes(id) && update([...draft.order, id], draft.notes);
  const remove = (id: string) => {
    const notes = { ...draft.notes };
    delete notes[id];
    update(
      draft.order.filter((x) => x !== id),
      notes
    );
  };
  const setNote = (id: string, text: string) => update(draft.order, { ...draft.notes, [id]: text });

  const couples = q.target === 'couples';
  const unused = q.options
    .filter((id) => friends[id] && !draft.order.includes(id))
    .sort((a, b) => friends[a].name.localeCompare(friends[b].name, 'nl'));

  const missing = Math.max(0, MIN_PRERANK - draft.order.length);
  const filled = isFilled(q.id) && !draft.dirty;
  const canSave = saveable(draft, entry);
  const next = qIdx + 1 < questions.length ? qIdx + 1 : null;
  const [top, bottom] = q.labels ?? ['Het meest', 'Het minst'];

  return (
    <div className="flex-1 flex flex-col gap-3 select-none relative">
      <button
        type="button"
        onClick={back}
        className="self-start text-xs font-medium text-[#949BB0] hover:text-[#F6F4EE] flex items-center gap-1 cursor-pointer"
      >
        <ArrowRight className="w-3.5 h-3.5 rotate-180" />
        Terug naar welkom
      </button>

      <div className="space-y-2">
        <div className="text-[11px] font-medium text-[#F2C94C] flex items-center gap-1.5">
          <EyeOff className="w-3 h-3" />
          Vooraf invullen · anoniem
        </div>
        <div className="flex flex-wrap items-center gap-[3px]">
          {questions.map((item, i) => {
            const selected = i === qIdx;
            const open = isOpen(i);
            const done = isFilled(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => goTo(i)}
                disabled={!open}
                aria-label={`Vraag ${i + 1}${done ? ' (ingevuld)' : open ? '' : ' (nog dicht)'}`}
                className={`w-7 h-7 rounded-lg font-mono text-xs font-bold flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed ${
                  selected
                    ? 'bg-[#F2C94C] text-[#0A0C12]'
                    : done
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : open
                        ? 'bg-white/6 text-[#F6F4EE] border border-white/15'
                        : 'bg-white/4 text-[#5A6178]'
                }`}
              >
                {open || done ? i + 1 : <Lock className="w-3 h-3" />}
              </button>
            );
          })}
        </div>
        <div>
          <div className="text-[11px] text-[#949BB0]">
            Vraag {qIdx + 1} van {questions.length}
            {q.subtitle && ` · ${q.subtitle}`}
          </div>
          <h2 className="font-display text-[17px] font-bold text-[#F6F4EE] leading-snug">{q.text}</h2>
          <p className="mt-1 text-xs leading-snug text-[#A5ACBF]">
            De onderste plek is net zo leuk als de bovenste: vertel ook waarom {couples ? 'een stel' : 'iemand'} hier juist níét past.
          </p>
        </div>
      </div>

      {/* Wel gebruikt */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] px-0.5">
          <span className="font-semibold text-[#F2C94C]">
            Wel gebruikt ({draft.order.length}) · {top} → {bottom}
          </span>
          {draft.order.length > 0 && (
            <button
              type="button"
              onClick={() => update([], {})}
              className="text-[#949BB0] hover:text-[#F6F4EE] flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Leegmaken
            </button>
          )}
        </div>
        <div
          ref={usedRef}
          className={`rounded-2xl border p-2 min-h-[118px] flex flex-col gap-2 transition-colors ${
            target?.list === 'used' ? 'bg-[#192036] border-[#F2C94C]' : 'bg-[#121625] border-white/10'
          }`}
        >
          {draft.order.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-center px-3 py-5 text-xs text-[#7D859B]">
              Tik op + of houd {couples ? 'een stel even vast en sleep het' : 'een vriend even vast en sleep hem'} hierheen. Zet er minstens{' '}
              {MIN_PRERANK} in volgorde.
            </div>
          ) : (
            draft.order.map((id, idx) => {
              const f = friends[id];
              if (!f) return null;
              const insertBefore = target?.list === 'used' && target.insertIndex === idx;
              return (
                <div key={id} className="contents">
                  {insertBefore && <div className="h-1 rounded-full bg-[#F2C94C] mx-1" />}
                  <div
                    data-used-row="true"
                    onPointerDown={(e) => startDrag(e, id, e.currentTarget)}
                    onContextMenu={(e) => e.preventDefault()}
                    style={noCallout}
                    className={`rounded-xl bg-[#181D2C] border p-2 space-y-1.5 transition-all cursor-grab active:cursor-grabbing ${
                      drag?.id === id ? 'opacity-35 border-white/10' : pressing === id ? 'scale-[0.98] border-[#F2C94C]/70' : 'border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-6 h-6 rounded-lg font-mono text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums ${
                          idx === 0 ? 'bg-[#F2C94C] text-[#0A0C12]' : 'bg-white/8 text-[#E2DFD7]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div data-grip="true" className="flex items-center gap-1.5 py-1 pr-2">
                        <GripVertical className="w-4 h-4 text-[#7D859B] shrink-0" aria-hidden="true" />
                        <Face friends={friends} id={id} size="xs" />
                      </div>
                      <span className="font-display font-semibold text-sm leading-tight text-[#F6F4EE] flex-1 min-w-0 break-words">{f.name}</span>
                      <button
                        type="button"
                        onClick={() => remove(id)}
                        aria-label={`Haal ${f.name} uit je volgorde`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-rose-300/80 hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={draft.notes[id] ?? ''}
                      maxLength={280}
                      onChange={(e) => setNote(id, e.target.value)}
                      placeholder={`Waarom ${f.name}${idx > 0 && idx === draft.order.length - 1 && missing === 0 ? ' onderaan' : ''}? (optioneel)`}
                      className="w-full rounded-lg bg-[#0D101A] border border-white/8 focus:border-[#F2C94C]/60 focus:outline-none px-2.5 py-1.5 text-[16px] leading-5 text-[#F6F4EE] placeholder:text-[#666E85] placeholder:text-xs select-text"
                    />
                  </div>
                </div>
              );
            })
          )}
          {target?.list === 'used' && target.insertIndex === draft.order.length && draft.order.length > 0 && (
            <div className="h-1 rounded-full bg-[#F2C94C] mx-1" />
          )}
        </div>
      </div>

      {/* Niet gebruikt */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] px-0.5 text-[#949BB0]">
          <span>
            Niet gebruikt ({unused.length}
            {couples && (unused.length === 1 ? ' stel' : ' stellen')})
          </span>
          <span>Tik + of houd vast en sleep</span>
        </div>
        <div
          ref={unusedRef}
          className={`rounded-2xl border p-2 grid ${couples ? 'grid-cols-1' : 'grid-cols-2'} gap-1.5 transition-colors ${
            target?.list === 'unused' ? 'bg-[#1A2033] border-[#F2C94C]/60' : 'bg-[#0F1320] border-white/8'
          }`}
        >
          {unused.length === 0 ? (
            <div className="col-span-full py-3 text-center text-xs text-[#7D859B]">{couples ? 'Alle stellen staan' : 'Iedereen staat'} in je volgorde.</div>
          ) : (
            unused.map((id) => (
              <div
                key={id}
                onPointerDown={(e) => startDrag(e, id, e.currentTarget)}
                onContextMenu={(e) => e.preventDefault()}
                style={noCallout}
                className={`rounded-xl bg-[#161B2B] border pl-1 pr-1.5 py-1 flex items-center gap-1.5 transition-all cursor-grab active:cursor-grabbing ${
                  drag?.id === id ? 'opacity-35 border-white/8' : pressing === id ? 'scale-[0.97] border-[#F2C94C]/70' : 'border-white/8'
                }`}
              >
                <div data-grip="true" className="flex items-center gap-0.5 py-1 pl-0.5 pr-1">
                  <GripVertical className="w-3.5 h-3.5 text-[#7D859B] shrink-0" aria-hidden="true" />
                  <Face friends={friends} id={id} size="xs" />
                </div>
                <span className="font-display font-medium text-xs text-[#F6F4EE] flex-1 truncate">{friends[id].name}</span>
                <button
                  type="button"
                  onClick={() => add(id)}
                  aria-label={`Voeg ${friends[id].name} toe aan je volgorde`}
                  className="w-8 h-8 rounded-lg bg-white/8 hover:bg-[#F2C94C] hover:text-[#0A0C12] text-[#C7C3B8] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="space-y-1 pt-1">
        {error && <div className="text-center text-[11px] text-rose-300">{error}</div>}
        {entry && !draft.dirty && (
          <div className="text-center text-[11px] text-[#7D859B]">
            Laatst opgeslagen {savedLabel(entry.savedAt)} ({entry.order.length} in volgorde)
          </div>
        )}
        {draft.dirty && missing > 0 && draft.order.length > 0 && (
          <div className="text-center text-[11px] text-[#7D859B]">Je concept blijft op deze telefoon bewaard tot je opslaat.</div>
        )}
        <div className="text-center text-[11px] text-[#7D859B]">Anoniem. Je opmerkingen gebruiken we op de avond zelf, zonder jouw naam.</div>
      </div>

      {/* Opslaan en verder: blijft onderaan in beeld (na feedback: niet helemaal naar beneden hoeven scrollen) */}
      <div className="sticky bottom-0 z-20 -mx-4 mt-auto px-4 pt-2.5 pb-[max(env(safe-area-inset-bottom),0.75rem)] bg-[#0D101A]/95 backdrop-blur border-t border-white/8">
        {filled || justSaved ? (
          <div className="flex gap-2">
            <div className="flex-1 min-h-[48px] rounded-2xl bg-emerald-500/15 border border-emerald-500/45 text-emerald-300 font-display font-bold text-sm flex items-center justify-center gap-1.5">
              <Check className="w-4 h-4" />
              Opgeslagen
            </div>
            {next !== null ? (
              <button
                type="button"
                onClick={() => goTo(next)}
                className="flex-[1.4] min-h-[48px] rounded-2xl bg-[#F2C94C] hover:bg-[#F5D46B] active:scale-[0.98] text-[#0A0C12] font-display font-bold text-base flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                Volgende vraag
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={back}
                className="flex-[1.4] min-h-[48px] rounded-2xl bg-white/8 hover:bg-white/14 text-[#F6F4EE] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                Klaar, terug
              </button>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={save}
            disabled={!canSave || saving}
            className="w-full min-h-[48px] rounded-2xl font-display font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer bg-[#F2C94C] hover:bg-[#F5D46B] active:scale-[0.98] text-[#0A0C12] disabled:bg-[#1A1F2E] disabled:text-[#7D859B] disabled:cursor-not-allowed disabled:active:scale-100"
          >
            <Save className="w-4 h-4" />
            {saving
              ? 'Opslaan…'
              : missing > 0 && draft.order.length > 0
                ? `Nog ${missing} te gaan`
                : missing > 0
                  ? `Rank minstens ${MIN_PRERANK} ${couples ? 'stellen' : 'vrienden'}`
                  : draft.order.length === 0
                    ? 'Wissen opslaan'
                    : `Opslaan voor ${view.me.name}`}
          </button>
        )}
      </div>

      {drag && friends[drag.id] && (
        <div
          style={{ position: 'fixed', left: drag.x - drag.offsetX, top: drag.y - drag.offsetY, width: Math.min(drag.width, 280), pointerEvents: 'none', zIndex: 60 }}
          className="rounded-xl bg-[#21283D] border border-[#F2C94C] px-3 py-2 shadow-2xl shadow-black/70 flex items-center gap-2.5"
        >
          <Face friends={friends} id={drag.id} size="xs" />
          <span className="font-display font-bold text-sm text-[#F6F4EE]">{friends[drag.id].name}</span>
        </div>
      )}
    </div>
  );
}
