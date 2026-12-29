// Stellen, opties per vraag en RANK_MODE: config, validatie en een gespeelde stellenvraag.

import { COUPLES, buildCouples } from '../src/config/couples';
import { PLAYERS, type Player } from '../src/config/players';
import { QUESTIONS, configureQuestions, selectedPlaces, validateQuestions, type ConfiguredQuestion, type Question } from '../src/config/questions';
import { RANK_MODE, SELECTION_SIZE } from '../src/config/settings';
import { Game } from '../src/game';

describe('de meegeleverde config', () => {
  test('8 stellen, elke speler in precies één stel', () => {
    expect(COUPLES).toHaveLength(8);
    expect(COUPLES.flatMap((c) => c.members).sort()).toEqual(PLAYERS.map((p) => p.id).sort());
    expect(COUPLES[0]).toEqual({ id: 'floris-isa', name: 'Floris & Isa', members: ['floris', 'isa'] });
  });

  test('standaard een selectie van 4 per vraag, dus slepen', () => {
    expect([RANK_MODE, SELECTION_SIZE]).toEqual(['selection', 4]);
    expect(QUESTIONS.every((q) => q.items.length === 4 && q.quips!.length === 4 && q.seconds === 30)).toBe(true);
    expect(new Game(PLAYERS, QUESTIONS, { couples: COUPLES }).playerView('isa').input).toBe('drag');
  });
});

const named = ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id.toUpperCase() }));

test('foute stellen worden geweigerd', () => {
  expect(buildCouples([['a', 'b']], named)).toEqual([{ id: 'a-b', name: 'A & B', members: ['a', 'b'] }]);
  expect(() => buildCouples([['a', 'x']], named)).toThrow('"x" is geen speler');
  expect(() => buildCouples([['a', 'a']], named)).toThrow('twee keer dezelfde');
  expect(() => buildCouples([['a', 'b'], ['b', 'c']], named)).toThrow('zit al in een ander stel');
});

test('foute vragen worden geweigerd', () => {
  const players = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'];
  const couples = ['s1', 's2', 's3', 's4'];
  const check = (q: Partial<Question>) => () =>
    validateQuestions([{ id: 'q', text: 'Vraag', kind: 'fixed', items: ['a', 'b', 'c', 'd'], ...q }], players, couples);
  expect(check({})).not.toThrow();
  expect(check({ target: 'couples', items: couples })).not.toThrow();
  expect(check({ items: players.slice(0, 8) })).not.toThrow();
  expect(check({ items: players })).toThrow('moet 4 t/m 8 zijn');
  expect(check({ items: ['a', 'b', 'c'] })).toThrow('moet 4 t/m 8 zijn');
  expect(check({ target: 'couples', items: ['s1', 's2', 's3', 'a'] })).toThrow('"a" is geen stel');
  expect(check({ items: ['a', 'b', 'c', 's1'] })).toThrow('"s1" is geen speler');
  expect(check({ options: ['a', 'b', 'c', 'e'] })).toThrow('"d" staat niet in de opties');
});

describe('RANK_MODE', () => {
  const items = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const q: Question = { id: 'q', text: 'Vraag', kind: 'fixed', items, quips: items.map((i) => `zin ${i}`), options: [...items, 'i'] };
  const short: Question = { ...q, id: 'kort', items: items.slice(0, 4), quips: undefined, options: undefined };

  test('plekken gelijk verdeeld, met de eerste en de laatste', () => {
    expect(selectedPlaces(8, 4)).toEqual([0, 2, 5, 7]);
    for (let total = 4; total <= 8; total++)
      for (let size = 4; size <= 8; size++) {
        const places = selectedPlaces(total, size);
        expect(new Set(places).size).toBe(Math.min(total, size));
        expect([places[0], places.at(-1)]).toEqual([0, total - 1]);
      }
  });

  test('selection: juiste volgorde en zinnen blijven bij elkaar', () => {
    const [c, k] = configureQuestions([q, short], 'selection', 4);
    expect(c.items).toEqual(['a', 'c', 'f', 'h']);
    expect(c.quips).toEqual(['zin a', 'zin c', 'zin f', 'zin h']);
    expect(c.options).toHaveLength(9);
    expect([c.seconds, k.items.length, k.quips, k.options]).toEqual([30, 4, undefined, undefined]);
  });

  test('all: alle items, die ook de opties vooraf zijn', () => {
    const [c] = configureQuestions([q], 'all', 4);
    expect([c.items, c.options, c.seconds]).toEqual([items, items, 35]);
    expect(configureQuestions([{ ...q, seconds: 20 }], 'all', 4)[0].seconds).toBe(20);
  });

  test('foute instellingen worden geweigerd', () => {
    expect(() => configureQuestions([q], 'alles' as never, 4)).toThrow('onbekende RANK_MODE');
    expect(() => configureQuestions([q], 'selection', 3)).toThrow('SELECTION_SIZE is 3');
  });

  test('één invoer voor het hele spel: tikken zodra een vraag 5 opties heeft', () => {
    const input = (qs: ConfiguredQuestion[]) => {
      const g = new Game(PLAYERS, qs);
      return g.playerView('isa').input;
    };
    expect(input(configureQuestions([q, short], 'selection', 4))).toBe('drag');
    expect(input(configureQuestions([short, q], 'selection', 5))).toBe('tap');
    expect(input(configureQuestions([short, q], 'all', 4))).toBe('tap');
    expect(input(configureQuestions([short], 'all', 4))).toBe('drag');
  });
});

test('een stellenvraag spelen: punten per speler, stel geheim tot de onthulling', () => {
  jest.useFakeTimers();
  const avatar = PLAYERS[0].avatar;
  const players: Player[] = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((id) => ({ id, name: id.toUpperCase(), token: `t-${id}`, avatar }));
  const couples = buildCouples([['a', 'b'], ['c', 'd'], ['e', 'f'], ['g', 'h']], players);
  const items = couples.map((c) => c.id);
  const questions: ConfiguredQuestion[] = [
    { id: 'stel', text: 'Welk stel?', kind: 'fixed', target: 'couples', items, seconds: 30, quips: ['1', '2', '3', '4'] }
  ];
  const g = new Game(players, questions, { couples });
  g.join('a');
  g.join('b');
  g.hostAction('next');
  g.hostAction('next');
  expect(g.hostView().question!.target).toBe('couples');
  expect(g.playerView('a').question!.items.map((i) => i.playerId).sort()).toEqual([...items].sort());
  expect(g.playerView('a').friends['a-b']).toMatchObject({ name: 'A & B', members: ['a', 'b'] });
  g.submitAnswer('a', 0, [0, 1, 2, 3]);
  g.submitAnswer('b', 0, [3, 2, 1, 0]);

  g.hostAction('next'); // zin van plek 4
  for (const r of [g.hostView().reveal!, g.playerView('a').reveal!]) {
    expect(r.target).toBe('couples');
    expect(r.places.map((p) => p.playerId)).toEqual([null, null, null, null]);
  }
  g.hostAction('next'); // het stel op plek 4
  expect(g.hostView().reveal!.places[3].playerId).toBe('g-h');
  g.hostAction('reveal_all');
  g.hostAction('next');
  const total = Object.fromEntries(g.hostView().standings.map((r) => [r.playerId, r.total]));
  expect(Object.keys(total).sort()).toEqual(['a', 'b']);
  expect(total.a).toBeGreaterThan(total.b);
  jest.useRealTimers();
});
