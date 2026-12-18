import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import XLSX from 'xlsx';
import { createServer } from 'vite';

// Use the same TypeScript, JSX and workbook imports as the client, without a listener.
const server = await createServer({
  configFile: false,
  appType: 'custom',
  cacheDir: '.vite/tests',
  esbuild: { jsx: 'automatic' },
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  ssr: { noExternal: ['xlsx'] },
  optimizeDeps: { noDiscovery: true, include: [] },
});
after(() => server.close());

const { parseWorkbook, parseExcelFile, MAX_FILE_BYTES } = await server.ssrLoadModule(
  '/src/utils/excelParser.ts'
);
const { analyzeTransportData, mergeValidations } = await server.ssrLoadModule(
  '/src/utils/analyzeData.ts'
);
const { periods, campaignYear, dateRange } = await server.ssrLoadModule('/src/utils/dates.ts');
const { chapters, questions, comparisonChapters, yearQuestion } =
  await server.ssrLoadModule('/src/utils/chapters.ts');
const { makeDemo, demoYears } = await server.ssrLoadModule('/src/utils/demo.ts');
const { splitYears, compareYears, sharedPeriod, stationChanges, yearCoverage } =
  await server.ssrLoadModule('/src/utils/years.ts');
const header = [
  'Num.Transacción',
  'Data',
  'Agència',
  'Operació',
  'Estació Fix',
  'Estació Emb.',
  'Descripció',
];
const validation = 'Validació d’entrada';

function workbook(rows, bookType = 'xlsx', date1904 = false) {
  const book = XLSX.utils.book_new();
  book.Workbook = { WBProps: { date1904 } };
  XLSX.utils.book_append_sheet(
    book,
    XLSX.utils.aoa_to_sheet([['Històric de moviments'], [], ...rows]),
    'Dades'
  );
  return XLSX.write(book, { type: 'array', bookType });
}

test('Importa les entrades correctes i conserva les validacions sense operadora o parada', () => {
  const result = parseWorkbook(
    workbook(
      [
        header,
        [123, '29/02/2024 00:01:02', 'FMB', validation, 'Nord', '', 'Etapa: 1'],
        [124, '29/02/2024 07:15', 'TB', validation, 'Genèrica', 'Sud', 'Etapa: 2'],
        [125, '2024-02-29 07:30:01', '', validation, 'Fictícia', 'Genèrica'],
        [126, '29/02/2024 09:14', 'TB', validation, 'Nord', '', 'Error: saldo'],
        [127, '29/02/2024 09:30', 'TB', 'Validació de sortida', 'Final'],
        [128, '29/02/2024 09:41', 'TB', 'Inspecció', 'Final'],
        [129, '31/02/2024 11:00', 'TB', validation, 'Final'],
        [130, '29/02/2024 24:00', 'TB', validation, 'Final'],
      ],
      'xls'
    )
  );
  assert.equal(result.entries.length, 3);
  assert.equal(result.failed, 1);
  assert.equal(result.ignored, 2);
  assert.equal(result.invalid, 2);
  assert.deepEqual(
    result.entries.map((e) => e.station),
    ['Nord', 'Sud', '']
  );
  assert.equal(result.entries[0].time, '00:01:02');
  assert.equal(result.entries[2].agency, '');
  const summary = analyzeTransportData(result.entries);
  assert.equal(summary.transfers, 1);
  assert.equal(summary.knownStages, 2);
  assert.equal(summary.unknownAgencies, 1);
  assert.equal(summary.unknownStations, 1);
  assert.equal(summary.stations.length, 2);
});

test('Llegeix capçaleres i operacions en castellà i anglès, fins i tot si el nom acaba en .xls', async () => {
  for (const [fields, op] of [
    [['FECHA', 'AGENCIA', 'OPERACIÓN', 'ESTACIÓN FIJO'], 'Validación de entrada'],
    [['Date', 'Agency', 'Operation', 'Fixed Equipment'], 'Entry validation'],
  ]) {
    const bytes = workbook([fields, ['30/03/2025 00:05', 'TB', op, 'Sud']]);
    const file = { name: 'historial.xls', size: bytes.byteLength, arrayBuffer: async () => bytes };
    const { entries } = await parseExcelFile(file);
    assert.equal(entries[0].date, '2025-03-30');
    assert.equal(entries[0].time, '00:05:00');
  }
});

