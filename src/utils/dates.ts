export const two = (n: number) => String(n).padStart(2, '0');
export const monthNames = [
  'gener',
  'febrer',
  'març',
  'abril',
  'maig',
  'juny',
  'juliol',
  'agost',
  'setembre',
  'octubre',
  'novembre',
  'desembre',
];
export const weekdayNames = [
  'dilluns',
  'dimarts',
  'dimecres',
  'dijous',
  'divendres',
  'dissabte',
  'diumenge',
];
export const dayMs = 86400000;
export const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export const weekday = (date: string) => (new Date(date).getUTCDay() + 6) % 7;
export const upperFirst = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
export const formatDay = (date: string, year = false) => {
  const [y, m, d] = date.split('-').map(Number);
  const month = monthNames[m - 1];
  return `${d} ${/^[ao]/.test(month) ? 'd’' : 'de '}${month}${year ? ' de ' + y : ''}`;
};
export function dateRange(from: string, to: string) {
  const withYears = from.slice(0, 4) !== to.slice(0, 4);
  const elide = (d: string) => ['01', '11'].includes(d.slice(-2));
  return `${elide(from) ? 'De l’' : 'Del '}${formatDay(from, withYears)} ${elide(to) ? 'a l’' : 'al '}${formatDay(to, withYears)}`;
}
export const shortDate = (date: string) => date.split('-').reverse().join('/');
export const yearRange = (first: string, last: string) =>
  first.slice(0, 4) === last.slice(0, 4)
    ? first.slice(0, 4)
    : `${first.slice(0, 4)}–${last.slice(0, 4)}`;
export const campaignYear = (now: Date) => now.getFullYear() - Number(now.getMonth() === 0);
export const number = (n: number) => n.toLocaleString('ca-ES');
export const quantity = (n: number, singular: string, plural: string) =>
  `${number(n)} ${n === 1 ? singular : plural}`;
export const validations = (n: number) => quantity(n, 'validació', 'validacions');
export const times = (n: number) => quantity(n, 'vegada', 'vegades');

// Inclusive boundaries. Never suggest dates after today for the current year.
export function periods(year: number, now: Date): [string, string][] {
  const last = year === now.getFullYear() ? now.getMonth() : 11;
  const ranges: [string, string][] = [];
  for (let m = 0; m <= last; m += 4) {
    const end = year === now.getFullYear() && m + 3 >= last ? now : new Date(year, m + 4, 0);
    ranges.push([
      `01/${two(m + 1)}/${year}`,
      `${two(end.getDate())}/${two(end.getMonth() + 1)}/${year}`,
    ]);
  }
  return ranges;
}
