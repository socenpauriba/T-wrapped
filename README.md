[![T-Wrapped. El teu any en moviment. El resum de la teva T-Mobilitat.](public/t-wrapped.png)](https://t-wrapped.nuvol.cat/)

<p align="center">
  <a href="https://github.com/socenpauriba/T-wrapped/stargazers"><img alt="Estrelles a GitHub" src="https://img.shields.io/github/stars/socenpauriba/T-wrapped?style=for-the-badge&amp;label=Estrelles&amp;labelColor=052522&amp;color=c2ff36"></a>
  <a href="https://github.com/socenpauriba/T-wrapped/forks"><img alt="Forks a GitHub" src="https://img.shields.io/github/forks/socenpauriba/T-wrapped?style=for-the-badge&amp;label=Forks&amp;labelColor=052522&amp;color=a4f3d5"></a>
  <a href="https://github.com/socenpauriba/T-wrapped/graphs/contributors"><img alt="Persones que han contribuït al codi" src="https://img.shields.io/github/contributors/socenpauriba/T-wrapped?style=for-the-badge&amp;label=Contribu%C3%AFdors&amp;labelColor=052522&amp;color=ff782e"></a>
</p>

Quina diries que és la parada on has validat més cops? **T-Wrapped** et deixa fer la teva aposta abans de revelar-te la resposta. Amb l’històric de la T-Mobilitat pots reviure el teu any en transport públic i descobrir com han canviat els teus trajectes amb el temps.

**[Fes el teu T-Wrapped](https://t-wrapped.nuvol.cat/)** o tria "Mira un exemple" per provar-lo amb dades fictícies.

## Els teus viatges

Prem "Començar" i segueix les instruccions de "Baixa les dades". Si ja tens l’històric, ves directament a "Puja els fitxers". Pots afegir-los tots alhora o d’un en un.

Si hi ha dades de més d’un any, pots reviure’n un o triar **"Compara els anys"**. Veuràs quines parades es repeteixen, com ha canviat la teva hora punta i quin any vas encadenar més dies de viatge.

**Les dades es queden al teu dispositiu.** Abans de compartir el resum, pots amagar els noms de les parades.

<details>
<summary>Si el web de la T-Mobilitat va lent</summary>

A [l’àrea personal](https://t-mobilitat.atm.cat/web/t-mobilitat/area-personal/llistat-de-suports), tria la targeta o el mòbil. A "Accions", obre "Històric de moviments de suport" i selecciona "Validació d’entrada".

Si la descàrrega de tot l’any falla, baixa les dades en format Excel en tres parts.

| Inici         | Final          |
| ------------- | -------------- |
| 1 de gener    | 30 d’abril     |
| 1 de maig     | 31 d’agost     |
| 1 de setembre | 31 de desembre |

Si tries l’any en curs, posa la data d’avui com a data final de l’últim període. T-Wrapped només compta una vegada les validacions repetides.

</details>

## T-Wrapped als mitjans

- **El Periódico** (19/12/2026). [T-Wrapped 2026, el resum dels teus viatges amb la T-Mobilitat](https://www.elperiodico.com/es/barcelona/20261219/t-wrapped-2026-spotify-wrapped-t-mobilitat-barcelona-metro-bus-tren-137469349).
- **Versió RAC1** (14/12/2026). [Entrevista a Pau Riba](https://pod.enacast.com/c/versio-rac1/dilluns-141226-15-h) sobre l’origen del projecte i la privacitat de les dades, a partir del minut 51:17.
- **Time Out Barcelona** (13/12/2024). [Com descobrir les parades on més has validat](https://www.timeout.cat/barcelona/ca/noticies/el-wrapped-del-transport-el-resum-que-et-diu-els-trajectes-que-fas-mes-i-les-teves-parades-favorites-121324).
- **RAC1** (12/12/2024). [Més de 30.000 persones van fer servir T-Wrapped els tres primers dies](https://www.rac1.cat/tecnologia/20241212/218754/resum-any-teus-viatges-transport-public-descobreix-t-wrapped.html).

## Crèdits

Fet amb ♥ per [Pau Riba](https://www.linkedin.com/in/pau-riba-queijas/) amb el suport de [Nuvol.cat](https://nuvol.cat/).

Tot va començar amb [una piulada d’@albertgui](https://x.com/albertgui/status/1864674587763499406). També volem donar les gràcies a les persones que hi han col·laborat.

- [@8Ad3v](https://github.com/socenpauriba/T-wrapped/pull/1) per fer possible la lectura de les capçaleres en castellà.
- [@dvidaal](https://github.com/socenpauriba/T-wrapped/pull/2) pel disseny de la imatge per a les xarxes.
- [@miquelt9](https://github.com/socenpauriba/T-wrapped/issues?q=is%3Apr%20author%3Amiquelt9) per les millores de l’aplicació i les imatges de les operadores de les primeres edicions.
- [@alexgasconn](https://github.com/socenpauriba/T-wrapped/pull/12) per proposar millores als gràfics, com el mapa de calor per dies i hores.

T-Wrapped és un projecte independent de la T-Mobilitat i de les operadores de transport.

## Desenvolupament

El projecte fa servir React, TypeScript i Vite. Per executar-lo en local amb Node.js 22 i npm, clona el repositori i executa aquestes ordres.

```sh
npm ci
npm run dev
```

<details>
<summary>Comprovacions i estructura del codi</summary>

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
```

- [Importació](src/utils/excelParser.ts) i [anàlisi de les validacions](src/utils/analyzeData.ts).
- [Comparació d’anys](src/utils/years.ts). Per defecte, es comparen els mesos amb validacions de tots els anys triats. Si hi ha l’any en curs, s’aplica la mateixa data de tall a tots els anys.
- [Ordre de les pantalles i preguntes](src/utils/chapters.ts).
- [Generació de les imatges per compartir](src/utils/imageExport.ts).
- [Proves amb dades fictícies](tests/wrapped.test.mjs).

</details>

El codi es distribueix amb llicència MIT i la tipografia Archivo amb la [SIL Open Font License](src/assets/fonts/OFL-Archivo.txt).