test('Manté el dia i l’hora locals de les dates numèriques d’Excel', () => {
  for (const date1904 of [true, false]) {
    const serial = Date.UTC(2026, 0, 1) / 86400000 + 25569 - (date1904 ? 1462 : 0) + 60 / 86400;
    const { entries } = parseWorkbook(
      workbook([header, [1, serial, 'TB', validation, 'Centre']], 'xlsx', date1904)
    );
    assert.equal(entries[0].date, '2026-01-01');
    assert.equal(entries[0].time, '00:01:00');
  }
});

test('Rebutja fitxers buits, extensions alienes, llibres sense capçalera i sortides soles', async () => {
  await assert.rejects(parseExcelFile({ name: 'buit.xls', size: 0 }), /buit/);
  await assert.rejects(parseExcelFile({ name: 'fitxer.txt' }), /xls/);
  assert.throws(() => parseWorkbook(workbook([['títol']])), /columnes/);
  assert.throws(
    () =>
      parseWorkbook(
        workbook([header, [2, '01/01/2026 10:00', 'TB', 'Validació de sortida', 'Nord']])
      ),
    /entrades vàlides/
  );
});

test('Rebutja fitxers malmesos, massa grans i sense entrades amb un error clar', async () => {
  const corrupt = new TextEncoder().encode('això no és un Excel').buffer;
  assert.throws(() => parseWorkbook(corrupt), /No hem pogut obrir/);
  assert.throws(() => parseWorkbook(new ArrayBuffer(0)), /buit/);
  await assert.rejects(
    parseExcelFile({ name: 'gran.xlsx', size: MAX_FILE_BYTES + 1 }),
    /massa gran/
  );
  await assert.rejects(
    parseExcelFile({
      name: 'renomenat.xlsx',
      size: corrupt.byteLength,
      arrayBuffer: async () => corrupt,
    }),
    /No hem pogut obrir/
  );
  assert.throws(() => parseWorkbook(workbook([header])), /No hi ha entrades vàlides/);
});

test('Rebutja un CSV renomenat a .xlsx encara que tingui les columnes esperades', async () => {
  const csv = new TextEncoder().encode(
    'Date,Agency,Operation,Fixed Equipment\n30/03/2025 00:05,TB,Entry validation,Sud\n'
  ).buffer;
  assert.throws(() => parseWorkbook(csv), /No hem pogut obrir/);
  await assert.rejects(
    parseExcelFile({
      name: 'historial.xlsx',
      size: csv.byteLength,
      arrayBuffer: async () => csv,
    }),
    /No hem pogut obrir/
  );
});

test('Combina trams en qualsevol ordre i admet números de transacció reutilitzats', () => {
  const a = {
    date: '2024-12-31',
    time: '23:55:00',
    station: 'A',
    agency: 'Bus',
    transaction: '15',
    stage: 1,
  };
  const b = { ...a, date: '2025-01-01', time: '00:05:00' };
  const c = { ...b, station: 'B', time: '00:45:00', stage: 2 };
  const { entries, duplicates } = mergeValidations([
    [c, b],
    [{ ...b }, a],
  ]);
  assert.equal(duplicates, 1);
  assert.deepEqual(entries, [a, b, c]);
  const s = analyzeTransportData(entries);
  assert.equal(s.total, 3);
  assert.deepEqual(s.streak, { length: 2, start: a.date, end: b.date });
  assert.equal(s.hours[0], 2);
  assert.equal(s.hours[23], 1);
  assert.deepEqual(s.records, [b.date]);
  assert.deepEqual(s.weekdays, [0, 1, 2, 0, 0, 0, 0]);
  assert.equal(s.stations[0].count, 2);
  assert.equal(s.transfers, 1);
});

test('Els períodes són consecutius, acaben avui o el 31 de desembre i al gener es proposa l’any anterior', () => {
  const today = new Date(2026, 9, 12);
  assert.deepEqual(periods(2026, today), [
    ['01/01/2026', '30/04/2026'],
    ['01/05/2026', '31/08/2026'],
    ['01/09/2026', '12/10/2026'],
  ]);
  assert.equal(periods(2025, today).at(-1)[1], '31/12/2025');
  assert.equal(campaignYear(new Date(2027, 0, 5)), 2026);
  assert.deepEqual(periods(2027, new Date(2027, 0, 5)), [['01/01/2027', '05/01/2027']]);
  assert.equal(dateRange('2024-04-01', '2024-04-11'), 'De l’1 d’abril a l’11 d’abril');
});

