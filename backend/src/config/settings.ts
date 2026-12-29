// Instellingen voor het hele spel.

import type { RankMode } from '../types';

/**
 * Hoeveel opties rangschikt iedereen per vraag?
 * 'selection': een selectie van SELECTION_SIZE uit de items van de vraag. Vooraf ranken: minstens 3, zelf gekozen.
 * 'all': alle items van de vraag (4 t/m 8). Vooraf ranken: ook allemaal.
 * Zet dit vóór de avond goed en schakel niet om tijdens een lopend spel.
 */
export const RANK_MODE: RankMode = 'selection';

/** Aantal opties per vraag bij 'selection' (4 t/m 8) */
export const SELECTION_SIZE = 4;

/** Vanaf zoveel opties tik je op de telefoon de volgorde aan; daaronder sleep je. De langste vraag bepaalt het voor het hele spel. */
export const TAP_FROM = 5;
