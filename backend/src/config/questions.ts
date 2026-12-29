// Vragen. items zijn speler-id's uit players.ts, of stel-id's uit couples.ts bij target 'couples'.
// fixed: zet de items IN DE JUISTE VOLGORDE, bovenaan = plek 1. Telefoons en scherm schudden ze.
// group: de juiste volgorde is de gemiddelde volgorde van de groep; de volgorde hier telt alleen bij gelijkspel.
// labels: wat plek 1 en de laatste plek betekenen. subtitle: korte toelichting onder de vraag.
// id: vaste herkenning, waar de vooraf-rankings aan hangen. quips: optioneel, een grappige zin per plek (index 0 = plek 1), getoond bij de onthulling van laag naar hoog.
// Geef per vraag 4 t/m 8 items. Hoeveel daarvan meedoen, bepaalt RANK_MODE in settings.ts: allemaal, of een selectie die
// gelijk over de volgorde verdeeld is (bij 4 van de 8: plek 1, 3, 6 en 8, met hun zinnen). Zo werkt elke vraag in beide standen.

import type { QuestionKind, QuestionTarget, RankMode } from '../types';
import { COUPLES } from './couples';
import { PLAYERS } from './players';
import { RANK_MODE, SELECTION_SIZE } from './settings';

export interface Question {
  /** vaste herkenning voor de vooraf-rankings; niet veranderen als er al rankings zijn */
  id: string;
  text: string;
  subtitle?: string;
  kind: QuestionKind;
  /** waar de vraag over gaat; standaard 'players' */
  target?: QuestionTarget;
  /** alleen bij 'selection': waaruit je vooraf kiest. Weglaten = alle spelers of stellen. Bij 'all' zijn dat altijd de items. */
  options?: string[];
  items: string[];
  /** bedenktijd; standaard volgens defaultSeconds */
  seconds?: number;
  labels?: [string, string];
  quips?: string[];
}

export const MIN_ITEMS = 4;
export const MAX_ITEMS = 8;

/** Bedenktijd: 30 seconden, en iets meer bij 7 of 8 opties */
export const defaultSeconds = (count: number) => (count > 6 ? 35 : 30);

