// Vragen. Elke vraag gaat over de deelnemers: items zijn speler-id's uit players.ts.
// fixed: zet de items IN DE JUISTE VOLGORDE, bovenaan = plek 1. Telefoons en scherm schudden ze.
// group: de juiste volgorde is de gemiddelde volgorde van de groep; de volgorde hier telt alleen bij gelijkspel.
// labels: wat plek 1 en de laatste plek betekenen. subtitle: korte toelichting onder de vraag.
// id: vaste herkenning, waar de vooraf-rankings aan hangen. quips: optioneel, een grappige zin per plek (index 0 = plek 1), getoond bij de onthulling van laag naar hoog.

import type { QuestionKind } from '../types';
import { PLAYERS } from './players';

export interface Question {
  /** vaste herkenning voor de vooraf-rankings; niet veranderen als er al rankings zijn */
  id: string;
  text: string;
  subtitle?: string;
  kind: QuestionKind;
  items: string[];
  seconds?: number;
  labels?: [string, string];
  quips?: string[];
}

export const DEFAULT_SECONDS = 30;

// 10 voorbeeldvragen met een willekeurige volgorde. Alleen fixed: de ranking ligt vooraf vast.
// Zet per vraag 4 of 5 spelers in de volgorde van jouw groep: plek 1 = wie het het meest is.
const RAW_QUESTIONS: Question[] = [
  {
    id: 'sauna',
    text: 'Wie kan in de stiltesauna echt zijn mond niet houden?',
    subtitle: 'Sauna',
    kind: 'fixed',
    items: ['victor', 'hugo', 'vera', 'joost'],
    labels: ['Het meest', 'Het minst'],
    quips: [
      'Fluistert zo hard dat de saunameester een tweede zandloper omdraait.',
      'Begint elke opgietsessie met "even een kort verhaaltje".',
      'Houdt het bij zuchten. Wel vijftien keer per minuut.',
      'Mediteert zo diep dat de rest denkt dat er iemand flauwgevallen is.'
    ]
  },
  {
    id: 'visgraatvloer',
    text: 'Wie praat het langst over zijn (droom)visgraatvloer?',
    subtitle: 'Visgraatvloer',
    kind: 'fixed',
    items: ['nora', 'floris', 'julia', 'gijs'],
    labels: ['Het meest', 'Het minst'],
    quips: [
      'Heeft een moodboard met 312 pins, allemaal eiken, allemaal 45 graden.',
      'Kan het verschil tussen visgraat en Hongaarse punt in drie talen uitleggen.',
      'Knikt beleefd, maar denkt stiekem aan laminaat.',
      'Dacht tot vandaag dat visgraat iets met haring te maken had.'
    ]
  },
  {
    id: 'aandelen',
    text: 'Wie koopt aandelen op de top en verkoopt ze in de dip?',
    subtitle: 'Aandelen',
    kind: 'fixed',
    items: ['boris', 'fenna', 'isa', 'ruben'],
    labels: ['Het meest', 'Het minst'],
    quips: [
      'Koopt bij het woord "hype", verkoopt bij het woord "huh?".',
      'Heeft een spreadsheet met kleurcodes en toch alleen maar rood.',
      'Zat ooit bijna goed, maar toen kwam de pauzeknop van de lunch.',
      'Houdt het geld gewoon op een spaarrekening en slaapt als een roos.'
    ]
  },
  {
    id: 'wielrennen',
    text: 'Wie verzwijgt thuis wat zijn nieuwe racefiets écht kostte?',
    subtitle: 'Wielrennen',
    kind: 'fixed',
    items: ['pien', 'vera', 'yara', 'carlijn'],
    labels: ['Het meest', 'Het minst'],
    quips: [
      'Zegt "tweedehands via Marktplaats" over een fiets die nog in folie zat.',
      'Laat de pakketjes bezorgen op het werkadres. Allemaal.',
      'Heeft het bonnetje verstopt in de bidonhouder.',
      'Rijdt nog op de fiets van de krantenwijk uit 1994.'
    ]
  },
  {
    id: 'kinderslaapjes',
    text: 'Wie plant het hele weekend rond het middagdutje van de kinderen?',
    subtitle: 'Kinderslaapjes',
    kind: 'fixed',
    items: ['isa', 'boris', 'carlijn', 'stijn'],
    labels: ['Het meest', 'Het minst'],
    quips: [
      'Heeft een gedeelde agenda met het tabblad "slaapvenster".',
      'Fluistert al vanaf half één, voor de zekerheid.',
      'Probeert spontaan te zijn, maar wel tussen twee en vier.',
      'Laat de kinderen gewoon in de kinderwagen slapen op het terras.'
    ]
  },
  {
    id: 'carrieretwijfels',
    text: 'Wie zegt volgend jaar zijn baan op voor een B&B in Frankrijk?',
    subtitle: 'Carrièretwijfels',
    kind: 'fixed',
    items: ['gijs', 'victor', 'hugo', 'floris'],
    labels: ['Het meest', 'Het minst'],
    quips: [
      'Heeft al een naam voor de B&B en een logo in Canva.',
      'Kijkt elke zondag "Ik vertrek" met een notitieblok.',
      'Wil wel weg, maar dan op een plek met goede wifi en een Albert Heijn.',
      'Weet niet eens waar Frankrijk ligt zonder navigatie.'
    ]
  },
  {
    id: 'korfbal',
    text: 'Wie weet langs de korfballijn altijd beter dan de scheids?',
    subtitle: 'Korfbal',
    kind: 'fixed',
    items: ['fenna', 'nora', 'julia', 'joost'],
    labels: ['Het meest', 'Het minst'],
    quips: [
      'Heeft een eigen fluitje mee. Voor de zekerheid.',
      'Roept "LOPEN!" nog voordat de bal is gevangen.',
      'Mompelt wat, maar alleen als de koffie op is.',
      'Dacht tot de rust dat het basketbal was.'
    ]
  },
  {
    id: 'gezinsagenda',
    text: 'Wie zet niets in de gezinsagenda en is dan verbaasd over wat er gepland staat?',
    subtitle: 'Gezinsagenda',
    kind: 'fixed',
    items: ['yara', 'pien', 'ruben', 'stijn'],
    labels: ['Het meest', 'Het minst'],
    quips: [
      'Ontdekte pas bij de kerk dat het een bruiloft was, geen verjaardag.',
      'Heeft de app wel geïnstalleerd, maar de meldingen staan uit sinds 2019.',
      'Kijkt erin, maar alleen nadat het te laat is.',
      'Plant zo strak dat de rest van het gezin om een vrije middag moet vragen.'
    ]
  },
  {
    id: 'leesbril',
    text: 'Wie ontkent het langst dat een leesbril nodig is?',
    subtitle: 'Leesbril',
    kind: 'fixed',
    items: ['victor', 'gijs', 'nora', 'floris'],
    labels: ['Het meest', 'Het minst'],
    quips: [
      'Houdt de menukaart op armlengte en zegt "het licht is hier gewoon slecht".',
      'Vergroot alles op de telefoon naar lettergrootte 40. "Voor de batterij."',
      'Leent stiekem de bril van een ander "om te kijken hoe die staat".',
      'Heeft er al drie, in elke kamer één.'
    ]
  },
  {
    id: 'padel',
    text: 'Wie raakt als eerste geblesseerd tijdens een potje padel?',
    subtitle: 'Padel',
    kind: 'fixed',
    items: ['pien', 'isa', 'boris', 'fenna'],
    labels: ['Het meest', 'Het minst'],
    quips: [
      'Heeft al een kniebrace aan bij het inslaan.',
      'Gaat vol voor elke bal, ook die van het veld ernaast.',
      'Raakt niet geblesseerd, maar heeft wel spierpijn tot donderdag.',
      'Speelt zo rustig dat er tijd is voor een tussendoortje.'
    ]
  }
];