test('La pregunta de parada va a la quarta pantalla, seguida de la resposta i del total de parades', () => {
  const summary = makeDemo(2026);
  const screens = chapters(summary);
  assert.deepEqual(screens.slice(0, 6), ['tunnel', 'first', 'total', 'quiz', 'stations', 'reach']);
  assert.deepEqual(screens.slice(-2), ['end', 'community']);
  assert.deepEqual(Object.keys(questions(summary)).sort(), ['quiz', 'quizDay']);
  for (const question of Object.values(questions(summary))) {
    assert.equal(new Set(question.options).size, 3);
    assert.ok(question.options.includes(question.answer));
  }
});

test('No fa preguntes amb empats o poques dades i sempre ofereix el resum abans del tancament', () => {
  const base = { date: '2026-02-14', time: '08:00:00', agency: '', station: '' };
  const sparse = analyzeTransportData([base]);
  assert.deepEqual(chapters(sparse), ['tunnel', 'first', 'total', 'end', 'community']);
  const tied = analyzeTransportData(['A', 'B', 'C'].map((station) => ({ ...base, station })));
  assert.deepEqual(questions(tied), {});
});

test('La portada inclou Començar i compartir, sense cap botó de pausa', async () => {
  const { default: App } = await server.ssrLoadModule('/src/App.tsx');
  const page = renderToStaticMarkup(createElement(App));
  assert.match(page, /Començar/);
  assert.match(page, /Comparteix l’enllaç/);
  assert.match(page, /per Nuvol.cat/);
  assert.doesNotMatch(page, /Atura el moviment|Pausa el relat|Puja els Excel/);
});

test('La pantalla de Nuvol.cat obre tots dos enllaços en una pestanya nova', async () => {
  const { Community } = await server.ssrLoadModule('/src/components/Community.tsx');
  const html = renderToStaticMarkup(createElement(Community, { paused: true }));
  const links = [...html.matchAll(/<a [^>]+>/g)].map(([a]) => a);
  assert.equal(links.length, 2);
  for (const a of links) assert.match(a, /target="_blank" rel="noopener noreferrer"/);
  assert.match(links[0], /href="https:\/\/www\.instagram\.com\/nuvolpuntcat\/"/);
  assert.match(links[0], /title="@nuvolpuntcat"/);
  assert.match(links[1], /href="https:\/\/nuvol\.cat\/"/);
  assert.match(html, /alt="Nuvol\.cat"/);
  assert.match(html, /aria-label="Les bones idees també ens mouen\."/);
  assert.match(html, /Segueix-nos a Instagram/);
  assert.match(html, /Parlem del teu projecte/);
});

test('La miniatura de les xarxes és un PNG públic de 1200 × 630', async () => {
  const source = await readFile('index.html', 'utf8');
  const url = source.match(/property="og:image"\s+content="([^"]+)"/)[1];
  assert.equal(url, source.match(/name="twitter:image"\s+content="([^"]+)"/)[1]);
  const metadata = JSON.parse(source.match(/type="application\/ld\+json">([\s\S]+?)<\/script>/)[1]);
  assert.equal(metadata.image, url);
  assert.equal(metadata.url, 'https://t-wrapped.nuvol.cat/');
  const asset = await readFile('public' + new URL(url).pathname);
  assert.equal(asset.toString('ascii', 1, 4), 'PNG');
  assert.deepEqual([asset.readUInt32BE(16), asset.readUInt32BE(20)], [1200, 630]);
});

function visit(date, station = 'Nord', time = '08:00:00') {
  return { date, station, time, agency: 'FMB' };
}