// Voorbeeldvragen met een willekeurige volgorde. Alleen fixed: de ranking ligt vooraf vast.
// Zet per vraag de spelers of stellen in de volgorde van jouw groep: plek 1 = wie het het meest is.
const RAW_QUESTIONS: Question[] = [
  {
    id: 'sauna',
    text: 'Wie kan in de stiltesauna echt zijn mond niet houden?',
    subtitle: 'Sauna',
    kind: 'fixed',
    items: ['victor', 'ruben', 'hugo', 'yara', 'julia', 'vera', 'pien', 'joost'],
    labels: ['Het meest', 'Het minst'],
    quips: [
      'Fluistert zo hard dat de saunameester een tweede zandloper omdraait.',
      'Geeft live commentaar bij de opgieting, inclusief herhaling.',
      'Begint elke opgietsessie met "even een kort verhaaltje".',
      'Vraagt om de vijf minuten of het al een kwartier is.',
      'Zegt alleen "heet hè?". Tegen iedereen die binnenkomt.',
      'Houdt het bij zuchten. Wel vijftien keer per minuut.',
      'Praat pas weer bij het dompelbad. Nou ja, gilt.',
      'Mediteert zo diep dat de rest denkt dat er iemand flauwgevallen is.'
    ]
  },
  {
    id: 'visgraatvloer',
    text: 'Wie praat het langst over zijn (droom)visgraatvloer?',
    subtitle: 'Visgraatvloer',
    kind: 'fixed',
    items: ['nora', 'carlijn', 'floris', 'hugo', 'joost', 'julia', 'ruben', 'gijs'],
    labels: ['Het meest', 'Het minst'],
    quips: [
      'Heeft een moodboard met 312 pins, allemaal eiken, allemaal 45 graden.',
      'Vraagt bij elk bezoek of de schoenen uit mogen, "voor de vloer".',
      'Kan het verschil tussen visgraat en Hongaarse punt in drie talen uitleggen.',
      'Heeft een proefplank in de auto liggen. Voor het geval dat.',
      'Begint er alleen over als iemand anders over parket begint.',
      'Knikt beleefd, maar denkt stiekem aan laminaat.',
      'Heeft tapijt, en is daar eigenlijk heel gelukkig mee.',
      'Dacht tot vandaag dat visgraat iets met haring te maken had.'
    ]
  },
  {
    id: 'aandelen',
    text: 'Wie koopt aandelen op de top en verkoopt ze in de dip?',
    subtitle: 'Aandelen',
    kind: 'fixed',
    items: ['boris', 'vera', 'fenna', 'stijn', 'yara', 'isa', 'joost', 'ruben'],
    labels: ['Het meest', 'Het minst'],
    quips: [
      'Koopt bij het woord "hype", verkoopt bij het woord "huh?".',
      'Kreeg een gouden tip van de kapper. De kapper knipt nog steeds.',
      'Heeft een spreadsheet met kleurcodes en toch alleen maar rood.',
      'Kijkt elk uur op de app en elk kwartier naar het plafond.',
      'Zegt "ik zit er voor de lange termijn in". Sinds de koers is gekelderd.',
      'Zat ooit bijna goed, maar toen kwam de pauzeknop van de lunch.',
      'Heeft één aandeel, voor de broodjes op de aandeelhoudersvergadering.',
      'Houdt het geld gewoon op een spaarrekening en slaapt als een roos.'
    ]
  },
  {
    id: 'wielrennen',
    text: 'Wie verzwijgt thuis wat zijn nieuwe racefiets écht kostte?',
    subtitle: 'Wielrennen',
    kind: 'fixed',
    items: ['pien', 'hugo', 'vera', 'julia', 'isa', 'yara', 'gijs', 'carlijn'],
    labels: ['Het meest', 'Het minst'],
    quips: [
      'Zegt "tweedehands via Marktplaats" over een fiets die nog in folie zat.',
      'Noemt een bedrag, maar zegt er niet bij dat het om de wielen gaat.',
      'Laat de pakketjes bezorgen op het werkadres. Allemaal.',
      'Zegt dat de fiets van het werk is. Het werk weet van niets.',
      'Kocht dezelfde kleur als de oude, zodat het niet opvalt.',
      'Heeft het bonnetje verstopt in de bidonhouder.',
      'Vertelt het eerlijk, maar pas als de ander bijna slaapt.',
      'Rijdt nog op de fiets van de krantenwijk uit 1994.'
    ]
  },
  {
    id: 'kinderslaapjes',
    text: 'Wie plant het hele weekend rond het middagdutje van de kinderen?',
    subtitle: 'Kinderslaapjes',
    kind: 'fixed',
    items: ['isa', 'hugo', 'boris', 'vera', 'fenna', 'carlijn', 'joost', 'stijn'],
    labels: ['Het meest', 'Het minst'],
    quips: [
      'Heeft een gedeelde agenda met het tabblad "slaapvenster".',
      'Rijdt drie extra rondjes over de rotonde, omdat er net eentje slaapt.',
      'Fluistert al vanaf half één, voor de zekerheid.',
      'Heeft de deurbel afgeplakt, met een briefje in hoofdletters.',
      'Neemt overal het campingbedje mee, ook naar de buren.',
      'Probeert spontaan te zijn, maar wel tussen twee en vier.',
      'Weet dat er een schema is. Het hangt ergens op de koelkast.',
      'Laat de kinderen gewoon in de kinderwagen slapen op het terras.'
    ]
  },
  {
    id: 'carrieretwijfels',
    text: 'Wie zegt volgend jaar zijn baan op voor een B&B in Frankrijk?',
    subtitle: 'Carrièretwijfels',
    kind: 'fixed',
    items: ['gijs', 'yara', 'victor', 'isa', 'nora', 'hugo', 'stijn', 'floris'],
    labels: ['Het meest', 'Het minst'],
    quips: [
      'Heeft al een naam voor de B&B en een logo in Canva.',
      'Oefent alvast door het eigen gezin op zondag te laten betalen voor het ontbijt.',
      'Kijkt elke zondag "Ik vertrek" met een notitieblok.',
      'Zoekt onder werktijd op "vervallen boerderij met potentie".',
      'Heeft Franse les gehad en kan nu foutloos een stokbrood bestellen.',
      'Wil wel weg, maar dan op een plek met goede wifi en een Albert Heijn.',
      'Vindt een weekend in de Ardennen al een emigratie.',
      'Weet niet eens waar Frankrijk ligt zonder navigatie.'
    ]
  },
  {
    id: 'korfbal',
    text: 'Wie weet langs de korfballijn altijd beter dan de scheids?',
    subtitle: 'Korfbal',
    kind: 'fixed',
    items: ['fenna', 'carlijn', 'nora', 'boris', 'ruben', 'julia', 'victor', 'joost'],
    labels: ['Het meest', 'Het minst'],
    quips: [
      'Heeft een eigen fluitje mee. Voor de zekerheid.',
      'Kent het spelregelboekje uit het hoofd, inclusief de voetnoten.',
      'Roept "LOPEN!" nog voordat de bal is gevangen.',
      'Coacht beide ploegen tegelijk, op verzoek van geen van beide.',
      'Legt na afloop met bierviltjes uit waar het misging.',
      'Mompelt wat, maar alleen als de koffie op is.',
      'Klapt voor elk doelpunt, ook voor dat van de tegenstander.',
      'Dacht tot de rust dat het basketbal was.'
    ]
  },
  {
    id: 'gezinsagenda',
    text: 'Wie zet niets in de gezinsagenda en is dan verbaasd over wat er gepland staat?',
    subtitle: 'Gezinsagenda',
    kind: 'fixed',
    items: ['yara', 'carlijn', 'pien', 'floris', 'vera', 'ruben', 'nora', 'stijn'],
    labels: ['Het meest', 'Het minst'],
    quips: [
      'Ontdekte pas bij de kerk dat het een bruiloft was, geen verjaardag.',
      'Boekte een weekendje weg op de eigen verjaardag.',
      'Heeft de app wel geïnstalleerd, maar de meldingen staan uit sinds 2019.',
      'Zegt "dat had je moeten zeggen" over iets dat er drie keer in staat.',
      'Schrijft alles op een briefje. Het briefje is kwijt.',
      'Kijkt erin, maar alleen nadat het te laat is.',
      'Zet er wel dingen in, maar in de agenda van het werk.',
      'Plant zo strak dat de rest van het gezin om een vrije middag moet vragen.'
    ]
  },
  {
    id: 'leesbril',
    text: 'Wie ontkent het langst dat een leesbril nodig is?',
    subtitle: 'Leesbril',
    kind: 'fixed',
    items: ['victor', 'julia', 'gijs', 'boris', 'pien', 'nora', 'fenna', 'floris'],
    labels: ['Het meest', 'Het minst'],
    quips: [
      'Houdt de menukaart op armlengte en zegt "het licht is hier gewoon slecht".',
      'Bestelt altijd hetzelfde, zodat de kaart dicht kan blijven.',
      'Vergroot alles op de telefoon naar lettergrootte 40. "Voor de batterij."',
      'Maakt overal een foto van om in te zoomen. Ook van ondertiteling.',
      'Vraagt of jij het even voorleest, "voor de gezelligheid".',
      'Leent stiekem de bril van een ander "om te kijken hoe die staat".',
      'Heeft er een besteld, maar kan de bezorgdatum niet lezen.',
      'Heeft er al drie, in elke kamer één.'
    ]
  },
  {
    id: 'padel',
    text: 'Wie raakt als eerste geblesseerd tijdens een potje padel?',
    subtitle: 'Padel',
    kind: 'fixed',
    items: ['pien', 'victor', 'isa', 'gijs', 'floris', 'boris', 'stijn', 'fenna'],
    labels: ['Het meest', 'Het minst'],
    quips: [
      'Heeft al een kniebrace aan bij het inslaan.',
      'Verrekt iets bij het pakken van de ballen uit de koker.',
      'Gaat vol voor elke bal, ook die van het veld ernaast.',
      'Duikt tegen het glas en vraagt daarna of die bal in was.',
      'Stopt na één set "uit voorzorg", maar blijft wel voor de borrel.',
      'Raakt niet geblesseerd, maar heeft wel spierpijn tot donderdag.',
      'Laat de moeilijke ballen lopen en noemt dat tactiek.',
      'Speelt zo rustig dat er tijd is voor een tussendoortje.'
    ]
  },
  {
    id: 'naar-huis',
    text: 'Welk stel zegt "we gaan zo" en staat twee uur later nog in de gang?',
    subtitle: 'Naar huis',
    kind: 'fixed',
    target: 'couples',
    items: ['gijs-carlijn', 'victor-vera', 'floris-isa', 'joost-pien', 'boris-nora', 'stijn-yara', 'ruben-julia', 'hugo-fenna'],
    labels: ['Het meest', 'Het minst'],
    quips: [
      'Heeft de jassen al drie keer aangetrokken en twee keer weer uitgedaan.',
      'Neemt afscheid van iedereen, en begint daarna gewoon opnieuw.',
      'De een zit al in de auto, de ander is "nog even iets aan het vertellen".',
      'Gaat nu echt weg. Na dit drankje. En het volgende.',
      'Heeft in de gang de beste gesprekken van de hele avond.',
      'Seint elkaar onder tafel dat het tijd is, en ziet het allebei niet.',
      'Gebruikt de oppas als smoes, ook nu de kinderen studeren.',
      'Is al weg. Niemand weet sinds wanneer.'
    ]
  }
];

