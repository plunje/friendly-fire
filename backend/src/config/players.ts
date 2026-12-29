// Spelers en host. De app toont als avatar het portret
// frontend/src/avatars/<id>.svg, of een anoniem silhouet als dat er niet is.
// LET OP: deze demolinks staan openbaar. Vervang elke token (ook HOST_TOKEN) voordat je het spel online zet,
// anders kan iedereen meespelen, de inzendingen bekijken en het spel bedienen.
// Link per speler: /p/<token>/<id>. Presentatiescherm: /host/<HOST_TOKEN>.
// Nieuwe token maken: node -e "console.log(require('crypto').randomBytes(9).toString('base64url'))"

import type { Avatar } from '../types';

export interface Player {
  id: string;
  name: string;
  token: string;
  /** Optioneel: korte zin onder de naam op de telefoon */
  tagline?: string;
  avatar: Avatar;
}

export const HOST_TOKEN = 'demo-host-scherm';

// Verzonnen spelers; zet hier je eigen vrienden neer. Van avatar gebruikt de app alleen nog bgTone (achter het portret).
// tagline is optioneel (korte zin onder de naam op de telefoon).
export const PLAYERS: Player[] = [
  { id: 'isa', name: 'Isa', token: 'demo-isa-link', avatar: { skinTone: '#F1C6A8', hairColor: '#3B2820', hairStyle: 'spiky', accessory: 'round-glasses', shirtColor: '#D94336', accentColor: '#EF4444', bgTone: '#2B151D' } },
  { id: 'floris', name: 'Floris', token: 'demo-floris-link', avatar: { skinTone: '#F7D7C4', hairColor: '#D69F4C', hairStyle: 'braids', accessory: 'beanie', shirtColor: '#7C5CE0', accentColor: '#8B5CF6', bgTone: '#2B1B14' } },
  { id: 'carlijn', name: 'Carlijn', token: 'demo-carlijn-link', avatar: { skinTone: '#E6B796', hairColor: '#D69F4C', hairStyle: 'quiff', accessory: 'headphones', shirtColor: '#2B2F3C', accentColor: '#A855F7', bgTone: '#20162B' } },
  { id: 'boris', name: 'Boris', token: 'demo-boris-link', avatar: { skinTone: '#F4CEB8', hairColor: '#8A8A8A', hairStyle: 'bun', accessory: 'cycling-glasses', shirtColor: '#9D2B5B', accentColor: '#EC4899', bgTone: '#122424' } },
  { id: 'nora', name: 'Nora', token: 'demo-nora-link', avatar: { skinTone: '#F6D2BD', hairColor: '#262120', hairStyle: 'wavy', accessory: 'sunglasses-top', shirtColor: '#3E6B5C', accentColor: '#F97316', bgTone: '#282012' } },
  { id: 'gijs', name: 'Gijs', token: 'demo-gijs-link', avatar: { skinTone: '#F4CEB8', hairColor: '#1F1A1C', hairStyle: 'bun', accessory: 'cycling-glasses', shirtColor: '#9D2B5B', accentColor: '#EC4899', bgTone: '#282012' } },
  { id: 'vera', name: 'Vera', token: 'demo-vera-link', avatar: { skinTone: '#E8B898', hairColor: '#E5B95C', hairStyle: 'bald', accessory: 'cat-glasses', shirtColor: '#1E5B53', accentColor: '#14B8A6', bgTone: '#112621' } },
  { id: 'ruben', name: 'Ruben', token: 'demo-ruben-link', avatar: { skinTone: '#AD7250', hairColor: '#4F392B', hairStyle: 'pixie', accessory: 'mustache-glasses', shirtColor: '#E04F5F', accentColor: '#F43F5E', bgTone: '#141E30' } },
  { id: 'stijn', name: 'Stijn', token: 'demo-stijn-link', avatar: { skinTone: '#F7D7C4', hairColor: '#B84A27', hairStyle: 'braids', accessory: 'beanie', shirtColor: '#7C5CE0', accentColor: '#8B5CF6', bgTone: '#112621' } },
  { id: 'yara', name: 'Yara', token: 'demo-yara-link', avatar: { skinTone: '#F6D2BD', hairColor: '#5C3A21', hairStyle: 'wavy', accessory: 'sunglasses-top', shirtColor: '#3E6B5C', accentColor: '#F97316', bgTone: '#291522' } },
  { id: 'hugo', name: 'Hugo', token: 'demo-hugo-link', avatar: { skinTone: '#EAC0A2', hairColor: '#32221E', hairStyle: 'curly', accessory: 'freckles', shirtColor: '#D98A1A', accentColor: '#F59E0B', bgTone: '#2A161B' } },
  { id: 'julia', name: 'Julia', token: 'demo-julia-link', avatar: { skinTone: '#EAC0A2', hairColor: '#1F1A1C', hairStyle: 'curly', accessory: 'freckles', shirtColor: '#D98A1A', accentColor: '#F59E0B', bgTone: '#141E30' } },
  { id: 'victor', name: 'Victor', token: 'demo-victor-link', avatar: { skinTone: '#F1C6A8', hairColor: '#4A3123', hairStyle: 'spiky', accessory: 'round-glasses', shirtColor: '#D94336', accentColor: '#EF4444', bgTone: '#20162B' } },
  { id: 'fenna', name: 'Fenna', token: 'demo-fenna-link', avatar: { skinTone: '#ECC1A1', hairColor: '#8A8A8A', hairStyle: 'cap', accessory: 'earrings', shirtColor: '#2563EB', accentColor: '#3B82F6', bgTone: '#122424' } },
  { id: 'pien', name: 'Pien', token: 'demo-pien-link', avatar: { skinTone: '#C88E68', hairColor: '#3B2820', hairStyle: 'bob', accessory: 'beard', shirtColor: '#178A68', accentColor: '#10B981', bgTone: '#1B182E' } },
  { id: 'joost', name: 'Joost', token: 'demo-joost-link', avatar: { skinTone: '#E6B796', hairColor: '#5C3A21', hairStyle: 'quiff', accessory: 'headphones', shirtColor: '#2B2F3C', accentColor: '#A855F7', bgTone: '#2A161B' } }
];

function assertUnique(values: string[], what: string): void {
  const seen = new Set<string>();
  for (const v of values) {
    if (seen.has(v)) throw new Error(`players.ts: dubbele ${what}: ${v}`);
    seen.add(v);
  }
}

assertUnique(PLAYERS.map((p) => p.id), 'id');
assertUnique([...PLAYERS.map((p) => p.token), HOST_TOKEN], 'token');
for (const t of [...PLAYERS.map((p) => p.token), HOST_TOKEN]) {
  if (t.length < 12) throw new Error(`players.ts: token te kort (min. 12 tekens): ${t}`);
}

/** De id staat er alleen bij om te zien van wie de link is; de app kijkt alleen naar de token */
export function playerPath(p: Player): string {
  return `/p/${p.token}/${p.id}`;
}

export function playerByToken(token: string): Player | undefined {
  return PLAYERS.find((p) => p.token === token);
}
