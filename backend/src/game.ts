// De spelstand en alle fase-overgangen. Eén object in het geheugen; na elke wijziging
// persist() en notify().

import type { Couple } from './config/couples';
import type { Player } from './config/players';
import type { ConfiguredQuestion } from './config/questions';
import { TAP_FROM } from './config/settings';
import type { Friends, HostView, InputMode, Phase, PlayerView, PreRankings, QuestionTarget, RankMode, RevealAnswer, RevealView, StandingRow, ViewItem } from './types';
import { cleanPreRank, countFilled, optionsOf, ownPreRanks } from './prerank';
import { Score, ZERO_SCORE, groupOrder, isPermutation, rankStandings, scoreAnswer } from './scoring';
import { shuffle, shuffleNotIdentity } from './shuffle';

export interface Answer {
  order: number[];
  submittedAt: number;
}

export interface QuestionResult {
  correctOrder: number[] | null;
  skipped: boolean;
  scores: Record<string, Score>;
}

export interface GameState {
  phase: Phase;
  questionIndex: number;
  startedAt: number | null;
  deadline: number | null;
  joined: Record<string, number>;
  answers: Record<number, Record<string, Answer>>;
  results: Record<number, QuestionResult>;
  /** stap van de onthulling; ontbreekt in oude bestanden */
  revealStep: number;
}

export type AnswerError = 'not_accepting' | 'already_answered' | 'invalid_order';
export type PreRankError = 'not_accepting' | 'invalid_prerank';
export type HostAction = 'next' | 'back' | 'skip' | 'reset' | 'reveal_all' | 'reveal_top3';

export function freshState(joined: Record<string, number> = {}): GameState {
  return { phase: 'teaser', questionIndex: -1, startedAt: null, deadline: null, joined, answers: {}, results: {}, revealStep: 0 };
}

interface GameOptions {
  now?: () => number;
  persist?: (state: GameState) => void;
  initial?: GameState | null;
  /** stellen voor vragen met target 'couples' */
  couples?: Couple[];
  /** alles of een selectie ranken; bepaalt hier alleen de regels voor het vooraf ranken */
  rankMode?: RankMode;
  /** vooraf-rankings: eigen bestand, los van de spelstand */
  preRanks?: PreRankings;
  persistPreRanks?: (rankings: PreRankings) => void;
}

export class Game {
  state: GameState;
  private listeners = new Set<() => void>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private now: () => number;
  private persist: (state: GameState) => void;
  private couples: Couple[];
  private rankMode: RankMode;
  /** de langste vraag bepaalt de invoer voor het hele spel */
  private input: InputMode;
  preRanks: PreRankings;
  private persistPreRanks: (rankings: PreRankings) => void;

  constructor(
    private players: Player[],
    private questions: ConfiguredQuestion[],
    opts: GameOptions = {}
  ) {
    this.now = opts.now ?? Date.now;
    this.persist = opts.persist ?? (() => {});
    this.couples = opts.couples ?? [];
    this.rankMode = opts.rankMode ?? 'selection';
    this.input = questions.some((q) => q.items.length >= TAP_FROM) ? 'tap' : 'drag';
    this.preRanks = opts.preRanks ?? {};
    this.persistPreRanks = opts.persistPreRanks ?? (() => {});
    this.state = opts.initial ? { ...opts.initial, revealStep: opts.initial.revealStep ?? 0 } : freshState();
  }

  // ---------- plumbing ----------

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private changed(): void {
    this.persist(this.state);
    for (const l of this.listeners) l();
  }

  /** Na opstarten: een lopende vraag loopt door tot dezelfde deadline, of eindigt direct */
  resume(): void {
    if (this.state.phase === 'question') this.schedule();
  }

  private schedule(): void {
    this.clearTimer();
    const delay = Math.max(0, (this.state.deadline ?? 0) - this.now());
    this.timer = setTimeout(() => this.endQuestion(), delay);
  }