export function validateQuestions(questions: Question[], playerIds: string[], coupleIds: string[] = []): void {
  const ids = new Set<string>();
  for (const [i, q] of questions.entries()) {
    const where = `questions.ts: vraag ${i + 1} ("${q.text}")`;
    if (!q.id) throw new Error(`${where} heeft geen id`);
    if (ids.has(q.id)) throw new Error(`${where}: id "${q.id}" komt dubbel voor`);
    ids.add(q.id);
    if (q.items.length < MIN_ITEMS || q.items.length > MAX_ITEMS)
      throw new Error(`${where} heeft ${q.items.length} items; moet ${MIN_ITEMS} t/m ${MAX_ITEMS} zijn`);
    if (q.kind !== 'fixed' && q.kind !== 'group') throw new Error(`${where} heeft onbekende kind "${q.kind}"`);
    const target = q.target ?? 'players';
    if (target !== 'players' && target !== 'couples') throw new Error(`${where} heeft onbekende target "${target}"`);
    const known = target === 'couples' ? coupleIds : playerIds;
    const what = target === 'couples' ? 'stel uit couples.ts' : 'speler uit players.ts';
    const options = q.options ?? known;
    for (const id of [...options, ...q.items]) if (!known.includes(id)) throw new Error(`${where}: "${id}" is geen ${what}`);
    if (new Set(options).size !== options.length) throw new Error(`${where}: een optie staat er dubbel in`);
    if (new Set(q.items).size !== q.items.length) throw new Error(`${where}: een ${target === 'couples' ? 'stel' : 'speler'} staat er dubbel in`);
    for (const id of q.items) if (!options.includes(id)) throw new Error(`${where}: "${id}" staat niet in de opties`);
    if (q.quips && q.quips.length !== q.items.length) throw new Error(`${where}: ${q.quips.length} quips voor ${q.items.length} plekken`);
  }
}

