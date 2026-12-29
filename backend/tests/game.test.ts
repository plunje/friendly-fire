import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Player } from '../src/config/players';
import type { Avatar } from '../src/types';
import type { ConfiguredQuestion } from '../src/config/questions';
import { Game, GameState } from '../src/game';
import { loadState, saveState } from '../src/store';

const avatar: Avatar = {
  skinTone: '#F1C6A8',
  hairColor: '#3B2820',
  hairStyle: 'spiky',
  accessory: 'beard',
  shirtColor: '#D94336',
  accentColor: '#EF4444',
  bgTone: '#2A161B'
};
const player = (id: string): Player => ({ id, name: id.toUpperCase(), token: `token-${id.repeat(8)}`, tagline: `tagline ${id}`, avatar });
const players: Player[] = ['a', 'b', 'c', 'd', 'e'].map(player);

const questions: ConfiguredQuestion[] = [
  { id: 'q1', text: 'vast 4', kind: 'fixed', items: ['a', 'b', 'c', 'd'], seconds: 30 },
  { id: 'q2', text: 'groep', kind: 'group', items: ['a', 'b', 'c', 'd'], seconds: 30 },
  { id: 'q3', text: 'vast 5', kind: 'fixed', items: ['a', 'b', 'c', 'd', 'e'], seconds: 10 }
];

/** Nieuw spel, al door de teaser heen naar de lobby */
function newGame(initial?: GameState | null) {
  const g = new Game(players, questions, { initial });
  if (!initial) g.hostAction('next');
  return g;
}

/** Klik door de hele onthulling naar de tussenstand */
function toStandings(g: Game) {
  for (let i = 0; i < 20 && g.state.phase === 'reveal'; i++) g.hostAction('next');
  expect(g.state.phase).toBe('standings');
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(1_000_000);
});

afterEach(() => {
  jest.useRealTimers();
});

