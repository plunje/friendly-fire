// Views die de server via SSE naar de schermen stuurt.
// De frontend importeert dit bestand rechtstreeks; geen runtime-code hier, en nooit tokens.

export type Phase = 'teaser' | 'lobby' | 'question' | 'reveal' | 'standings' | 'final';
export type QuestionKind = 'fixed' | 'group';
/** waar een vraag over gaat: losse deelnemers of stellen */
export type QuestionTarget = 'players' | 'couples';
/** alle opties van een vraag rangschikken, of een selectie (config/settings.ts) */
export type RankMode = 'all' | 'selection';
/** volgorde aantikken of slepen; één manier voor het hele spel */
export type InputMode = 'tap' | 'drag';

export type HairStyle = 'spiky' | 'bob' | 'curly' | 'bun' | 'cap' | 'wavy' | 'quiff' | 'braids' | 'bald' | 'pixie';
export type Accessory =
  | 'cycling-glasses'
  | 'round-glasses'
  | 'beanie'
  | 'earrings'
  | 'beard'
  | 'cat-glasses'
  | 'sunglasses-top'
  | 'freckles'
  | 'mustache-glasses'
  | 'headphones';

/** Kenmerken van een getekende avatar; kleuren als #RRGGBB */
export interface Avatar {
  skinTone: string;
  hairColor: string;
  hairStyle: HairStyle;
  accessory: Accessory;
  shirtColor: string;
  accentColor: string;
  bgTone: string;
}

export interface Friend {
  name: string;
  /** bij een stel die van het eerste lid; alleen bgTone wordt gebruikt */
  avatar: Avatar;
  /** alleen bij een stel: speler-id's van de twee leden */
  members?: [string, string];
}

/** speler-id of stel-id → naam en avatar */
export type Friends = Record<string, Friend>;

/** id = index van het element in de config; playerId = wie het element is (stel-id bij target 'couples') */
export interface ViewItem {
  id: number;
  playerId: string;
}

export interface ScoreView {
  positionPoints: number;
  speedBonus: number;
  total: number;
}

export interface RevealPlace {
  /** 1 = hoogste plek */
  rank: number;
  /** null: nog verborgen, of de vraag heeft geen zinnen */
  quip: string | null;
  /** null: nog verborgen */
  playerId: string | null;
}

export interface RevealView {
  text: string;
  subtitle?: string;
  kind: QuestionKind;
  target: QuestionTarget;
  labels?: [string, string];
  hasQuips: boolean;
  step: number;
  steps: number;
  /** de host kan doorspringen naar de top 3 (actie reveal_top3) */
  canJumpToTop3: boolean;
  complete: boolean;
  /** plek 1 eerst; leeg als er geen juiste volgorde is (groepsvraag zonder antwoorden) */
  places: RevealPlace[];
}

/** Eén vooraf-ranking van één deelnemer voor één vraag */
export interface PreRankEntry {
  /** speler- of stel-id's, plek 1 eerst; bij 'all' alle opties van de vraag, bij 'selection' minstens 3 */
  order: string[];
  /** speler-id → opmerking; alleen voor id's in order */
  notes: Record<string, string>;
  /** ms sinds epoch, gezet door de server */
  savedAt: number;
}

/** deelnemer-id → vraag-id → ranking */
export type PreRankings = Record<string, Record<string, PreRankEntry>>;

export interface PreRankQuestion {
  id: string;
  text: string;
  subtitle?: string;
  target: QuestionTarget;
  /** id's waaruit de deelnemer kiest */
  options: string[];
  labels?: [string, string];
}

/** Een inzending zonder invuller en tijd (anoniem voor de organisatie) */
export interface PreRankAnonEntry {
  order: string[];
  notes: Record<string, string>;
}

/** Per gerankte persoon binnen één vraag */
export interface PreRankSummaryRow {
  playerId: string;
  count: number;
  avg: number;
  /** oplopend */
  places: number[];
  /** alfabetisch, zonder naam van de invuller */
  notes: string[];
}

/** GET /api/host/:token/prerankings: anoniem, per vraag */
export interface PreRankExport {
  exportedAt: number;
  players: { id: string; name: string }[];
  couples: { id: string; name: string }[];
  /** speler-id → aantal ingevulde vragen (alleen hoeveel, niet wat) */
  filled: Record<string, number>;
  questions: {
    /** null: staat niet meer in de config */
    nr: number | null;
    id: string;
    text: string;
    subtitle?: string;
    /** null: vraag staat niet meer in de config */
    target: QuestionTarget | null;
    submissions: number;
    /** gesorteerd op inhoud, niet op invuller of tijd */
    entries: PreRankAnonEntry[];
    summary: PreRankSummaryRow[];
  }[];
}

export interface PlayerView {
  serverNow: number;
  me: { id: string; name: string; tagline?: string; avatar: Avatar };
  friends: Friends;
  phase: Phase;
  questionNumber: number;
  questionCount: number;
  input: InputMode;
  question?: {
    text: string;
    subtitle?: string;
    kind: QuestionKind;
    target: QuestionTarget;
    labels?: [string, string];
    items: ViewItem[];
    startedAt: number;
    deadline: number;
    participating: boolean;
    myAnswer: number[] | null;
  };
  reveal?: RevealView & {
    /** eigen ingezonden volgorde als speler-id's; null = geen antwoord */
    myOrder: string[] | null;
    /** juiste volgorde als speler-id's; alleen als complete */
    correctOrder: string[] | null;
  };
  /** in reveal alleen als complete; null = geen antwoord */
  myResult?: ScoreView | null;
  myTotal: number;
  myRank: number;
  playerCount: number;
  standings: StandingRow[];
  /** alleen in de teaser: vooraf ranken */
  preRank?: { mode: RankMode; questions: PreRankQuestion[]; mine: Record<string, PreRankEntry> };
}

export interface StandingRow {
  playerId: string;
  name: string;
  total: number;
  rank: number;
  /** punten van de laatst gespeelde vraag */
  round: number;
}

export interface RevealAnswer extends ScoreView {
  playerId: string;
  /** ingezonden volgorde als speler-id's; null = geen antwoord */
  order: string[] | null;
  /** seconden na de start dat het antwoord binnenkwam */
  seconds: number | null;
}

export interface HostView {
  serverNow: number;
  phase: Phase;
  questionNumber: number;
  questionCount: number;
  friends: Friends;
  /** joined = link geopend */
  players: { id: string; name: string; joined: boolean }[];
  question?: {
    text: string;
    subtitle?: string;
    kind: QuestionKind;
    target: QuestionTarget;
    labels?: [string, string];
    items: ViewItem[];
    startedAt: number;
    deadline: number;
    answered: string[];
    participants: string[];
  };
  reveal?: RevealView & {
    /** step = steps + 1: de ronde-punten staan op het scherm */
    showScores: boolean;
    /** alleen als complete */
    answers?: RevealAnswer[];
    correctOrder?: string[] | null;
  };
  standings: StandingRow[];
  skipped?: boolean;
  /** alleen in de teaser: speler-id → aantal ingevulde vragen; nooit de inhoud */
  preRankCounts?: Record<string, number>;
}