test('Un Excel pot incloure tres anys i solapar-se amb un segon Excel', () => {
  const first = parseWorkbook(
    workbook(
      [
        header,
        [35, '31/12/2024 23:59', 'FMB', validation, 'Nord'],
        [36, '01/01/2025 00:01', 'FMB', validation, 'Sud'],
        [37, '01/01/2026 09:00', 'FMB', validation, 'Est'],
      ],
      'xls'
    )
  );
  const other = parseWorkbook(
    workbook([
      header,
      [36, '01/01/2025 00:01', 'FMB', validation, 'Sud'],
      [38, '28/02/2025 11:00', 'FMB', validation, 'Oest'],
    ])
  );
  const merged = mergeValidations([other.entries, first.entries]);
  const years = splitYears(merged.entries);
  assert.equal(merged.duplicates, 1);
  assert.deepEqual(
    years.map((y) => [y.year, y.entries.length]),
    [
      [2024, 1],
      [2025, 2],
      [2026, 1],
    ]
  );
  const annual = analyzeTransportData(years[1].entries);
  assert.equal(annual.streak.length, 1);
  assert.deepEqual(
    annual.stations.map((s) => s.name),
    ['Oest', 'Sud']
  );
  assert.equal(yearCoverage(years[1].entries), '2 mesos amb dades');
  assert.equal(yearCoverage(years[0].entries), '1 mes amb dades');
  assert.throws(() => compareYears(years.slice(1, 2), null), /dos anys/);
});

test('El període comú elimina els mesos absents i aplica la mateixa data de tall als tres anys', () => {
  const years = splitYears([
    visit('2024-01-15'),
    visit('2024-02-29'),
    visit('2024-03-07'),
    visit('2024-03-11'),
    visit('2025-01-31'),
    visit('2025-03-09'),
    visit('2025-03-10', 'Sud'),
    visit('2025-03-11'),
    visit('2026-01-02'),
    visit('2026-02-28'),
    visit('2026-03-10'),
  ]);
  const now = new Date(2026, 2, 10);
  const period = sharedPeriod(years, now);
  assert.deepEqual(period.months, [1, 3]);
  assert.equal(period.through, '03-10');
  assert.equal(period.excluded, true);
  const comparison = compareYears([...years].reverse(), period);
  assert.deepEqual(
    comparison.years.map((y) => [y.year, y.summary.total]),
    [
      [2024, 2],
      [2025, 3],
      [2026, 2],
    ]
  );
  assert.equal(yearQuestion(comparison).answer, '2025');
  assert.deepEqual(yearQuestion(comparison).options, ['2024', '2025', '2026']);
  assert.deepEqual(comparisonChapters(comparison), [
    'tunnel',
    'quizYear',
    'compareActivity',
    'compareStations',
    'compareRoutine',
    'end',
    'community',
  ]);
  const all = compareYears(years, null);
  assert.equal(all.aligned, false);
  assert.equal(yearQuestion(all), undefined);
  assert.deepEqual(
    all.years.map((y) => y.summary.total),
    [4, 4, 3]
  );
  assert.equal(years[0].entries.length, 4);
  const nonconsecutive = [years[0], years[2]];
  const without2025 = sharedPeriod(nonconsecutive, now);
  assert.deepEqual(without2025.months, [1, 2, 3]);
  assert.equal(without2025.label, 'De gener al 10 de març');
  const pair = compareYears(nonconsecutive, without2025);
  assert.deepEqual(
    pair.years.map((y) => y.summary.total),
    [3, 3]
  );
  assert.equal(yearQuestion(pair), undefined);
  assert.equal(sharedPeriod(years.slice(0, 2), now).through, '12-31');
});

test('Quan no hi ha cap mes compartit es poden consultar els registres sense omplir buits amb zeros', () => {
  const years = splitYears([
    visit('2024-02-29', ''),
    visit('2025-03-05', ''),
    visit('2026-05-04', ''),
  ]);
  const empty = sharedPeriod(years, new Date(2026, 11, 13));
  assert.deepEqual(empty.months, []);
  assert.throws(() => compareYears(years, empty), /mesos en comú/);
  const all = compareYears(years, null);
  assert.deepEqual(comparisonChapters(all), [
    'tunnel',
    'compareActivity',
    'compareRoutine',
    'end',
    'community',
  ]);
  assert.equal(stationChanges(all, 1), null);
  assert.equal(all.stations.length, 0);
});