describe('fases', () => {
  it('speelt drie vragen van lobby tot eindstand', () => {
    const g = newGame();
    g.join('a');
    g.join('b');
    expect(g.state.phase).toBe('lobby');

    // vraag 1: a direct alles goed, b na de helft één wissel
    jest.advanceTimersByTime(1);
    g.hostAction('next');
    expect(g.state.phase).toBe('question');
    expect(g.submitAnswer('a', 0, [0, 1, 2, 3])).toBeNull();
    jest.advanceTimersByTime(15_000);
    expect(g.submitAnswer('b', 0, [1, 0, 2, 3])).toBeNull();
    // iedereen klaar → direct uitslag
    expect(g.state.phase).toBe('reveal');
    expect(g.state.results[0].scores.a).toEqual({ positionPoints: 400, speedBonus: 100, total: 500 });
    expect(g.state.results[0].scores.b).toEqual({ positionPoints: 300, speedBonus: 38, total: 338 });

    toStandings(g);
    expect(g.hostView().standings.map((r) => [r.playerId, r.total, r.rank, r.round])).toEqual([
      ['a', 500, 1, 500],
      ['b', 338, 2, 338]
    ]);

    // vraag 2 (groep): alleen a antwoordt; tijd loopt af
    g.hostAction('next');
    expect(g.state.questionIndex).toBe(1);
    g.submitAnswer('a', 1, [3, 2, 1, 0]);
    jest.advanceTimersByTime(30_000);
    expect(g.state.phase).toBe('reveal');
    expect(g.state.results[1].correctOrder).toEqual([3, 2, 1, 0]);
    expect(g.state.results[1].scores.a.positionPoints).toBe(400);
    expect(g.state.results[1].scores.b).toEqual({ positionPoints: 0, speedBonus: 0, total: 0 });
    // op de telefoon: pas na de onthulling, en dan "geen antwoord", niet "+0"
    expect(g.playerView('b').myResult).toBeUndefined();
    g.hostAction('reveal_all');
    expect(g.playerView('b').myResult).toBeNull();
    expect(g.playerView('a').myResult?.positionPoints).toBe(400);

    // vraag 3: host stopt hem vroeg, niemand antwoordde
    toStandings(g);
    g.hostAction('next');
    expect(g.state.questionIndex).toBe(2);
    g.hostAction('next');
    expect(g.state.phase).toBe('reveal');

    toStandings(g);
    g.hostAction('next');
    expect(g.state.phase).toBe('final');
    expect(g.hostAction('next')).toBe('invalid_action');

    const totalA = Object.values(g.state.results).reduce((s, r) => s + (r.scores.a?.total ?? 0), 0);
    expect(g.playerView('a').myTotal).toBe(totalA);
    expect(g.playerView('a').myRank).toBe(1);
  });

  it('laat een speler die tijdens een vraag aansluit pas de volgende vraag meedoen', () => {
    const g = newGame();
    g.join('a');
    jest.advanceTimersByTime(1);
    g.hostAction('next');
    jest.advanceTimersByTime(1);
    g.join('c');
    expect(g.playerView('c').question?.participating).toBe(false);
    expect(g.submitAnswer('c', 0, [0, 1, 2, 3])).toBe('not_accepting');
    // a is de enige deelnemer: zijn antwoord beëindigt de vraag
    g.submitAnswer('a', 0, [0, 1, 2, 3]);
    expect(g.state.phase).toBe('reveal');
    expect(g.state.results[0].scores.c).toBeUndefined();
  });

  it('weigert ongeldige en dubbele antwoorden', () => {
    const g = newGame();
    g.join('a');
    g.join('b');
    jest.advanceTimersByTime(1);
    g.hostAction('next');
    expect(g.submitAnswer('a', 0, [0, 1, 2])).toBe('invalid_order');
    expect(g.submitAnswer('a', 0, [0, 0, 1, 2])).toBe('invalid_order');
    expect(g.submitAnswer('a', 1, [0, 1, 2, 3])).toBe('not_accepting');
    expect(g.submitAnswer('a', 0, [3, 2, 1, 0])).toBeNull();
    expect(g.submitAnswer('a', 0, [0, 1, 2, 3])).toBe('already_answered');
    expect(g.state.answers[0].a.order).toEqual([3, 2, 1, 0]);
  });

  it('verraadt de juiste volgorde niet tijdens een vaste vraag', () => {
    const g = newGame();
    g.join('a');
    jest.advanceTimersByTime(1);
    g.hostAction('next');
    expect(g.playerView('a').question!.items.map((i) => i.id)).not.toEqual([0, 1, 2, 3]);
    expect(g.hostView().question!.items.map((i) => i.id)).not.toEqual([0, 1, 2, 3]);
    expect(g.hostView().reveal).toBeUndefined();
  });
});

