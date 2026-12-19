import { read, utils, SSF } from 'xlsx';
import type { ImportResult } from '../types/transport';
import { isoDay, two } from './dates';

// Rebutja fitxers de més de 25MB per evitar que el parser ho carregui a memòria
export const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_ROWS = 200_000;
const OPEN_ERROR = 'No hem pogut obrir el fitxer. Torna’l a baixar del web de la T-Mobilitat.';

function isExcelBuffer(buffer: ArrayBuffer) {
  if (buffer.byteLength < 4) return false;
  const bytes = new Uint8Array(buffer);
  // .xlsx is a ZIP; .xls is an OLE compound document
  return (
    (bytes[0] === 0x50 && bytes[1] === 0x4b) ||
    (bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0)
  );
}

function normalize(cell: unknown) {
  return String(cell ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function findColumns(header: unknown[]) {
  const fields = header.map(normalize);
  const index = (...names: string[]) => fields.findIndex((v) => names.includes(v));
  return {
    date: index('data', 'fecha', 'date'),
    agency: index('agencia', 'agency'),
    operation: index('operacio', 'operacion', 'operation'),
    station: index(
      'estacio fix',
      'estacion fijo',
      'estacion fija',
      'fixed equipment',
      'fixed station'
    ),
    boarding: index('estacio emb', 'estacion emb', 'boarding station'),
    transaction: index(
      'num transaccion',
      'num transaccio',
      'transaction num',
      'transaction number'
    ),
    description: index('descripcio', 'descripcion', 'description'),
  };
}

// Read the civil time in the file, even if the device is outside Catalonia.
// Excel may store a serial (1900 or 1904 epoch), or an already formatted string.
function timestamp(value: unknown, date1904: boolean) {
  let year: number, month: number, day: number, hour: number, minute: number, second: number;
  if (typeof value === 'number') {
    const parts = SSF.parse_date_code(Math.round(value * 86400) / 86400, { date1904 });
    if (!parts) return null;
    ({ y: year, m: month, d: day, H: hour, M: minute, S: second } = parts);
  } else {
    const fields = String(value)
      .trim()
      .match(/^(\d{1,4})[./-](\d{1,2})[./-](\d{1,4})[T\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (!fields) return null;
    const [, a, b, c, h, m, s] = fields;
    [year, month, day] = a.length === 4 ? [+a, +b, +c] : [+c, +b, +a];
    [hour, minute, second] = [+h, +m, Number(s || 0)];
  }
  if (year < 1900 || year > 9999 || hour > 23 || minute > 59 || second > 59) return null;
  const date = `${year}-${two(month)}-${two(day)}`;
  if (isoDay(Date.UTC(year, month - 1, day)) !== date) return null;
  return { date, time: `${two(hour)}:${two(minute)}:${two(second)}` };
}

function isEntry(value: unknown) {
  const op = normalize(value);
  return (
    /^(validacio|validacion|validation)$/.test(op) ||
    /^(validacio|validacion) (d |de )?entrada\b/.test(op) ||
    /^(entry validation|validation (of )?entry|check in validation)\b/.test(op)
  );
}

// Some bus validators report a route but no actual boarding location.
// Route endpoints are not evidence that the passenger boarded there.
function namedStop(value: string) {
  const key = normalize(value);
  return /^(|generic[ao]?|fictici[ao]?|unknown|desconeguda?|desconocid[ao]|n a|sense informar)$/.test(
    key
  )
    ? ''
    : value;
}

export function parseWorkbook(buffer: ArrayBuffer): ImportResult {
  if (!buffer.byteLength) throw new Error('El fitxer és buit. Torna’l a descarregar.');
  if (!isExcelBuffer(buffer)) throw new Error(OPEN_ERROR);
  let workbook;
  try {
    // Read one row past the limit so we can reject overflow instead of truncating silently.
    workbook = read(buffer, {
      type: 'array',
      sheets: 0,
      cellFormula: false,
      cellHTML: false,
      sheetRows: MAX_ROWS + 1,
    });
  } catch {
    throw new Error(OPEN_ERROR);
  }
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!sheet) throw new Error('El llibre és buit.');
  const rows = utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: true, blankrows: false });
  if (rows.length > MAX_ROWS)
    throw new Error('El fitxer té massa files. Descarrega l’històric en períodes més curts.');
  const start = rows.findIndex((row) => {
    const c = findColumns(row);
    return c.date >= 0 && c.operation >= 0 && c.agency >= 0 && c.station >= 0;
  });
  if (start < 0)
    throw new Error('Falten columnes. Tria l’Excel de l’històric de moviments de la T-Mobilitat.');

  const col = findColumns(rows[start]);
  const result: ImportResult = { entries: [], failed: 0, invalid: 0, ignored: 0 };
  for (const row of rows.slice(start + 1)) {
    if (!isEntry(row[col.operation])) {
      if (row[col.operation]) result.ignored++;
      continue;
    }
    const field = (i: number) =>
      String(row[i] ?? '')
        .trim()
        .replace(/\s+/g, ' ');
    const description = field(col.description);
    if (/^error\b/i.test(description)) {
      result.failed++;
      continue;
    }
    const stamp = timestamp(row[col.date], !!workbook.Workbook?.WBProps?.date1904);
    if (!stamp) {
      result.invalid++;
      continue;
    }
    const stage = Number(description.match(/\b(?:etapa|stage|leg)\s*:\s*(\d+)\b/i)?.[1]);
    result.entries.push({
      ...stamp,
      station: namedStop(field(col.station)) || namedStop(field(col.boarding)),
      agency: field(col.agency),
      transaction: field(col.transaction) || undefined,
      stage: stage > 0 ? stage : undefined,
    });
  }
  if (!result.entries.length) {
    if (result.invalid)
      throw new Error('No hem pogut llegir les dates. Tria el fitxer original sense editar.');
    throw new Error(
      'No hi ha entrades vàlides. Tria “Validació d’entrada” en descarregar l’històric.'
    );
  }
  return result;
}

export async function parseExcelFile(file: File) {
  if (!/\.xlsx?$/i.test(file.name)) throw new Error('Tria un fitxer .xls o .xlsx.');
  if (file.size === 0) throw new Error('El fitxer és buit. Torna’l a descarregar.');
  if (file.size > MAX_FILE_BYTES)
    throw new Error(
      'El fitxer és massa gran. Descarrega l’històric en períodes més curts.'
    );
  return parseWorkbook(await file.arrayBuffer());
}