test('El detall de parades conserva els accents i diferencia les coincidències de les altes i les baixes', () => {
  const years = splitYears([
    visit('2024-01-01', 'Gràcia'),
    visit('2024-01-02', 'Nord'),
    visit('2024-01-03', ''),
    visit('2025-01-02', 'GRÀCIA'),
    visit('2025-01-03', 'Est'),
    visit('2025-01-04', 'Est'),
    visit('2026-01-02', 'Gra\u0300cia'),
    visit('2026-01-03', 'Sud'),
    visit('2026-01-04', 'Nord', '14:00:00'),
  ]);
  const c = compareYears(years, sharedPeriod(years, new Date(2026, 11, 13)));
  assert.equal(c.stations.length, 4);
  assert.deepEqual(c.stations[0], { name: 'Gràcia', counts: [1, 1, 1], total: 3 });
  assert.deepEqual(
    stationChanges(c, 1).lost.map((s) => s.name),
    ['Nord']
  );
  assert.deepEqual(
    stationChanges(c, 2).lost.map((s) => s.name),
    ['Est']
  );
  assert.deepEqual(
    stationChanges(c, 2).gained.map((s) => s.name),
    ['Nord', 'Sud']
  );
  assert.equal(c.years[2].summary.hours[14], 1);
});

test('La comparativa admet més de tres anys sense acumular pantalles ni amagar dades', () => {
  const years = splitYears(Array.from({ length: 7 }, (_, i) => visit(`${2020 + i}-01-01`)));
  years[0].entries.push(visit('2020-01-02'));
  const comparison = compareYears(years, sharedPeriod(years, new Date(2026, 11, 13)));
  assert.equal(comparison.years.length, 7);
  assert.equal(comparisonChapters(comparison).length, 6);
  assert.equal(comparison.stations[0].counts.length, 7);
  assert.equal(comparison.stations[0].total, 8);
});

test('L’exemple arriba fins avui i el resum anual coincideix amb les dades del mateix any', () => {
  const now = new Date(2026, 11, 13);
  const years = demoYears(2026, now);
  assert.deepEqual(
    years.map((y) => y.year),
    [2024, 2025, 2026]
  );
  assert.ok(years[2].entries.every((v) => v.date <= '2026-12-13'));
  const period = sharedPeriod(years, now);
  assert.equal(period.label, 'De gener al 13 de desembre');
  const comparison = compareYears(years, period);
  assert.deepEqual(comparison.years[2].summary, makeDemo(2026, now));
  assert.ok(comparison.years.every((y) => y.summary.last.date.slice(5) <= '12-13'));
});

test('La mateixa parada amb majúscules o espais compta una vegada dins i fora de l’any', () => {
  const { entries, duplicates } = mergeValidations([
    [
      visit('2024-01-01', 'Sant Andreu'),
      visit('2024-01-01', 'SANT   ANDREU'),
      visit('2024-02-02', 'Sant andreu'),
      visit('2025-01-01', 'SANT ANDREU'),
      visit('2025-03-01', 'Sant Andreu Arenal'),
    ],
  ]);
  assert.equal(duplicates, 1);
  const years = splitYears(entries);
  assert.deepEqual(analyzeTransportData(years[0].entries).stations, [
    { name: 'Sant Andreu', count: 2 },
  ]);
  assert.deepEqual(
    compareYears(years, null).stations.map((s) => s.counts),
    [
      [2, 1],
      [0, 1],
    ]
  );
});

test('El selector només apareix amb diversos anys i deixa marcats tots els disponibles', async () => {
  const { FileUpload } = await server.ssrLoadModule('/src/components/FileUpload.tsx');
  const { YearPicker } = await server.ssrLoadModule('/src/components/YearPicker.tsx');
  const entries = [visit('2024-05-01'), visit('2025-05-11'), visit('2026-05-14')];
  const years = splitYears(entries);
  const screen = (rows) =>
    renderToStaticMarkup(
      createElement(FileUpload, {
        data: {
          files: [
            { id: 1, name: 'historial.xlsx', result: { entries: rows, failed: 0, invalid: 0 } },
          ],
          years: splitYears(rows),
          entries: rows,
          busy: false,
          duplicates: 0,
        },
      })
    );
  const single = screen(entries.slice(0, 1));
  assert.match(single, /Mira el teu Wrapped/);
  assert.doesNotMatch(single, /Compara els anys/);
  const multi = screen(entries);
  assert.equal((multi.match(/Reviu el 20/g) ?? []).length, 3);
  assert.match(multi, /Compara els anys/);
  assert.doesNotMatch(multi, /Mira el teu Wrapped|3 validacions/);
  const picker = renderToStaticMarkup(createElement(YearPicker, { years, demo: false }));
  assert.equal((picker.match(/checked=""/g) ?? []).length, 3);
  assert.match(picker, /Compara 3 anys/);
});