describe('ongelukjes', () => {
  it('overslaan geeft niemand punten', () => {
    const g = newGame();
    g.join('a');
    jest.advanceTimersByTime(1);
    g.hostAction('next');
    g.submitAnswer('a', 0, [0, 1, 2, 3]);
    // a was de enige, dus de vraag is al voorbij; begin met twee spelers opnieuw
    g.hostAction('reset');
    g.join('b');
    jest.advanceTimersByTime(1);
    g.hostAction('next');
    g.hostAction('next');
    g.submitAnswer('a', 0, [0, 1, 2, 3]);
    expect(g.hostAction('skip')).toBeNull();
    expect(g.state.phase).toBe('standings');
    expect(g.hostView().skipped).toBe(true);
    expect(g.playerView('a').myTotal).toBe(0);
    // de timer van de overgeslagen vraag doet niets meer
    jest.advanceTimersByTime(60_000);
    expect(g.state.phase).toBe('standings');
    expect(g.hostAction('skip')).toBe('invalid_action');
  });

  it('opnieuw wist antwoorden en uitslagen maar houdt wie er is', () => {
    const g = newGame();
    g.join('a');
    jest.advanceTimersByTime(1);
    g.hostAction('next');
    g.submitAnswer('a', 0, [0, 1, 2, 3]);
    g.hostAction('reset');
    expect(g.state.phase).toBe('teaser');
    expect(g.state.revealStep).toBe(0);
    expect(g.playerView('a').myTotal).toBe(0);
    expect(g.state.answers).toEqual({});
    expect(g.state.results).toEqual({});
    expect(Object.keys(g.state.joined)).toEqual(['a']);
  });

  it('bewaart de stand en hervat een lopende vraag na een herstart', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rts-'));
    process.env.DATA_DIR = dir;
    try {
      const g = new Game(players, questions, { persist: saveState });
      g.join('a');
      g.join('b');
      jest.advanceTimersByTime(1);
      g.hostAction('next'); // teaser → lobby
      g.hostAction('next');
      g.submitAnswer('a', 0, [0, 1, 2, 3]);

      const restored = loadState();
      expect(restored).toEqual(g.state);

      // "herstart": nieuw object uit het bestand, oude timer weg
      jest.clearAllTimers();
      const g2 = newGame(restored);
      g2.resume();
      expect(g2.playerView('a').question!.myAnswer).toEqual([0, 1, 2, 3]);
      jest.advanceTimersByTime(30_000);
      expect(g2.state.phase).toBe('reveal');

      // kapot bestand → apart gezet, schone start
      fs.writeFileSync(path.join(dir, 'game-state.json'), '{kapot');
      jest.spyOn(console, 'warn').mockImplementation(() => {});
      expect(loadState()).toBeNull();
      expect(fs.existsSync(path.join(dir, 'game-state.broken.json'))).toBe(true);
    } finally {
      delete process.env.DATA_DIR;
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('beëindigt een vraag direct als de deadline tijdens de herstart verstreek', () => {
    const g = newGame();
    g.join('a');
    jest.advanceTimersByTime(1);
    g.hostAction('next');
    const snapshot: GameState = JSON.parse(JSON.stringify(g.state));
    jest.clearAllTimers();
    jest.setSystemTime(Date.now() + 120_000);
    const g2 = newGame(snapshot);
    g2.resume();
    jest.advanceTimersByTime(0);
    expect(g2.state.phase).toBe('reveal');
  });
});

describe('teaser', () => {
  it('begint in de teaser; wie daar zijn link opent doet mee met vraag 1', () => {
    const g = new Game(players, questions);
    expect(g.state.phase).toBe('teaser');
    g.join('a');
    const pv = g.playerView('a');
    expect(pv.phase).toBe('teaser');
    expect(pv.me).toEqual({ id: 'a', name: 'A', tagline: 'tagline a', avatar });
    expect(pv.question).toBeUndefined();
    expect(g.hostView().players.find((p) => p.id === 'a')?.joined).toBe(true);

    g.hostAction('next');
    expect(g.state.phase).toBe('lobby');
    jest.advanceTimersByTime(1);
    g.hostAction('next');
    expect(g.playerView('a').question?.participating).toBe(true);
  });

  it('stuurt nooit tokens naar een scherm', () => {
    const g = new Game(players, questions);
    g.join('a');
    const all = JSON.stringify([g.hostView(), g.playerView('a')]);
    for (const p of players) expect(all).not.toContain(p.token);
    expect(Object.keys(g.hostView().friends)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });
});

describe('onthulling', () => {
  const quips = ['zin 1', 'zin 2', 'zin 3', 'zin 4'];
  const revealQuestions: ConfiguredQuestion[] = [
    { id: 'q4', text: 'met zinnen', kind: 'fixed', items: ['a', 'b', 'c', 'd'], seconds: 30, quips },
    { id: 'q5', text: 'zonder zinnen', kind: 'fixed', items: ['a', 'b', 'c', 'd'], seconds: 30 },
    { id: 'q6', text: 'groep', kind: 'group', items: ['a', 'b', 'c', 'd'], seconds: 30, quips }
  ];

  function revealGame() {
    const g = new Game(players, revealQuestions);
    g.join('a');
    g.join('b');
    g.hostAction('next'); // lobby
    jest.advanceTimersByTime(1);
    g.hostAction('next'); // vraag 1
    return g;
  }

  it('opent met zinnen de plekken van laag naar hoog, eerst de zin, in 8 stappen', () => {
    const g = revealGame();
    g.submitAnswer('a', 0, [0, 1, 2, 3]);
    g.hostAction('next'); // b antwoordt niet; host sluit de vraag
    expect(g.state.phase).toBe('reveal');

    let r = g.hostView().reveal!;
    expect([r.step, r.steps, r.complete, r.showScores]).toEqual([0, 8, false, false]);
    expect(r.places.map((p) => [p.rank, p.quip, p.playerId])).toEqual([
      [1, null, null],
      [2, null, null],
      [3, null, null],
      [4, null, null]
    ]);
    expect(r.answers).toBeUndefined();
    expect(g.playerView('a').myResult).toBeUndefined();
    expect(g.playerView('a').myTotal).toBe(0);
    expect(g.playerView('a').reveal?.myOrder).toEqual(['a', 'b', 'c', 'd']);
    expect(g.playerView('a').reveal?.correctOrder).toBeNull();

    g.hostAction('next');
    expect(g.hostView().reveal!.places[3]).toEqual({ rank: 4, quip: 'zin 4', playerId: null });
    g.hostAction('next');
    expect(g.hostView().reveal!.places[3]).toEqual({ rank: 4, quip: 'zin 4', playerId: 'd' });
    expect(g.hostView().reveal!.places[2]).toEqual({ rank: 3, quip: null, playerId: null });
    // telefoon loopt mee
    expect(g.playerView('b').reveal!.places[3].playerId).toBe('d');

    for (let i = 0; i < 6; i++) g.hostAction('next');
    r = g.hostView().reveal!;
    expect([r.step, r.complete, r.showScores]).toEqual([8, true, false]);
    expect(r.places.map((p) => p.playerId)).toEqual(['a', 'b', 'c', 'd']);
    expect(r.correctOrder).toEqual(['a', 'b', 'c', 'd']);
    expect(r.answers!.find((x) => x.playerId === 'a')).toMatchObject({ order: ['a', 'b', 'c', 'd'], positionPoints: 400 });
    expect(r.answers!.find((x) => x.playerId === 'b')).toMatchObject({ order: null, seconds: null, total: 0 });
    expect(g.playerView('a').myResult?.positionPoints).toBe(400);
    expect(g.playerView('a').myTotal).toBe(g.state.results[0].scores.a.total);
    expect(g.playerView('a').reveal?.correctOrder).toEqual(['a', 'b', 'c', 'd']);
    expect(g.playerView('b').myResult).toBeNull();

    g.hostAction('next');
    expect(g.hostView().reveal!.showScores).toBe(true);
    g.hostAction('next');
    expect(g.state.phase).toBe('standings');
  });

  it('heeft zonder zinnen één stap per plek', () => {
    const g = revealGame();
    g.hostAction('skip');
    g.hostAction('next'); // vraag 2
    g.hostAction('next'); // sluiten
    const r = g.hostView().reveal!;
    expect(r.steps).toBe(4);
    expect(r.hasQuips).toBe(false);
    g.hostAction('next');
    expect(g.hostView().reveal!.places.map((p) => [p.quip, p.playerId])).toEqual([
      [null, null],
      [null, null],
      [null, null],
      [null, 'd']
    ]);
  });

  it('springt naar de top 3, één keer en alleen vooruit', () => {
    const g = revealGame();
    expect(g.hostAction('reveal_top3')).toBe('invalid_action');
    g.hostAction('next'); // onthulling met zinnen, 4 plekken
    expect(g.hostView().reveal!.canJumpToTop3).toBe(true);
    expect(g.hostAction('reveal_top3')).toBeNull();
    let r = g.hostView().reveal!;
    expect(r.canJumpToTop3).toBe(false);
    expect(r.places.map((p) => [p.quip, p.playerId])).toEqual([[null, null], [null, null], ['zin 3', null], ['zin 4', 'd']]);
    expect(g.hostAction('reveal_top3')).toBe('invalid_action');

    g.hostAction('reveal_all');
    for (let i = 0; i < 3; i++) g.hostAction('next'); // punten, tussenstand, vraag 2
    g.hostAction('next'); // onthulling zonder zinnen
    g.hostAction('reveal_top3');
    r = g.hostView().reveal!;
    expect(r.places.map((p) => p.playerId)).toEqual([null, null, null, 'd']);
  });

  it('onthult alles in één keer, alleen tijdens de onthulling', () => {
    const g = revealGame();
    expect(g.hostAction('reveal_all')).toBe('invalid_action');
    g.hostAction('next');
    expect(g.hostAction('reveal_all')).toBeNull();
    const r = g.hostView().reveal!;
    expect([r.step, r.complete]).toEqual([8, true]);
    expect(r.places.every((p) => p.quip && p.playerId)).toBe(true);
  });

  it('gaat bij een groepsvraag zonder antwoorden direct naar de stand', () => {
    const g = revealGame();
    g.hostAction('skip');
    g.hostAction('next');
    g.hostAction('skip');
    g.hostAction('next'); // vraag 3, groep
    g.hostAction('next'); // sluiten zonder antwoorden
    const r = g.hostView().reveal!;
    expect([r.steps, r.complete, r.places]).toEqual([0, true, []]);
    g.hostAction('next');
    expect(g.state.phase).toBe('standings');
  });

  it('laadt een oud bestand zonder revealStep', () => {
    const g = revealGame();
    g.hostAction('next');
    const old = JSON.parse(JSON.stringify(g.state));
    delete old.revealStep;
    const g2 = new Game(players, revealQuestions, { initial: old });
    expect(g2.state.revealStep).toBe(0);
    expect(g2.hostView().reveal!.step).toBe(0);
  });
});

describe('stap terug', () => {
  it('gaat terug door onthulling, tussenstand en eindstand, maar niet terug in een vraag', () => {
    const g = newGame();
    g.join('a');
    jest.advanceTimersByTime(1);
    expect(g.hostAction('back')).toBeNull();
    expect(g.state.phase).toBe('teaser');
    g.hostAction('next');
    g.hostAction('next'); // vraag 1
    expect(g.hostAction('back')).toBe('invalid_action');
    g.submitAnswer('a', 0, [0, 1, 2, 3]);
    expect(g.state.phase).toBe('reveal');
    expect(g.hostAction('back')).toBe('invalid_action'); // stap 0: niet terug naar de gesloten vraag

    g.hostAction('next');
    g.hostAction('next');
    expect(g.state.revealStep).toBe(2);
    g.hostAction('back');
    expect(g.state.revealStep).toBe(1);

    toStandings(g);
    g.hostAction('back');
    expect(g.state.phase).toBe('reveal');
    expect(g.hostView().reveal?.showScores).toBe(true);
    g.hostAction('next');
    expect(g.state.phase).toBe('standings');

    // overgeslagen vraag: vanuit de tussenstand niet terug
    g.hostAction('next');
    g.hostAction('skip');
    expect(g.hostAction('back')).toBe('invalid_action');

    g.hostAction('next');
    g.hostAction('next'); // vraag 3 sluiten, niemand antwoordde
    toStandings(g);
    g.hostAction('next');
    expect(g.state.phase).toBe('final');
    g.hostAction('back');
    expect(g.state.phase).toBe('standings');
    expect(g.state.questionIndex).toBe(2);
  });
});
