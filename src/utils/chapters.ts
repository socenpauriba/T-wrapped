import type { TransportSummary } from '../types/transport';
import type { Comparison } from './years';
import { pine, ink, mint, lime, orange, pink } from './art';
import { upperFirst, weekdayNames } from './dates';

const comparisonNames = {
  quizYear: 'Endevina l’any',
  compareActivity: 'Activitat per any',
  compareStations: 'Parades al llarg dels anys',
  compareRoutine: 'Horaris per any',
};
export const names = {
  ...comparisonNames,
  tunnel: 'Inici',
  first: 'Primera validació',
  total: 'Validacions',
  reach: 'Parades diferents',
  days: 'La ratxa més llarga',
  month: 'Mesos',
  hours: 'Hores',
  quizDay: 'Endevina el dia',
  week: 'Dies de la setmana',
  quiz: 'Endevina la parada',
  stations: 'Parades',
  agencies: 'Operadores',
  transfers: 'Transbordaments',
  end: 'Resum',
  community: 'Nuvol.cat',
};
export type Screen = keyof typeof names;
export type ComparisonChapter = keyof typeof comparisonNames;
export type Chapter = Exclude<Screen, 'tunnel' | 'end' | 'community' | ComparisonChapter>;
export const isComparisonChapter = (name: Screen): name is ComparisonChapter =>
  name in comparisonNames;

export const themes: Record<Screen, [string, string]> = {
  tunnel: [ink, lime],
  quizYear: [orange, ink],
  compareActivity: [lime, ink],
  compareStations: [ink, mint],
  compareRoutine: [pink, ink],
  first: [orange, ink],
  total: [lime, ink],
  reach: [mint, ink],
  days: [ink, lime],
  month: [mint, ink],
  quizDay: [ink, mint],
  week: [pine, lime],
  hours: [pink, ink],
  quiz: [ink, mint],
  stations: [lime, ink],
  agencies: [pine, lime],
  transfers: [mint, ink],
  end: [ink, mint],
  community: [mint, ink],
};

export interface Question {
  title: string;
  answer: string;
  options: string[];
}

// Ask only questions with three plausible answers and a single winner.
export function questions(s: TransportSummary) {
  const result: Partial<Record<Screen, Question>> = {};
  const count = s.stations.length;
  const days = s.weekdays.map((n, i) => ({ n, i })).sort((a, b) => b.n - a.n);
  if (days[0].n > days[1].n && days[2].n > 0)
    result.quizDay = {
      title: 'Quin dia de la setmana has validat més cops?',
      answer: upperFirst(weekdayNames[days[0].i]),
      options: days
        .slice(0, 3)
        .sort((a, b) => a.i - b.i)
        .map((d) => upperFirst(weekdayNames[d.i])),
    };
  if (count >= 3 && s.stations[0].count > s.stations[1].count)
    result.quiz = {
      title: 'A quina parada has validat més cops?',
      answer: s.stations[0].name,
      options: s.stations
        .slice(0, 3)
        .map((stop) => stop.name)
        .sort((a, b) => a.localeCompare(b, 'ca')),
    };
  return result;
}

export function chapters(s: TransportSummary) {
  const sections: Screen[] = ['tunnel', 'first', 'total'];
  const quiz = questions(s);
  if (quiz.quiz) sections.push('quiz');
  if (s.stations.length) sections.push('stations', 'reach');
  if (s.activeDays > 1) sections.push('days');
  if (s.months.length > 1) sections.push('month');
  if (quiz.quizDay) sections.push('quizDay');
  if (s.activeDays > 1) sections.push('week');
  if (s.total > 1) sections.push('hours');
  if (s.agencies.length) sections.push('agencies');
  if (s.transfers) sections.push('transfers');
  sections.push('end', 'community');
  return sections;
}

export function yearQuestion({ years, aligned }: Comparison): Question | undefined {
  if (!aligned || years.length > 5) return;
  const top = Math.max(...years.map(({ summary }) => summary.total));
  const winners = years.filter(({ summary }) => summary.total === top);
  if (winners.length !== 1) return;
  return {
    title: 'Quin any has validat més cops?',
    options: years.map(({ year }) => String(year)),
    answer: String(winners[0].year),
  };
}

export function comparisonChapters(comparison: Comparison): Screen[] {
  const screens: Screen[] = ['tunnel'];
  if (yearQuestion(comparison)) screens.push('quizYear');
  screens.push('compareActivity');
  if (comparison.stations.length) screens.push('compareStations');
  screens.push('compareRoutine', 'end', 'community');
  return screens;
}