export interface ConfiguredQuestion extends Question {
  seconds: number;
}

/** De plekken (vanaf 0) die bij een selectie meedoen: gelijk verdeeld, met altijd de eerste en de laatste */
export function selectedPlaces(total: number, size: number): number[] {
  if (size >= total) return Array.from({ length: total }, (_, i) => i);
  return Array.from({ length: size }, (_, i) => Math.round((i * (total - 1)) / (size - 1)));
}

/** De vragen zoals ze gespeeld worden: alle items, of een selectie met de zinnen die bij die plekken horen */
export function configureQuestions(questions: Question[], mode: RankMode, size: number): ConfiguredQuestion[] {
  if (mode !== 'all' && mode !== 'selection') throw new Error(`settings.ts: onbekende RANK_MODE "${mode}"`);
  if (mode === 'selection' && !(Number.isInteger(size) && size >= MIN_ITEMS && size <= MAX_ITEMS))
    throw new Error(`settings.ts: SELECTION_SIZE is ${size}; moet ${MIN_ITEMS} t/m ${MAX_ITEMS} zijn`);
  return questions.map((q) => {
    const places = selectedPlaces(q.items.length, mode === 'all' ? q.items.length : size);
    return {
      ...q,
      items: places.map((i) => q.items[i]),
      quips: q.quips && places.map((i) => q.quips![i]),
      options: mode === 'all' ? q.items : q.options,
      seconds: q.seconds ?? defaultSeconds(places.length)
    };
  });
}

validateQuestions(RAW_QUESTIONS, PLAYERS.map((p) => p.id), COUPLES.map((c) => c.id));

export const QUESTIONS: ConfiguredQuestion[] = configureQuestions(RAW_QUESTIONS, RANK_MODE, SELECTION_SIZE);