export function validateQuestions(questions: Question[], playerIds: string[]): void {
  const ids = new Set<string>();
  for (const [i, q] of questions.entries()) {
    const where = `questions.ts: vraag ${i + 1} ("${q.text}")`;
    if (!q.id) throw new Error(`${where} heeft geen id`);
    if (ids.has(q.id)) throw new Error(`${where}: id "${q.id}" komt dubbel voor`);
    ids.add(q.id);
    if (q.items.length < 4 || q.items.length > 5) throw new Error(`${where} heeft ${q.items.length} items; moet 4 of 5 zijn`);
    if (q.kind !== 'fixed' && q.kind !== 'group') throw new Error(`${where} heeft onbekende kind "${q.kind}"`);
    for (const id of q.items) if (!playerIds.includes(id)) throw new Error(`${where}: "${id}" is geen speler uit players.ts`);
    if (new Set(q.items).size !== q.items.length) throw new Error(`${where}: een speler staat er dubbel in`);
    if (q.quips && q.quips.length !== q.items.length) throw new Error(`${where}: ${q.quips.length} quips voor ${q.items.length} plekken`);
  }
}

validateQuestions(RAW_QUESTIONS, PLAYERS.map((p) => p.id));

export interface ConfiguredQuestion extends Question {
  seconds: number;
}

export const QUESTIONS: ConfiguredQuestion[] = RAW_QUESTIONS.map((q) => ({ ...q, seconds: q.seconds ?? DEFAULT_SECONDS }));
