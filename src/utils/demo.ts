import type { Validation } from '../types/transport';
import { dayMs, isoDay, two } from './dates';
import { analyzeTransportData } from './analyzeData';

// Fictional, repeatable example. No exports or private histories are shipped.
function demoEntries(year: number, offset: number, now?: Date) {
  const places = [
    ['Catalunya', 'FMB'],
    ['Fontana', 'FMB'],
    ['Urquinaona', 'FMB'],
    ['Universitat', 'FMB'],
    ['Sant Antoni', 'FMB'],
    ['La Sagrera', 'FMB'],
    ['Gràcia', 'FGC'],
    ['Glòries', 'TRAMBESOS'],
    ['Arc de Triomf', 'RENFE OPERADORA'],
    ['Mercat del Ninot', 'TB'],
    ['Muntaner', 'FGC'],
    ['Poblenou', 'FMB'],
  ];
  let seed = 25 + offset;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const entries: Validation[] = [];
  for (let d = Date.UTC(year, 0, 1); d < Date.UTC(year, 11, 30); d += dayMs) {
    const weekend = [0, 6].includes(new Date(d).getUTCDay());
    if (random() < (weekend ? 0.6 : 0.22) + offset * 0.07) continue;
    const trip = (h: number, stop: number, stage = 1) => {
      const [station, agency] = places[(stop + offset * 2) % places.length];
      entries.push({
        date: isoDay(d),
        time: `${two(h)}:${two(Math.floor(random() * 60))}:00`,
        station,
        agency,
        stage,
      });
    };
    trip(
      weekend ? 11 : random() < 0.75 ? 8 + offset : 9 + offset,
      random() < 0.5 ? 1 : Math.floor(random() * places.length)
    );
    if (random() < 0.24) trip(12, 6, 2);
    if (random() < 0.83)
      trip(
        17 + Math.floor(random() * 5),
        random() < 0.38 ? 0 : Math.floor(random() * places.length)
      );
    if (random() < 0.1) trip(23, 9);
  }
  // A few one-off stops keep the sample useful for comparing frequencies.
  const occasional = [
    ['Lesseps', 'Pàdua', 'Verdaguer', 'Rocafort', 'Monumental'],
    ['Joanic', 'Verdaguer', 'Maragall', 'Sants Estació'],
    ['Liceu', 'Sants Estació', 'Espanya'],
  ];
  occasional[offset].forEach((station, i) => {
    const sample = entries[Math.floor((entries.length * (i + 1)) / 6)];
    sample.station = station;
    sample.agency = station === 'Pàdua' ? 'FGC' : 'FMB';
  });
  if (now && year === now.getFullYear()) {
    const today = `${year}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
    return entries.filter((entry) => entry.date <= today);
  }
  return entries;
}

export function makeDemo(year: number, now?: Date) {
  return analyzeTransportData(demoEntries(year, 0, now));
}

export function demoYears(year: number, now = new Date()) {
  return [2, 1, 0].map((offset) => ({
    year: year - offset,
    entries: demoEntries(year - offset, offset, now),
  }));
}
