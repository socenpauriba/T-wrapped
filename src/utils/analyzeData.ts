import type { Ranking, TransportSummary, Validation } from '../types/transport';
import { dayMs, weekday } from './dates';

function add(map: Map<string, number>, key: string) {
  map.set(key, (map.get(key) ?? 0) + 1);
}

function ranking(map: Map<string, number>): Ranking[] {
  return Array.from(map, ([name, count]) => ({ name, count })).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ca')
  );
}

// Preserve accents and station numbers, but ignore casing, whitespace and Unicode composition.
export const stationKey = (name: string) =>
  name.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('ca');

// Transaction numbers can be reused. Compare the time and place too, and never
// use the filename as an identifier (the portal often reuses the same name).
export function mergeValidations(groups: Validation[][]) {
  const unique = new Map<string, Validation>();
  let duplicates = 0;
  for (const entries of groups) {
    for (const entry of entries) {
      const key = JSON.stringify([
        entry.date,
        entry.time,
        entry.transaction,
        stationKey(entry.station),
        entry.agency,
      ]);
      if (unique.has(key)) duplicates++;
      else unique.set(key, entry);
    }
  }
  const entries = [...unique.values()].sort(
    (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time)
  );
  return { entries, duplicates };
}

export function analyzeTransportData(entries: Validation[]): TransportSummary {
  if (!entries.length) throw new Error('Falten validacions.');
  const stations = new Map<string, number>();
  const stationNames = new Map<string, string>();
  const agencies = new Map<string, number>();
  const days = new Map<string, number>();
  const months = new Map<string, number>();
  const hours: number[] = Array(24).fill(0);
  const weekdays: number[] = Array(7).fill(0);
  let transfers = 0,
    knownStages = 0,
    maxStage = 0,
    unknownAgencies = 0,
    unknownStations = 0;
  for (const entry of entries) {
    const { date, time, station, agency, stage } = entry;
    if (station) {
      const key = stationKey(station);
      if (!stationNames.has(key)) stationNames.set(key, station);
      add(stations, stationNames.get(key)!);
    } else unknownStations++;
    if (agency) add(agencies, agency);
    else unknownAgencies++;
    add(days, date);
    add(months, date.slice(0, 7));
    hours[Number(time.slice(0, 2))]++;
    weekdays[weekday(date)]++;
    if (stage) {
      knownStages++;
      if (stage > 1) transfers++;
      maxStage = Math.max(maxStage, stage);
    }
  }
  const dates = [...days.keys()].sort();
  let length = 0;
  let streak = { start: dates[0], end: dates[0], length: 0 };
  let maximum = 0;
  dates.forEach((date, i) => {
    length = i && Date.parse(date) - Date.parse(dates[i - 1]) === dayMs ? length + 1 : 1;
    if (length > streak.length) streak = { start: dates[i - length + 1], end: date, length };
    maximum = Math.max(maximum, days.get(date)!);
  });
  const records = dates.filter((d) => days.get(d) === maximum);
  return {
    total: entries.length,
    first: entries[0],
    last: entries[entries.length - 1],
    days,
    records,
    activeDays: days.size,
    streak,
    hours,
    weekdays,
    months: ranking(months),
    agencies: ranking(agencies),
    stations: ranking(stations),
    transfers,
    knownStages,
    maxStage,
    unknownAgencies,
    unknownStations,
  };
}

const operators: Record<string, string> = {
  FMB: 'Metro de Barcelona',
  TB: 'Bus de Barcelona',
  TRAMBAIX: 'Trambaix',
  TRAMBESOS: 'Trambesòs',
  'RENFE OPERADORA': 'Renfe',
};

export const agencyName = (code: string) => operators[code] ?? code;
