import type { TransportSummary, Validation } from '../types/transport';
import { analyzeTransportData, stationKey } from './analyzeData';
import { formatDay, monthNames, quantity, two, upperFirst } from './dates';

export interface YearData {
  year: number;
  entries: Validation[];
}

export interface ComparedYear {
  year: number;
  summary: TransportSummary;
}

export interface StationHistory {
  name: string;
  counts: number[];
  total: number;
}

export interface Comparison {
  years: ComparedYear[];
  aligned: boolean;
  period: string;
  stations: StationHistory[];
}

export type Wrapped = TransportSummary | Comparison;

export function yearCoverage(entries: Validation[]) {
  const months = new Set(entries.map(({ date }) => date.slice(5, 7)));
  return quantity(months.size, 'mes amb dades', 'mesos amb dades');
}

// Split the already sorted, deduplicated entries, not the files. A single
// download can span New Year's Eve and one year can come from several files.
export function splitYears(entries: Validation[]): YearData[] {
  const groups = new Map<number, Validation[]>();
  for (const entry of entries) {
    const year = Number(entry.date.slice(0, 4));
    if (!groups.has(year)) groups.set(year, []);
    groups.get(year)!.push(entry);
  }
  return Array.from(groups, ([year, entries]) => ({ year, entries })).sort(
    (a, b) => a.year - b.year
  );
}

interface SharedPeriod {
  months: number[];
  through: string;
  label: string;
  excluded: boolean;
}

function describePeriod(months: number[], through: string) {
  const spans: { start: number; end: number }[] = [];
  for (const month of months) {
    const last = spans[spans.length - 1];
    if (last && last.end + 1 === month) last.end = month;
    else spans.push({ start: month, end: month });
  }
  if (months.length === 12 && through === '12-31') return 'De gener a desembre';
  const ranges = spans.map(({ start, end }) => {
    const first = monthNames[start - 1];
    const last = monthNames[end - 1];
    const from = /^[ao]/.test(first) ? 'd’' + first : 'de ' + first;
    // The limit is a month and day in every year, never a UTC timestamp.
    if (end === Number(through.slice(0, 2)) && through !== '12-31') {
      const prefix = start === end ? 'de l’1' : from;
      const to = ['01', '11'].includes(through.slice(-2)) ? 'a l’' : 'al ';
      const day = formatDay('2000-' + through);
      if (start === end && through.endsWith('-01')) return day;
      return `${prefix} ${to}${day}`;
    }
    return start === end ? first : `${from} a ${last}`;
  });
  const last = ranges.pop() ?? '';
  return upperFirst(ranges.length ? ranges.join(', ') + ' i ' + last : last);
}

// The exports contain timestamps, not the requested download boundaries.
// A missing month is unknown, not a month with zero journeys.
export function sharedPeriod(years: YearData[], now: Date): SharedPeriod {
  const through = years.some(({ year }) => year === now.getFullYear())
    ? `${two(now.getMonth() + 1)}-${two(now.getDate())}`
    : '12-31';
  const available = years.map(({ entries }) => {
    const months = new Set<number>();
    for (const { date } of entries) {
      if (date.slice(5) <= through) months.add(Number(date.slice(5, 7)));
    }
    return months;
  });
  const months = Array.from({ length: 12 }, (_, i) => i + 1).filter(
    (m) => available.length > 0 && available.every((set) => set.has(m))
  );
  const excluded = years.some(({ entries }) =>
    entries.some((entry) => !inPeriod(entry, { months, through }))
  );
  return { months, through, label: describePeriod(months, through), excluded };
}

function inPeriod(entry: Validation, period: Pick<SharedPeriod, 'months' | 'through'>) {
  return (
    entry.date.slice(5) <= period.through && period.months.includes(Number(entry.date.slice(5, 7)))
  );
}

function stationHistory(years: ComparedYear[]) {
  const stations = new Map<string, StationHistory>();
  years.forEach(({ summary }, i) => {
    for (const { name, count } of summary.stations) {
      const key = stationKey(name);
      const row = stations.get(key) ?? { name, counts: Array(years.length).fill(0), total: 0 };
      row.counts[i] += count;
      row.total += count;
      stations.set(key, row);
    }
  });
  return Array.from(stations.values()).sort(
    (a, b) => b.total - a.total || a.name.localeCompare(b.name, 'ca')
  );
}

export function compareYears(selection: YearData[], period: SharedPeriod | null): Comparison {
  if (new Set(selection.map((s) => s.year)).size < 2) throw new Error('Tria almenys dos anys.');
  const years = [...selection]
    .sort((a, b) => a.year - b.year)
    .map(({ year, entries }) => {
      const rows = period ? entries.filter((e) => inPeriod(e, period)) : entries;
      if (!rows.length) throw new Error('No hi ha mesos en comú.');
      return { year, summary: analyzeTransportData(rows) };
    });
  return {
    years,
    aligned: !!period,
    period: period?.label ?? 'Dades de períodes diferents',
    stations: stationHistory(years),
  };
}

export function stationChanges(comparison: Comparison, index: number) {
  const { years, stations } = comparison;
  const previous = years[index - 1],
    current = years[index];
  if (!previous?.summary.stations.length || !current?.summary.stations.length) return null;
  return {
    previous: previous.year,
    current: current.year,
    gained: stations.filter((s) => !s.counts[index - 1] && s.counts[index]),
    lost: stations.filter((s) => s.counts[index - 1] && !s.counts[index]),
  };
}
