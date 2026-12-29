// De stellen: samen als één geheel te ranken in vragen met target 'couples'. Id en naam volgen uit de twee leden.
// Een stel speelt niet mee en heeft geen link. Verander de volgorde van de leden niet meer als er al rankings zijn:
// het id verandert dan mee. Geen stellenvragen? Dan mag MEMBERS leeg zijn.

import { PLAYERS, type Player } from './players';

export interface Couple {
  id: string;
  name: string;
  members: [string, string];
}

const MEMBERS: [string, string][] = [
  ['floris', 'isa'],
  ['boris', 'nora'],
  ['gijs', 'carlijn'],
  ['ruben', 'julia'],
  ['stijn', 'yara'],
  ['hugo', 'fenna'],
  ['victor', 'vera'],
  ['joost', 'pien']
];

type Named = Pick<Player, 'id' | 'name'>;

/** Controleert de leden en leidt id en naam af */
export function buildCouples(members: [string, string][], players: Named[]): Couple[] {
  const taken = new Set<string>();
  const ids = new Set(players.map((p) => p.id));
  return members.map(([a, b]) => {
    const where = `couples.ts: stel "${a} & ${b}"`;
    const [first, second] = [a, b].map((id) => {
      const p = players.find((x) => x.id === id);
      if (!p) throw new Error(`${where}: "${id}" is geen speler uit players.ts`);
      return p;
    });
    if (a === b) throw new Error(`${where}: twee keer dezelfde speler`);
    for (const id of [a, b]) {
      if (taken.has(id)) throw new Error(`${where}: "${id}" zit al in een ander stel`);
      taken.add(id);
    }
    const id = `${a}-${b}`;
    if (ids.has(id)) throw new Error(`${where}: id "${id}" bestaat al`);
    ids.add(id);
    return { id, name: `${first.name} & ${second.name}`, members: [a, b] };
  });
}

export const COUPLES: Couple[] = buildCouples(MEMBERS, PLAYERS);
