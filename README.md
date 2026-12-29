# Friendly Fire

![Het grote scherm onthult wie op plek 1 staat; op de telefoon sleept een speler de vrienden in volgorde](docs/friendly-fire.png)

Een feestspel voor een groep vrienden die elkaar iets te goed kent. Elke vraag gaat over een paar mensen of
stellen uit de groep, zoals "Wie ontkent het langst dat een leesbril nodig is?". Iedereen zet ze op zijn eigen telefoon in
volgorde. Het grote scherm onthult de uitslag, van de laatste plek naar plek 1, en houdt de stand bij.

De spelers in deze repo zijn verzonnen. Zet je eigen vrienden en vragen erin en je kunt spelen. Het spel zelf is in het
Nederlands.

## Zo loopt een avond

1. **Vooraf**: iedereen krijgt een persoonlijke link en kan in de dagen ervoor per vraag minstens 3 vrienden
   of stellen ranken, met een opmerking erbij. De organisatie gebruikt dat om de vragen, de volgorde en de grappen te maken.
2. **Lobby**: het grote scherm laat zien wie er is. Wie later binnenkomt, doet mee vanaf de volgende vraag.
3. **Vraag**: iedereen zet de 4 spelers of stellen in volgorde, tegen de klok. Elke speler of elk stel dat je op
   de juiste plek zet, levert 100 punten op; één plek ernaast is 50. Een snel, goed antwoord levert tot 100 punten extra op.
4. **Onthulling**: per plek eerst de grappige zin, groot in beeld, dan pas wie het is.
5. **Tussenstand**, volgende vraag, en aan het eind een podium.

## Starten