  private clearTimer(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  private get current(): ConfiguredQuestion | undefined {
    return this.questions[this.state.questionIndex];
  }

  /** Aantal stappen van de onthulling van de huidige vraag */
  revealSteps(): number {
    const q = this.current;
    const result = this.state.results[this.state.questionIndex];
    if (!q || !result?.correctOrder) return 0;
    return q.items.length * (q.quips ? 2 : 1);
  }

  /** Stap waar de top 3 begint: met zinnen staat die van plek 3 er dan, zonder zinnen is alles onder de top 3 open */
  private top3Step(): number | null {
    const q = this.current;
    const n = q?.items.length ?? 0;
    if (!q || n <= 3 || this.revealSteps() === 0) return null;
    return q.quips ? (n - 3) * 2 + 1 : n - 3;
  }

  // ---------- acties ----------

  join(playerId: string): void {
    if (this.state.joined[playerId] !== undefined) return;
    this.state.joined[playerId] = this.now();
    this.changed();
  }

  participants(): string[] {
    const { startedAt, joined } = this.state;
    if (startedAt === null) return [];
    return this.players.filter((p) => joined[p.id] !== undefined && joined[p.id] <= startedAt).map((p) => p.id);
  }

  hostAction(action: HostAction): 'invalid_action' | null {
    const s = this.state;
    if (action === 'reset') {
      this.clearTimer();
      this.state = freshState(s.joined);
      this.changed();
      return null;
    }
    if (action === 'reveal_all') {
      if (s.phase !== 'reveal') return 'invalid_action';
      s.revealStep = Math.max(s.revealStep, this.revealSteps());
      this.changed();
      return null;
    }
    if (action === 'reveal_top3') {
      const target = this.top3Step();
      if (s.phase !== 'reveal' || target === null || s.revealStep >= target) return 'invalid_action';
      s.revealStep = target;
      this.changed();
      return null;
    }
    if (action === 'back') {
      // Eén stap terug, alleen waar dat niets ongedaan maakt: geen lopende of gesloten vraag heropenen
      const result = s.results[s.questionIndex];
      if (s.phase === 'lobby') s.phase = 'teaser';
      else if (s.phase === 'reveal' && s.revealStep > 0) s.revealStep -= 1;
      else if (s.phase === 'standings' && result && !result.skipped) {
        const steps = this.revealSteps();
        s.phase = 'reveal';
        s.revealStep = steps === 0 ? 0 : steps + 1;
      } else if (s.phase === 'final') s.phase = 'standings';
      else return 'invalid_action';
      this.changed();
      return null;
    }
    if (action === 'skip') {
      if (s.phase !== 'question') return 'invalid_action';
      this.clearTimer();
      s.results[s.questionIndex] = { correctOrder: null, skipped: true, scores: {} };
      s.phase = 'standings';
      this.changed();
      return null;
    }
    // next
    switch (s.phase) {
      case 'teaser':
        s.phase = 'lobby';
        this.changed();
        return null;
      case 'lobby':
        this.startQuestion(0);
        return null;
      case 'question':
        this.endQuestion();
        return null;
      case 'reveal': {
        const steps = this.revealSteps();
        // na de laatste plek nog één stap: de ronde-punten; daarna de tussenstand
        if (steps === 0 || s.revealStep >= steps + 1) s.phase = 'standings';
        else s.revealStep += 1;
        this.changed();
        return null;
      }
      case 'standings':
        if (s.questionIndex + 1 < this.questions.length) this.startQuestion(s.questionIndex + 1);
        else {
          s.phase = 'final';
          this.changed();
        }
        return null;
      default:
        return 'invalid_action';
    }
  }

  private startQuestion(index: number): void {
    const s = this.state;
    const now = this.now();
    s.phase = 'question';
    s.questionIndex = index;
    s.startedAt = now;
    s.deadline = now + this.questions[index].seconds * 1000;
    s.answers[index] = {};
    s.revealStep = 0;
    delete s.results[index];
    this.schedule();
    this.changed();
  }

  submitAnswer(playerId: string, questionIndex: number, order: unknown): AnswerError | null {
    const s = this.state;
    const q = this.current;
    if (s.phase !== 'question' || !q || questionIndex !== s.questionIndex || this.now() >= (s.deadline ?? 0)) return 'not_accepting';
    if (!this.participants().includes(playerId)) return 'not_accepting';
    if (s.answers[s.questionIndex]?.[playerId]) return 'already_answered';
    if (!isPermutation(order, q.items.length)) return 'invalid_order';

    s.answers[s.questionIndex][playerId] = { order, submittedAt: this.now() };
    const answered = Object.keys(s.answers[s.questionIndex]);
    if (this.participants().every((id) => answered.includes(id))) this.endQuestion();
    else this.changed();
    return null;
  }

  private endQuestion(): void {
    const s = this.state;
    const q = this.current;
    if (s.phase !== 'question' || !q) return;
    this.clearTimer();
    const answers = s.answers[s.questionIndex] ?? {};
    const correctOrder =
      q.kind === 'fixed' ? q.items.map((_, i) => i) : groupOrder(Object.values(answers).map((a) => a.order), q.items.length);
    const scores: Record<string, Score> = {};
    for (const id of this.participants()) {
      const a = answers[id];
      scores[id] = a && correctOrder ? scoreAnswer(a.order, correctOrder, s.startedAt!, s.deadline!, a.submittedAt) : { ...ZERO_SCORE };
    }
    s.results[s.questionIndex] = { correctOrder, skipped: false, scores };
    s.phase = 'reveal';
    s.revealStep = 0;
    this.changed();
  }

  /** Vooraf-ranking opslaan; alleen in de teaser. Lege order = wissen. Reset raakt dit niet. */
  submitPreRank(playerId: string, body: unknown): { error: PreRankError } | { savedAt: number } {
    if (this.state.phase !== 'teaser') return { error: 'not_accepting' };
    const q = this.questions.find((x) => x.id === (body as { questionId?: unknown } | null)?.questionId);
    const clean = q ? cleanPreRank(body, this.optionsOf(q), this.questionIds(), this.rankMode) : null;
    if (!clean) return { error: 'invalid_prerank' };
    const own = (this.preRanks[playerId] ??= {});
    let savedAt = 0;
    if (clean.order.length === 0) delete own[clean.questionId];
    else {
      savedAt = this.now();
      own[clean.questionId] = { order: clean.order, notes: clean.notes, savedAt };
    }
    this.persistPreRanks(this.preRanks);
    for (const l of this.listeners) l();
    return { savedAt };
  }

  private targetOf(q: ConfiguredQuestion): QuestionTarget {
    return q.target ?? 'players';
  }

  /** Waaruit deelnemers bij het vooraf ranken kiezen */
  private optionsOf(q: ConfiguredQuestion): string[] {
    return optionsOf(q, this.players, this.couples);
  }

  /** Vaste, neutrale kaartvolgorde per speler: verraadt de juiste volgorde niet en stuurt niet iedereen naar dezelfde eerste keus */
  private shuffledOptions(q: ConfiguredQuestion, playerId: string): string[] {
    const options = this.optionsOf(q);
    return shuffle(options.length, `prerank-${q.id}-${playerId}`).map((i) => options[i]);
  }

  private questionIds(): string[] {
    return this.questions.map((q) => q.id);
  }

  // ---------- views ----------

  private standings(): StandingRow[] {
    const s = this.state;
    // tijdens de onthulling telt de huidige vraag nog niet mee, anders verraadt de stand de punten
    const hideCurrent = s.phase === 'reveal' && s.revealStep < this.revealSteps();
    const last = s.phase === 'question' || hideCurrent ? undefined : s.results[s.questionIndex];
    const totals = this.players
      .filter((p) => s.joined[p.id] !== undefined)
      .map((p) => ({
        playerId: p.id,
        name: p.name,
        total: Object.entries(s.results).reduce(
          (sum, [i, r]) => (hideCurrent && Number(i) === s.questionIndex ? sum : sum + (r.scores[p.id]?.total ?? 0)),
          0
        ),
        round: last?.scores[p.id]?.total ?? 0
      }));
    return rankStandings(totals);
  }

  private items(order: number[]): ViewItem[] {
    const q = this.current!;
    return order.map((id) => ({ id, playerId: q.items[id] }));
  }

  /** Naam en avatar van alle spelers en stellen; nooit tokens */
  private friends(): Friends {
    const friends: Friends = Object.fromEntries(this.players.map((p) => [p.id, { name: p.name, avatar: p.avatar }]));
    for (const c of this.couples) friends[c.id] = { name: c.name, avatar: friends[c.members[0]].avatar, members: c.members };
    return friends;
  }

  /** Alleen wat al onthuld is. Plekken gaan open van de laatste naar plek 1. */
  private revealView(): { view: RevealView; correct: string[] | null } {
    const q = this.current!;
    const result = this.state.results[this.state.questionIndex];
    const correct = result?.correctOrder ? result.correctOrder.map((i) => q.items[i]) : null;
    const n = q.items.length;
    const step = this.state.revealStep;
    const steps = this.revealSteps();
    const hasQuips = Boolean(q.quips);
    const places = (correct ?? []).map((playerId, idx) => {
      const k = n - (idx + 1); // 0 = laatste plek
      const quipShown = hasQuips && step >= 2 * k + 1;
      const playerShown = hasQuips ? step >= 2 * k + 2 : step >= k + 1;
      return { rank: idx + 1, quip: quipShown ? q.quips![idx] : null, playerId: playerShown ? playerId : null };
    });
    return {
      view: { text: q.text, subtitle: q.subtitle, kind: q.kind, target: this.targetOf(q), labels: q.labels, hasQuips, step, steps, canJumpToTop3: step < (this.top3Step() ?? 0), complete: step >= steps, places },
      correct
    };
  }

  private orderAsPlayers(order: number[] | undefined): string[] | null {
    const q = this.current!;
    return order ? order.map((i) => q.items[i]) : null;
  }

  private startOrder(seed: string): number[] {
    const q = this.current!;
    return q.kind === 'fixed' ? shuffleNotIdentity(q.items.length, seed) : shuffle(q.items.length, seed);
  }

  private base() {
    return {
      serverNow: this.now(),
      phase: this.state.phase,
      friends: this.friends(),
      questionNumber: this.state.questionIndex + 1,
      questionCount: this.questions.length,
      input: this.input
    };
  }

  playerView(playerId: string): PlayerView {
    const s = this.state;
    const me = this.players.find((p) => p.id === playerId)!;
    const standings = this.standings();
    const mine = standings.find((r) => r.playerId === playerId);
    const view: PlayerView = {
      ...this.base(),
      me: { id: me.id, name: me.name, tagline: me.tagline, avatar: me.avatar },
      myTotal: mine?.total ?? 0,
      myRank: mine?.rank ?? standings.length,
      playerCount: standings.length,
      standings
    };
    if (s.phase === 'teaser') {
      view.preRank = {
        mode: this.rankMode,
        questions: this.questions.map((q) => ({
          id: q.id,
          text: q.text,
          subtitle: q.subtitle,
          target: this.targetOf(q),
          options: this.shuffledOptions(q, playerId),
          labels: q.labels
        })),
        mine: ownPreRanks(this.preRanks, playerId, this.questionIds())
      };
    }
    const q = this.current;
    if (s.phase === 'question' && q) {
      view.question = {
        text: q.text,
        subtitle: q.subtitle,
        kind: q.kind,
        target: this.targetOf(q),
        labels: q.labels,
        items: this.items(this.startOrder(`${playerId}:${s.questionIndex}`)),
        startedAt: s.startedAt!,
        deadline: s.deadline!,
        participating: this.participants().includes(playerId),
        myAnswer: s.answers[s.questionIndex]?.[playerId]?.order ?? null
      };
    }
    let resultVisible = s.phase === 'standings' || s.phase === 'final';
    if (s.phase === 'reveal' && q && s.results[s.questionIndex]) {
      const { view: rv, correct } = this.revealView();
      view.reveal = {
        ...rv,
        myOrder: this.orderAsPlayers(s.answers[s.questionIndex]?.[playerId]?.order),
        correctOrder: rv.complete ? correct : null
      };
      resultVisible = rv.complete; // eigen punten pas als alles onthuld is
    }
    if (resultVisible && s.questionIndex >= 0) {
      // null = geen antwoord, niet meegedaan of overgeslagen
      const answered = s.answers[s.questionIndex]?.[playerId] !== undefined;
      view.myResult = answered ? (s.results[s.questionIndex]?.scores[playerId] ?? null) : null;
    }
    return view;
  }

  hostView(): HostView {
    const s = this.state;
    const view: HostView = {
      ...this.base(),
      players: this.players.map((p) => ({ id: p.id, name: p.name, joined: s.joined[p.id] !== undefined })),
      standings: this.standings()
    };
    if (s.phase === 'teaser') view.preRankCounts = countFilled(
        this.preRanks,
        this.players.map((p) => p.id),
        this.questions.map((q) => ({ id: q.id, options: this.optionsOf(q) })),
        this.rankMode
      );
    const q = this.current;
    if (s.phase === 'question' && q) {
      view.question = {
        text: q.text,
        subtitle: q.subtitle,
        kind: q.kind,
        target: this.targetOf(q),
        labels: q.labels,
        items: this.items(this.startOrder(`host:${s.questionIndex}`)),
        startedAt: s.startedAt!,
        deadline: s.deadline!,
        answered: Object.keys(s.answers[s.questionIndex] ?? {}),
        participants: this.participants()
      };
    }
    const result = s.results[s.questionIndex];
    if (s.phase === 'reveal' && q && result) {
      const answers = s.answers[s.questionIndex] ?? {};
      const { view: rv, correct } = this.revealView();
      view.reveal = { ...rv, showScores: rv.step >= rv.steps + 1 };
      if (rv.complete) {
        view.reveal.correctOrder = correct;
        view.reveal.answers = Object.entries(result.scores).map(
          ([playerId, score]): RevealAnswer => ({
            playerId,
            order: this.orderAsPlayers(answers[playerId]?.order),
            seconds: answers[playerId] ? Math.round((answers[playerId].submittedAt - s.startedAt!) / 100) / 10 : null,
            ...score
          })
        );
      }
    }
    if (s.phase === 'standings' && result?.skipped) view.skipped = true;
    return view;
  }
}
