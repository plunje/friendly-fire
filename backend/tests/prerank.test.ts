// Vooraf-rankings: opslaan, weigeren, opschonen, reset, privé, CSV.

import type { Player } from '../src/config/players';
import type { ConfiguredQuestion } from '../src/config/questions';
import { Game } from '../src/game';
import { cleanPreRank, exportJson, rowsCsv, summaryCsv } from '../src/prerank';
import type { Avatar, PreRankings } from '../src/types';

const avatar: Avatar = {
  skinTone: '#F1C27D',
  hairColor: '#2C1B10',
  hairStyle: 'bob',
  accessory: 'beard',
  shirtColor: '#3355FF',
  accentColor: '#FFCC00',
  bgTone: '#223344'
};
const players: Player[] = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, name: id === 'e' ? 'Zoë' : id.toUpperCase(), token: `t-${id}`, avatar }));
const questions: ConfiguredQuestion[] = [
  { id: 'sauna', text: 'Wie praat in de sauna?', kind: 'fixed', items: ['a', 'b', 'c', 'd'], seconds: 30 },
  { id: 'padel', text: 'Wie raakt geblesseerd?', kind: 'fixed', items: ['a', 'b', 'c', 'd'], seconds: 30 }
];

function setup() {
  let saved: PreRankings | null = null;
  let t = Date.UTC(2026, 11, 20, 19, 5);
  const g = new Game(players, questions, { now: () => t, persistPreRanks: (r) => (saved = JSON.parse(JSON.stringify(r))) });
  return { g, saved: () => saved, tick: (ms: number) => (t += ms) };
}

