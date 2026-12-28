# Portretten laten tekenen door AI

Met deze instructie laat je een AI van een foto een getekend portret maken, in dezelfde stijl als de voorbeelden in
[frontend/src/avatars/](../frontend/src/avatars/). Een speler zonder portret krijgt een anoniem silhouet, dus je kunt
ook met een deel beginnen.

**Vraag je vrienden eerst of het mag.** Je stuurt hun foto naar een AI-dienst, en het portret is bedoeld om op ze te
lijken. Zet je jouw versie van deze repo openbaar, dan staan de portretten er ook in. De map `avatars/foto/` staat in
`.gitignore`, dus de foto's zelf komen niet in git.

## Voorbereiding

1. Voeg de speler toe in [backend/src/config/players.ts](../backend/src/config/players.ts). De bestandsnaam van foto en
   portret is de `id` van die speler.
2. Zet de foto in `avatars/foto/<id>.jpg`; maak de map zelf aan. Kies een foto waarop het gezicht van voren en goed
   zichtbaar is. Staan er meer mensen op, snijd hem dan bij.

## Route A: een AI-assistent tekent een SVG (aanbevolen)

Dit werkt met een programmeerassistent die je foto's kan bekijken en bestanden in deze repo kan maken, zoals Claude
Code. De voorbeelden zijn zo gemaakt. Een SVG blijft scherp op elk formaat, en je kunt achteraf vragen om een andere
bril of een smaller gezicht.

Open de assistent in de hoofdmap van deze repo en geef hem deze prompt:

```text
Maak een portret voor elke foto die direct in avatars/foto/ staat (niet in avatars/foto/verwerkt/).
Bekijk elke foto en een paar bestaande SVG's in frontend/src/avatars/, en volg precies die stijl en opbouw:

- viewBox 0 0 100 100, width en height 512; vierkant borstbeeld, gecentreerd.
- Strakke, moderne vectorillustratie met vlakke kleuren en zachte, vlakke schaduwen (zwart, 5-15% dekking):
  rechterkant van het gezicht, onder de haarlijn, onder de kin en aan de rechterschouder.
- Achtergrond: donkere, subtiel verlichte studio. Kies een palet uit de tabel in avatars/PROMPT.md: een vlak in de
  donkere kleur, met daarover een radialGradient (cx 50%, cy 35%, r 65%) van de accentkleur op 0.28 dekking naar de
  donkere kleur. Neem bij voorkeur een palet dat nog weinig gebruikt is.
- Herkenbaar: vorm van het gezicht, kapsel, haarkleur en haarlijn, baard of stoppels, bril, en vooral de
  typische glimlach van de foto.
- Ogen als donkere stippen met een wit lichtpuntje, of als lachboogjes. Wenkbrauwen in de haarkleur, de neus als één
  lijn, roze wangen.
- De kleding is eenvoudig. De kleur hoeft niet zoals op de foto; kies wat goed bij de achtergrond past.
- Geen tekst in de tekening. Zet ook geen naam, beschrijving van de persoon of ander commentaar in het bestand.

Sla het portret op als frontend/src/avatars/<id>.svg, waarbij <id> de bestandsnaam van de foto zonder extensie is.
Controleer dat die id in backend/src/config/players.ts staat, en zet daar bgTone op de donkere kleur van het palet.

Maak daarna een schermafbeelding van het portret, leg die naast de foto en verbeter de gelijkenis tot de persoon
direct herkenbaar is. Controleer dat `npm run build` slaagt. Verplaats de verwerkte foto naar
avatars/foto/verwerkt/.
```

Kan je assistent geen schermafbeeldingen maken? Open de SVG dan zelf in een browser en zeg wat er niet klopt.

## Route B: een beeldgenerator

Dit werkt met een AI die afbeeldingen maakt, zoals ChatGPT of Gemini. De stijl komt minder precies overeen, en
bijstellen is lastiger.

1. Open een van de voorbeelden in een browser, bijvoorbeeld `frontend/src/avatars/boris.svg`, en maak er een
   schermafbeelding van. De meeste beeldgenerators lezen geen SVG.
2. Upload de foto en de schermafbeelding, en gebruik deze prompt. Vul `<donker>` en `<accent>` in uit de tabel:

```text
Maak een vierkant 1:1 portret van de persoon op de foto, in precies de stijl van de andere afbeelding: strakke,
moderne vectorillustratie met vlakke kleuren en zachte, vlakke schaduwen, borstbeeld in het midden. Maak de persoon
herkenbaar aan de vorm van het gezicht, het kapsel en de haarkleur, bril en baard, en neem de typische glimlach van
de foto over. Achtergrond: donkere, subtiel verlichte studio in kleur <donker>, met in het midden een zachte ronde
gloed in <accent>. Eenvoudige, effen kleding. Geen tekst, geen rand, 512x512.
```

3. Sla het resultaat op als `frontend/src/avatars/<id>.png` en zet `bgTone` in `players.ts` op de donkere kleur.

## Klaar?

Bouw en start het spel opnieuw (`npm run build` en `npm start`). Het portret staat dan op alle schermen. Zorg dat er
per speler maar één bestand is, dus niet `isa.svg` naast `isa.png`.

## Paletten

| Naam | Donker (`bgTone`) | Accent |
|------|-------------------|--------|
| rood | `#2A161B` | `#EF4444` |
| rozerood | `#2B151D` | `#F43F5E` |
| roze | `#291522` | `#EC4899` |
| paars | `#20162B` | `#A855F7` |
| violet | `#1B182E` | `#8B5CF6` |
| blauw | `#141E30` | `#3B82F6` |
| teal | `#122424` | `#14B8A6` |
| groen | `#112621` | `#10B981` |
| amber | `#282012` | `#F59E0B` |
| oranje | `#2B1B14` | `#F97316` |
