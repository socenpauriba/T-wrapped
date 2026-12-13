# T-Wrapped

[T-Wrapped](https://t-wrapped.nuvol.cat/) converteix l’històric de validacions de la T-Mobilitat en un resum del teu any en transport públic. Pots explorar les parades, les hores punta, les operadores i la ratxa més llarga de dies amb viatges. A "Mira un exemple" hi ha un recorregut amb dades fictícies.

## Com fer el teu resum

1. Prem "Començar". Si ja tens els Excel, ves directament a "Puja els Excel".
2. A "Baixa les dades" trobaràs els períodes recomanats i l’enllaç a [l’àrea personal de la T-Mobilitat](https://t-mobilitat.atm.cat/web/t-mobilitat/area-personal/llistat-de-suports). Tria el suport que fas servir.
3. A "Accions", obre "Històric de moviments de suport". Selecciona "Validació d’entrada", indica les dates i descarrega l’Excel.
4. Torna a T-Wrapped i afegeix els fitxers `.xls` o `.xlsx` tots alhora o d’un en un. Si són d’un sol any, prem "Mira el teu Wrapped". Si n’hi ha de diversos anys, tria’n un o prem "Compara els anys".

El web de la T-Mobilitat pot anar molt lent. Si tens molts viatges, la descàrrega de tot l’any pot fallar. Et recomanem baixar un Excel per a cada període.

| Fitxer | Inici         | Final                                       |
| ------ | ------------- | ------------------------------------------- |
| 1      | 1 de gener    | 30 d’abril                                  |
| 2      | 1 de maig     | 31 d’agost                                  |
| 3      | 1 de setembre | Avui o el 31 de desembre si l’any ha acabat |

La guia només mostra els períodes que ja han començat. Al gener proposa l’any anterior.

## Comparar anys

T-Wrapped agrupa les validacions segons la data de cada entrada. Un Excel pot incloure més d’un any i pots afegir diversos fitxers del mateix any. Les entrades repetides només compten una vegada.

Prem "Compara els anys" per obrir un Wrapped independent. Tots els anys surten marcats d’entrada. Pots comparar-ne dos o més, encara que no siguin consecutius. També hi pots accedir des del resum anual. Per provar-ho sense cap fitxer, prem "Començar" i "Compara tres anys d’exemple".

Per defecte, la comparativa inclou els mesos amb validacions de tots els anys triats. Si et falta el juny del 2025, el juny queda fora del càlcul de tots els anys. Si inclous l’any en curs, el límit és el dia i el mes d’avui per a tots els anys. Els fitxers no indiquen si un mes és complet. Si vols comparar períodes diferents, marca "Inclou totes les dades dels Excel". Si no hi ha cap mes en comú, l’aplicació t’avisa abans de mostrar totes les dades.

Als gràfics pots comparar les validacions, els dies actius i la ratxa més llarga. A "Explora els canvis" veuràs les parades en comú i les que apareixen o deixen d’aparèixer respecte de l’any anterior de la selecció. Als horaris pots triar una hora o un dia de la setmana. Cada comparativa té una imatge pròpia per descarregar o compartir.

## Navegació i privacitat

Pots avançar amb els botons, amb les fletxes del teclat o lliscant el dit. Al resum, tria un color i decideix si vols amagar els noms de les parades. Pots descarregar un PNG de 1080 × 1920 píxels o compartir-lo si el dispositiu ho permet. El botó de la portada comparteix l’enllaç públic.

Des del resum, prem "Qui hi ha al darrere?" per conèixer Nuvol.cat. Si tornes al resum, es mantenen el color i les opcions de privacitat de la imatge.

Els fitxers es llegeixen a la memòria del navegador. T-Wrapped no envia l’històric a cap servidor. Per esborrar la sessió, prem "T-Wrapped" a la capçalera o torna a carregar la pàgina.

## Desenvolupament

Les proves s’han fet amb Node.js 22 i npm.

```sh
npm ci
npm run dev
```

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
```

L’aplicació fa servir React i TypeScript. Vite genera l’HTML de la portada en compilar el projecte. Els navegadors carreguen el lector d’Excel quan l’usuari selecciona els primers fitxers.

- `src/utils/excelParser.ts` interpreta el primer full del llibre, respecta la data i l’hora del fitxer i separa les entrades vàlides dels intents fallits.
- `src/utils/analyzeData.ts` combina els fitxers i calcula els indicadors. Per detectar entrades repetides compara data, hora, transacció, parada i operadora.
- `src/utils/years.ts` separa els anys, calcula els períodes en comú i creua les parades.
- `src/utils/chapters.ts` tria les preguntes i ordena les pantalles en funció de les dades disponibles.
- `src/utils/imageExport.ts` dibuixa els resums amb Canvas. La miniatura pública de l’enllaç és `public/t-wrapped.png`.
- `tests/wrapped.test.mjs` genera llibres sintètics per comprovar la importació i el resum.

## Crèdits

Fet amb ♥ per [Pau Riba](https://www.linkedin.com/in/pau-riba-queijas/) amb el suport de [Nuvol.cat](https://nuvol.cat/). És un projecte independent de la T-Mobilitat i de les operadores de transport.

La idea original és d’[@albertgui](https://x.com/albertgui/status/1864674587763499406?s=46). Gràcies a [@8Ad3v](https://github.com/socenpauriba/T-wrapped/pull/1) per la lectura de capçaleres en castellà, a [@dvidaal](https://github.com/socenpauriba/T-wrapped/pull/2) per la imatge de les xarxes i a [@miquelt9](https://github.com/socenpauriba/T-wrapped/issues?q=is%3Apr%20author%3Amiquelt9) per les millores de l’aplicació.

El projecte original es va desenvolupar amb [Bolt.new](https://bolt.new). El codi es distribueix amb llicència MIT. La tipografia Archivo inclou la [llicència SIL Open Font License](src/assets/fonts/OFL-Archivo.txt).