describe('vooraf ranken', () => {
  test('opslaan en teruglezen in de eigen view', () => {
    const { g, saved } = setup();
    const res = g.submitPreRank('a', { questionId: 'sauna', order: ['b', 'c', 'e'], notes: { b: '  luid  ', c: '' } });
    expect(res).toEqual({ savedAt: Date.UTC(2026, 11, 20, 19, 5) });
    const v = g.playerView('a');
    expect(v.preRank!.mine.sauna).toEqual({ order: ['b', 'c', 'e'], notes: { b: 'luid' }, savedAt: Date.UTC(2026, 11, 20, 19, 5) });
    expect(v.preRank!.questions.map((q) => q.id)).toEqual(['sauna', 'padel']);
    expect(saved()!.a.sauna.order).toEqual(['b', 'c', 'e']);
    expect(g.hostView().preRankCounts).toEqual({ a: 1, b: 0, c: 0, d: 0, e: 0 });
  });

  test('ongeldige invoer wordt geweigerd', () => {
    const ids = players.map((p) => p.id);
    const q = ['sauna'];
    expect(cleanPreRank({ questionId: 'x', order: ['a', 'b', 'c'] }, ids, q)).toBeNull();
    expect(cleanPreRank({ questionId: 'sauna', order: ['a', 'b', 'z'] }, ids, q)).toBeNull();
    expect(cleanPreRank({ questionId: 'sauna', order: ['a', 'a', 'b'] }, ids, q)).toBeNull();
    expect(cleanPreRank({ questionId: 'sauna', order: ['a', 'b'] }, ids, q)).toBeNull();
    expect(cleanPreRank({ questionId: 'sauna', order: ['a', 'b', 'c'], notes: { d: 'hoi' } }, ids, q)).toBeNull();
    expect(cleanPreRank(null, ids, q)).toBeNull();
    expect(cleanPreRank({ questionId: 'sauna', order: [] }, ids, q)).toEqual({ questionId: 'sauna', order: [], notes: {} });
    const long = cleanPreRank({ questionId: 'sauna', order: ['a', 'b', 'c'], notes: { a: 'x'.repeat(400) } }, ids, q);
    expect(long!.notes.a).toHaveLength(280);
    const { g } = setup();
    expect(g.submitPreRank('a', { questionId: 'sauna', order: ['a'] })).toEqual({ error: 'invalid_prerank' });
  });

  test('lege order wist', () => {
    const { g } = setup();
    g.submitPreRank('a', { questionId: 'sauna', order: ['b', 'c', 'd'] });
    expect(g.submitPreRank('a', { questionId: 'sauna', order: [] })).toEqual({ savedAt: 0 });
    expect(g.playerView('a').preRank!.mine).toEqual({});
  });

  test('alleen in de teaser, en reset bewaart', () => {
    const { g } = setup();
    g.submitPreRank('a', { questionId: 'sauna', order: ['b', 'c', 'd'] });
    g.hostAction('next'); // lobby
    expect(g.submitPreRank('a', { questionId: 'padel', order: ['b', 'c', 'd'] })).toEqual({ error: 'not_accepting' });
    expect(g.playerView('a').preRank).toBeUndefined();
    expect(g.hostView().preRankCounts).toBeUndefined();
    g.hostAction('reset');
    expect(g.state.phase).toBe('teaser');
    expect(g.playerView('a').preRank!.mine.sauna.order).toEqual(['b', 'c', 'd']);
  });

  test('een speler ziet nooit de rankings van een ander', () => {
    const { g } = setup();
    g.submitPreRank('a', { questionId: 'sauna', order: ['b', 'c', 'd'], notes: { b: 'geheim-van-a' } });
    const vb = JSON.stringify(g.playerView('b'));
    expect(vb).not.toContain('geheim-van-a');
    expect(g.playerView('b').preRank!.mine).toEqual({});
    expect(JSON.stringify(g.hostView())).not.toContain('geheim-van-a');
  });

  test('downloads zijn anoniem: geen invuller, geen tijd (na feedback)', () => {
    const { g } = setup();
    g.submitPreRank('a', { questionId: 'sauna', order: ['e', 'b', 'c'], notes: { e: 'zegt "ssst"; en praat door' } });
    g.submitPreRank('b', { questionId: 'sauna', order: ['e', 'c', 'a'], notes: { c: 'brult' } });
    g.preRanks.c = { oud: { order: ['a', 'b', 'd'], notes: {}, savedAt: 0 } };
    const rows = rowsCsv(g.preRanks, players, questions);
    expect(rows.startsWith('﻿vraag_nr;vraag_id;vraag;inzending;plek;gerankt;opmerking\r\n')).toBe(true);
    expect(rows).toContain('1;sauna;Wie praat in de sauna?;1;1;Zoë;"zegt ""ssst""; en praat door"');
    expect(rows).toContain(';oud;;1;1;A;'); // vraag die niet meer in de config staat
    expect(rows).not.toContain('2026');
    const sum = summaryCsv(g.preRanks, players, questions);
    expect(sum).toContain('1;Wie praat in de sauna?;2;Zoë;2;1,0;1, 1;"zegt ""ssst""; en praat door"');
    expect(sum).toContain('1;Wie praat in de sauna?;2;C;2;2,5;2, 3;brult');
    const ex = exportJson(g.preRanks, players, questions, 0);
    const text = JSON.stringify(ex);
    expect(text).not.toContain('savedAt');
    expect(ex.questions[0].submissions).toBe(2);
    expect(ex.questions[0].summary[0]).toEqual({ playerId: 'e', count: 2, avg: 1, places: [1, 1], notes: ['zegt "ssst"; en praat door'] });
    expect(ex.filled).toEqual({ a: 1, b: 1, c: 0, d: 0, e: 0 });
    // inzendingen staan op inhoud, niet op invuller: a en b omgedraaid geeft dezelfde export
    const swapped = { a: g.preRanks.b, b: g.preRanks.a, c: g.preRanks.c };
    expect(JSON.stringify(exportJson(swapped, players, questions, 0).questions)).toBe(JSON.stringify(ex.questions));
  });
});
