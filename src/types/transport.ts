/** Calendar and clock values printed by T-Mobilitat, independent of the device time zone. */
export interface Validation {
  date: string;
  time: string;
  station: string;
  agency: string;
  transaction?: string;
  stage?: number;
}

export interface ImportResult {
  entries: Validation[];
  failed: number;
  ignored: number;
  invalid: number;
}

export interface Ranking {
  name: string;
  count: number;
}

export interface TransportSummary {
  total: number;
  first: Validation;
  last: Validation;
  activeDays: number;
  days: Map<string, number>;
  records: string[];
  streak: { start: string; end: string; length: number };
  stations: Ranking[];
  agencies: Ranking[];
  hours: number[];
  weekdays: number[];
  months: Ranking[];
  knownStages: number;
  transfers: number;
  maxStage: number;
  unknownAgencies: number;
  unknownStations: number;
}
