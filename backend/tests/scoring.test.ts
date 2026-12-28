import { groupOrder, positionPoints, rankStandings, scoreAnswer, speedBonus } from '../src/scoring';

describe('positionPoints', () => {
  it('geeft 100 per element bij de juiste volgorde', () => {
    expect(positionPoints([0, 1, 2, 3, 4], [0, 1, 2, 3, 4])).toBe(500);
    expect(positionPoints([0, 1, 2, 3], [0, 1, 2, 3])).toBe(400);
  });

  it('geeft 50 voor elk element één plek ernaast', () => {
    // twee buren omgewisseld: 2× 50, rest 3× 100
    expect(positionPoints([1, 0, 2, 3, 4], [0, 1, 2, 3, 4])).toBe(400);
  });

  it('geeft 0 voor elementen die verder weg staan', () => {
    // 0 en 4 verwisseld (afstand 4), 1..3 goed
    expect(positionPoints([4, 1, 2, 3, 0], [0, 1, 2, 3, 4])).toBe(300);
    // omgedraaid bij 4: 3,2,1,0 → afstanden 3,1,1,3 → 0+50+50+0
    expect(positionPoints([3, 2, 1, 0], [0, 1, 2, 3])).toBe(100);
  });

  it('vergelijkt met een willekeurige juiste volgorde', () => {
    expect(positionPoints([2, 0, 1, 3], [2, 0, 1, 3])).toBe(400);
  });
});

describe('speedBonus', () => {
  const start = 1_000;
  const deadline = 31_000;

  it('is 100 bij direct bevestigen met alles goed', () => {
    expect(speedBonus(500, 5, start, deadline, start)).toBe(100);
  });

  it('is ~0 op de laatste seconde en 0 na de deadline', () => {
    expect(speedBonus(500, 5, start, deadline, deadline - 100)).toBe(0);
    expect(speedBonus(500, 5, start, deadline, deadline + 5_000)).toBe(0);
  });

  it('schaalt met het deel van de plekpunten', () => {
    // halverwege de tijd, 250 van 500 punten: 100 × 0.5 × 0.5 = 25
    expect(speedBonus(250, 5, start, deadline, 16_000)).toBe(25);
    // 4 items, 200 van 400, direct: 50
    expect(speedBonus(200, 4, start, deadline, start)).toBe(50);
  });

  it('geeft geen bonus zonder plekpunten', () => {
    expect(speedBonus(0, 5, start, deadline, start)).toBe(0);
  });

  it('rondt af', () => {
    // 1/3 van de tijd over, alles goed: 33.33 → 33
    expect(speedBonus(500, 5, 0, 30_000, 20_000)).toBe(33);
  });
});

describe('scoreAnswer', () => {
  it('telt plekpunten en bonus op', () => {
    expect(scoreAnswer([0, 1, 2, 3], [0, 1, 2, 3], 0, 30_000, 15_000)).toEqual({ positionPoints: 400, speedBonus: 50, total: 450 });
  });
});

describe('groupOrder', () => {
  it('sorteert op gemiddelde plek', () => {
    expect(
      groupOrder(
        [
          [2, 0, 1, 3],
          [2, 1, 0, 3],
          [0, 2, 1, 3]
        ],
        4
      )
    ).toEqual([2, 0, 1, 3]);
  });

  it('gebruikt de configvolgorde bij gelijke gemiddelden', () => {
    expect(
      groupOrder(
        [
          [1, 0, 2, 3],
          [0, 1, 3, 2]
        ],
        4
      )
    ).toEqual([0, 1, 2, 3]);
  });

  it('is null zonder antwoorden', () => {
    expect(groupOrder([], 4)).toBeNull();
  });

  it('is het enige antwoord als er maar één is', () => {
    expect(groupOrder([[3, 1, 4, 0, 2]], 5)).toEqual([3, 1, 4, 0, 2]);
  });
});

describe('rankStandings', () => {
  it('deelt plaatsen bij gelijke scores: 1, 2, 2, 4', () => {
    const ranked = rankStandings([
      { id: 'a', total: 300 },
      { id: 'b', total: 900 },
      { id: 'c', total: 500 },
      { id: 'd', total: 500 }
    ]);
    expect(ranked.map((r) => [r.id, r.rank])).toEqual([
      ['b', 1],
      ['c', 2],
      ['d', 2],
      ['a', 4]
    ]);
  });
});
