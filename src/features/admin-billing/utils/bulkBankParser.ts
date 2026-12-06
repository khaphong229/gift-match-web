/**
 * Bộ phân tích cú pháp CSV / JSON cho chức năng Nhập hàng loạt ngân hàng hỗ trợ (`AdminBulkBanksModal`).
 * Hỗ trợ đầy đủ các trường như biểu mẫu thêm đơn lẻ:
 * `bankBin`, `bankCode`, `bankName`, `shortName`, `displayOrder`, `enabled`, `supportsWithdrawal`, `logoUrl`, `note`.
 */

import type { AdminBulkBankRowInput } from '@/features/admin-billing/types/adminM09.types';
import { trimToNull } from './adminFormParsers';

export type BulkBankDraftRow = AdminBulkBankRowInput & {
  rowId: string;
};

type BulkCsvFieldKey =
  | 'bankBin'
  | 'bankCode'
  | 'bankName'
  | 'shortName'
  | 'displayOrder'
  | 'enabled'
  | 'supportsWithdrawal'
  | 'logoUrl'
  | 'note';

const CSV_HEADER_ALIAS_MAP: Record<string, BulkCsvFieldKey> = {
  bankbin: 'bankBin',
  bank_bin: 'bankBin',
  bin: 'bankBin',
  bankcode: 'bankCode',
  bank_code: 'bankCode',
  code: 'bankCode',
  bankname: 'bankName',
  bank_name: 'bankName',
  name: 'bankName',
  shortname: 'shortName',
  short_name: 'shortName',
  displayorder: 'displayOrder',
  display_order: 'displayOrder',
  order: 'displayOrder',
  enabled: 'enabled',
  active: 'enabled',
  supportswithdrawal: 'supportsWithdrawal',
  supports_withdrawal: 'supportsWithdrawal',
  withdrawal: 'supportsWithdrawal',
  logourl: 'logoUrl',
  logo_url: 'logoUrl',
  logo: 'logoUrl',
  note: 'note',
};

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const pickStringField = (rec: Record<string, unknown>, keys: readonly string[]): string => {
  for (const key of keys) {
    const val = rec[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return '';
};

const pickBooleanField = (
  rec: Record<string, unknown>,
  keys: readonly string[],
  fallback: boolean,
): boolean => {
  for (const key of keys) {
    const val = rec[key];
    if (typeof val === 'boolean') {
      return val;
    }
    if (typeof val === 'string') {
      const lower = val.trim().toLowerCase();
      if (lower === 'true' || lower === '1') {
        return true;
      }
      if (lower === 'false' || lower === '0') {
        return false;
      }
    }
  }
  return fallback;
};

const pickNonNegativeIntField = (
  rec: Record<string, unknown>,
  keys: readonly string[],
  fallback: number,
): number => {
  for (const key of keys) {
    const val = rec[key];
    if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
      return Math.min(10_000, Math.trunc(val));
    }
    if (typeof val === 'string' && /^\d+$/u.test(val.trim())) {
      return Math.min(10_000, Math.trunc(Number(val.trim())));
    }
  }
  return fallback;
};

const parseCsvBooleanCell = (raw: string | undefined, fallback: boolean): boolean => {
  const normalized = (raw ?? '').trim().toLowerCase();
  if (normalized === 'true' || normalized === '1') {
    return true;
  }
  if (normalized === 'false' || normalized === '0') {
    return false;
  }
  return fallback;
};

const parseCsvOrderCell = (raw: string | undefined, fallback: number): number => {
  const trimmed = (raw ?? '').trim();
  if (/^\d+$/u.test(trimmed)) {
    return Math.min(10_000, Math.trunc(Number(trimmed)));
  }
  return fallback;
};

const isProbableLogoUrlCell = (raw: string | undefined): boolean => {
  const trimmed = (raw ?? '').trim().toLowerCase();
  return trimmed.startsWith('https://') || trimmed.startsWith('/api/v1/videos/media/');
};

/**
 * Splits a single CSV line respecting RFC-4180 double-quoted fields containing commas.
 *
 * @param line - Raw single line of CSV text.
 * @returns Array of trimmed cell values.
 */
const splitCsvLine = (line: string): string[] => {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let idx = 0; idx < line.length; idx += 1) {
    const ch = line[idx];
    if (ch === '"') {
      if (inQuotes && line[idx + 1] === '"') {
        current += '"';
        idx += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  cells.push(current.trim());
  return cells;
};

/**
 * Detects whether a parsed CSV row is a header row and maps each column index to its field key.
 *
 * @param cols - First non-empty CSV line split into cells.
 * @returns Column index map when recognized as a header row, otherwise `null`.
 */
const detectCsvHeaderMap = (cols: readonly string[]): Map<BulkCsvFieldKey, number> | null => {
  const map = new Map<BulkCsvFieldKey, number>();
  for (let idx = 0; idx < cols.length; idx += 1) {
    const normalizedKey = (cols[idx] ?? '')
      .trim()
      .toLowerCase()
      .replaceAll(/[\s-]+/gu, '_');
    const mapped = CSV_HEADER_ALIAS_MAP[normalizedKey];
    if (mapped && !map.has(mapped)) {
      map.set(mapped, idx);
    }
  }
  if (map.has('bankBin') && (map.has('bankCode') || map.has('bankName'))) {
    return map;
  }
  return null;
};

/**
 * Converts a single JSON object item into a `BulkBankDraftRow` preserving all admin bank fields.
 *
 * @param item - Raw JSON array element.
 * @param index - 1-based row index.
 * @returns Draft row or `null`.
 */
const parseBulkBankJsonRow = (item: unknown, index: number): BulkBankDraftRow | null => {
  if (!isPlainObject(item)) {
    return null;
  }
  const bankBin = pickStringField(item, ['bankBin', 'bank_bin', 'bin']);
  const bankCode = pickStringField(item, ['bankCode', 'bank_code', 'code']).toUpperCase();
  const bankName = pickStringField(item, ['bankName', 'bank_name', 'name']);
  if (bankBin.length === 0 && bankCode.length === 0) {
    return null;
  }
  const shortName = trimToNull(pickStringField(item, ['shortName', 'short_name']));
  const logoUrl = trimToNull(pickStringField(item, ['logoUrl', 'logo_url', 'logo']));
  const note = trimToNull(pickStringField(item, ['note']));
  const enabled = pickBooleanField(item, ['enabled'], true);
  const supportsWithdrawal = pickBooleanField(
    item,
    ['supportsWithdrawal', 'supports_withdrawal'],
    true,
  );
  const displayOrder = pickNonNegativeIntField(item, ['displayOrder', 'display_order'], index);

  return {
    rowId: `json-${index}-${bankBin}`,
    bankBin,
    bankCode,
    bankName: bankName.length > 0 ? bankName : bankCode,
    shortName: shortName ?? (bankCode.length > 0 ? bankCode : null),
    logoUrl,
    enabled,
    supportsWithdrawal,
    source: 'MANUAL_ADMIN_ENTRY',
    displayOrder,
    note,
  };
};

/**
 * Extracts a JSON array of bank records from either a top-level array or wrapper object (`banks`/`data`/`items`).
 *
 * @param trimmed - Trimmed JSON text.
 * @returns Parsed draft rows or empty array on invalid JSON.
 */
const parseBulkBankJsonText = (trimmed: string): BulkBankDraftRow[] => {
  try {
    const parsed: unknown = JSON.parse(trimmed);
    let rawItems: unknown[] = [];
    if (Array.isArray(parsed)) {
      rawItems = parsed;
    } else if (isPlainObject(parsed)) {
      const candidate = parsed.banks ?? parsed.data ?? parsed.items;
      if (Array.isArray(candidate)) {
        rawItems = candidate;
      }
    }

    const rows: BulkBankDraftRow[] = [];
    let index = 0;
    for (const item of rawItems) {
      index += 1;
      const row = parseBulkBankJsonRow(item, index);
      if (row) {
        rows.push(row);
      }
    }
    return rows;
  } catch {
    return [];
  }
};

/**
 * Maps a single CSV row using an explicit detected header column map.
 *
 * @param cols - Split CSV cells.
 * @param headerMap - Detected header-to-column-index map.
 * @param lineIndex - 1-based data row index.
 * @returns Normalized `BulkBankDraftRow` or `null` when empty.
 */
const buildCsvRowFromHeaderMap = (
  cols: readonly string[],
  headerMap: Map<BulkCsvFieldKey, number>,
  lineIndex: number,
): BulkBankDraftRow | null => {
  const cell = (field: BulkCsvFieldKey): string | undefined => {
    const colIdx = headerMap.get(field);
    return colIdx === undefined ? undefined : cols[colIdx];
  };

  const bankBin = (cell('bankBin') ?? '').trim();
  const bankCode = (cell('bankCode') ?? '').trim().toUpperCase();
  if (bankBin.length === 0 && bankCode.length === 0) {
    return null;
  }
  const bankName = (cell('bankName') ?? '').trim() || bankCode;
  const shortName = trimToNull(cell('shortName')) ?? (bankCode.length > 0 ? bankCode : null);

  return {
    rowId: `csv-${lineIndex}-${bankBin}`,
    bankBin,
    bankCode,
    bankName,
    shortName,
    displayOrder: parseCsvOrderCell(cell('displayOrder'), lineIndex),
    enabled: parseCsvBooleanCell(cell('enabled'), true),
    supportsWithdrawal: parseCsvBooleanCell(cell('supportsWithdrawal'), true),
    logoUrl: trimToNull(cell('logoUrl')),
    note: trimToNull(cell('note')),
    source: 'MANUAL_ADMIN_ENTRY',
  };
};

/**
 * Maps a headerless CSV row supporting both the full 9-column schema
 * (`bankBin,bankCode,bankName,shortName,displayOrder,enabled,supportsWithdrawal,logoUrl,note`)
 * and legacy 4/5-column format (`bankBin,bankCode,bankName,supportsWithdrawal[,logoUrl]`).
 *
 * @param cols - Split CSV cells.
 * @param lineIndex - 1-based data row index.
 * @returns Normalized `BulkBankDraftRow` or `null` when empty.
 */
const buildPositionalCsvRow = (
  cols: readonly string[],
  lineIndex: number,
): BulkBankDraftRow | null => {
  const bankBin = (cols[0] ?? '').trim();
  const bankCode = (cols[1] ?? '').trim().toUpperCase();
  if (bankBin.length === 0 && bankCode.length === 0) {
    return null;
  }
  const bankName = (cols[2] ?? '').trim() || bankCode;
  const col3Lower = (cols[3] ?? '').trim().toLowerCase();
  const isLegacyShortCsv = cols.length <= 5 && (col3Lower === 'true' || col3Lower === 'false');

  if (isLegacyShortCsv) {
    return {
      rowId: `csv-${lineIndex}-${bankBin}`,
      bankBin,
      bankCode,
      bankName,
      shortName: bankCode.length > 0 ? bankCode : null,
      displayOrder: lineIndex,
      enabled: true,
      supportsWithdrawal: col3Lower !== 'false',
      logoUrl: trimToNull(cols[4]),
      note: null,
      source: 'MANUAL_ADMIN_ENTRY',
    };
  }

  const shortName = trimToNull(cols[3]) ?? (bankCode.length > 0 ? bankCode : null);
  const displayOrder = parseCsvOrderCell(cols[4], lineIndex);

  if (isProbableLogoUrlCell(cols[5])) {
    return {
      rowId: `csv-${lineIndex}-${bankBin}`,
      bankBin,
      bankCode,
      bankName,
      shortName,
      displayOrder,
      enabled: true,
      supportsWithdrawal: true,
      logoUrl: trimToNull(cols[5]),
      note: trimToNull(cols[6]),
      source: 'MANUAL_ADMIN_ENTRY',
    };
  }

  return {
    rowId: `csv-${lineIndex}-${bankBin}`,
    bankBin,
    bankCode,
    bankName,
    shortName,
    displayOrder,
    enabled: parseCsvBooleanCell(cols[5], true),
    supportsWithdrawal: parseCsvBooleanCell(cols[6], true),
    logoUrl: trimToNull(cols[7]),
    note: trimToNull(cols[8]),
    source: 'MANUAL_ADMIN_ENTRY',
  };
};

/**
 * Parses CSV lines (with optional header row) into `BulkBankDraftRow` items.
 *
 * @param trimmed - Trimmed CSV text.
 * @returns Parsed draft rows.
 */
const parseBulkBankCsvText = (trimmed: string): BulkBankDraftRow[] => {
  const nonEmptyLines = trimmed
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  if (nonEmptyLines.length === 0) {
    return [];
  }

  const firstCols = splitCsvLine(nonEmptyLines[0] ?? '');
  const headerMap = detectCsvHeaderMap(firstCols);
  const dataLines = headerMap ? nonEmptyLines.slice(1) : nonEmptyLines;

  const rows: BulkBankDraftRow[] = [];
  let lineIndex = 0;
  for (const line of dataLines) {
    const cols = splitCsvLine(line);
    lineIndex += 1;
    const row = headerMap
      ? buildCsvRowFromHeaderMap(cols, headerMap, lineIndex)
      : buildPositionalCsvRow(cols, lineIndex);
    if (row) {
      rows.push(row);
    }
  }
  return rows;
};

/**
 * Parses pasted CSV lines or JSON text into bulk bank draft rows containing all admin bank fields.
 *
 * @param rawText - Pasted CSV or JSON text.
 * @returns Array of `BulkBankDraftRow`.
 */
export const parseBulkBankPasteText = (rawText: string): BulkBankDraftRow[] => {
  const trimmed = rawText.trim();
  if (trimmed.length === 0) {
    return [];
  }
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    return parseBulkBankJsonText(trimmed);
  }
  return parseBulkBankCsvText(trimmed);
};