Je hebt [Node.js](https://nodejs.org) 22.13 of nieuwer nodig.

```sh
npm run install:all
npm run build
npm start
```

In de terminal staan nu de link voor het grote scherm en een link per speler. Telefoons op hetzelfde netwerk kunnen
meedoen, als de firewall van je computer poort 8080 doorlaat. Is die poort bezet, start dan met
`PORT=8090 npm start` (in PowerShell: `$env:PORT=8090; npm start`).

> **Zet je het spel online? Vervang eerst alle links.** De tokens in deze repo (`demo-…`) zijn voor iedereen te
> lezen. Met `demo-host-scherm` kan een vreemde het spel bedienen en alle inzendingen bekijken.

## Je eigen spel maken

### Spelers

In [backend/src/config/players.ts](backend/src/config/players.ts) staat per speler een `id`, `name` en `token`, en
bovenaan `HOST_TOKEN` voor het grote scherm. Maak voor elke speler en voor het scherm een nieuwe token
van minstens 12 tekens:

```sh
node -e "console.log(require('crypto').randomBytes(9).toString('base64url'))"
```

De link van een speler is `/p/<token>/<id>`, die van het grote scherm `/host/<HOST_TOKEN>`. De `id` staat er alleen bij
om te zien van wie de link is.

### Stellen

Een vraag kan ook over stellen gaan. In [backend/src/config/couples.ts](backend/src/config/couples.ts) staan per stel twee
speler-id's. De id van het stel volgt daaruit: `floris` en `isa` worden `floris-isa`. Speel je zonder stellen, haal dan de
vraag met `target: 'couples'` weg en maak de lijst leeg.

### Portretten

Zet een vierkante afbeelding in `frontend/src/avatars/` met de `id` van de speler als naam, bijvoorbeeld `isa.svg`.
`.png`, `.webp` en `.jpg` mogen ook. Zonder afbeelding krijgt een speler een anoniem silhouet. Van het blok `avatar`
in `players.ts` gebruikt de app alleen `bgTone`, de kleur achter het portret; de rest kun je laten staan.

Je kunt een AI de portretten laten tekenen van foto's, in dezelfde stijl als de voorbeelden. De prompts en uitleg
staan in [avatars/PROMPT.md](avatars/PROMPT.md).

### Vragen

In [backend/src/config/questions.ts](backend/src/config/questions.ts):

- `items`: 4 tot en met 8 speler-id's **in de juiste volgorde**, plek 1 bovenaan. De telefoons en het scherm schudden ze.
- `target`: zet op `'couples'` als de vraag over stellen gaat; `items` zijn dan id's van stellen.
- `quips`: een zin per plek, plek 1 bovenaan. Weglaten mag.
- `labels`: wat de eerste en de laatste plek betekenen.
- `kind`: `fixed` als jij de volgorde bepaalt, `group` als de gemiddelde volgorde telt van
  alle antwoorden tijdens het spel. De volgorde van `items` telt dan alleen bij gelijkspel.
- `seconds`: bedenktijd. Standaard 30, en 35 als je 7 of 8 opties moet rangschikken.
- `options`: uit wie je bij het vooraf ranken kunt kiezen. Standaard alle spelers of stellen.

Verander de `id` van een vraag niet meer als mensen al vooraf gerankt hebben: hun antwoorden hangen eraan.

### Vier opties of allemaal

In [backend/src/config/settings.ts](backend/src/config/settings.ts) kies je voor het hele spel hoeveel iedereen per vraag
rangschikt:

| `RANK_MODE` | Tijdens het spel | Vooraf ranken |
|---|---|---|
| `'selection'` (standaard) | 4 opties per vraag, aan te passen met `SELECTION_SIZE` | minstens 3, zelf gekozen |
| `'all'` | alle `items` van de vraag, dus maximaal 8 | alle `items` van de vraag |

Je hoeft de vragen niet aan te passen als je wisselt. Bij `'selection'` pakt het spel een selectie die gelijk over de
volgorde is verdeeld. Heeft een vraag 8 `items`, dan zijn dat plek 1, 3, 6 en 8, met de zinnen die erbij horen.

Bij minder dan 5 opties sleep je ze op je telefoon in volgorde, vanaf 5 tik je ze op volgorde aan. De vraag met de meeste
opties bepaalt dat voor het hele spel.

Wissel niet tijdens een lopend spel. Rankings die al vooraf zijn ingevuld blijven bewaard, maar tellen bij `'all'` pas mee
als ze volledig zijn.

### Andere gelegenheid

De schermen noemen oudejaarsavond en 31 december. Speel je op een andere avond, zoek dan in `frontend/src/` op
`oudejaarsavond` (ook met een hoofdletter) en `31 dec`, en pas de teksten aan.

### Daarna

Bij een fout in de spelers of vragen start het spel niet, en zegt de melding wat er mis is. Bouw en start opnieuw na een
wijziging.

## Het grote scherm bedienen

- **Spatie** of **Enter**: volgende stap. **Pijltje links**: een stap terug, waar dat kan.
- Met de knoppen sla je een vraag over, spring je naar de top 3, onthul je alles in één keer of begin je opnieuw. Opnieuw beginnen wist de
  punten, maar niet wat er vooraf is ingevuld.
- Vooraf ranken kan alleen zolang het eerste scherm openstaat. Open je de lobby, dan is het gesloten, tot je een stap
  teruggaat of opnieuw begint.
- **Bekijk inzendingen** op het eerste scherm toont per vraag wie hoe vaak gekozen is, op welke plek en met welke
  opmerkingen, zonder wie dat invulde. Je kunt het ook downloaden als CSV of JSON.

## Gegevens

De spelstand en de inzendingen staan als JSON in `backend/data/`, of in de map die je met `DATA_DIR` opgeeft. Na een
herstart gaat het spel verder waar het was. Voor een schone start stop je het spel en verwijder je die map; ook de
inzendingen zijn dan weg.

Het grote scherm en de downloads zijn anoniem, maar in `pre-rankings.json` staat wel per speler wat die invulde. Wie bij
de server kan, kan dat dus lezen.

## Docker

```sh
docker build -t friendly-fire .
docker run -p 8080:8080 -v friendly-fire-data:/data -e PUBLIC_URL=https://spel.example.com friendly-fire
```

`PUBLIC_URL` is het adres waarop je het spel bereikbaar maakt; de links in de log beginnen daarmee.

## Ontwikkelen

```sh
npm run dev:backend    # poort 8080, print de links
npm run dev:frontend   # poort 5173, ververst vanzelf
npm test
```

De backend (Hono) houdt de spelstand in het geheugen en stuurt elke wijziging direct naar alle schermen. De frontend
is React met Vite en Tailwind.
