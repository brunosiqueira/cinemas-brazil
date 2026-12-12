import { DatasetValidationError } from './validation-error';

export type CinemaStatus = 'ABERTO' | 'FECHADO' | 'FECHADO TEMPORARIAMENTE';

export interface AnnualStatusCounts {
  year: number;
  ABERTO: number;
  FECHADO: number;
  FECHADO_TEMPORARIAMENTE: number;
}

interface CinemaRecord {
  ANO: string;
  STATUS: CinemaStatus;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCinemaStatus(value: unknown): value is CinemaStatus {
  return value === 'ABERTO' || value === 'FECHADO' || value === 'FECHADO TEMPORARIAMENTE';
}

function parseRecord(value: unknown, index: number): CinemaRecord {
  if (!isObject(value)) {
    throw new DatasetValidationError('invalidRecord', index + 1);
  }

  const { ANO, STATUS } = value;
  if (typeof ANO !== 'string' || !/^\d{4}$/.test(ANO)) {
    throw new DatasetValidationError('invalidYear', index + 1);
  }
  if (!isCinemaStatus(STATUS)) {
    throw new DatasetValidationError('unknownStatus', index + 1);
  }

  return { ANO, STATUS };
}

export function aggregateAnnualStatuses(payload: unknown): AnnualStatusCounts[] {
  if (!isObject(payload) || !Array.isArray(payload.data)) {
    throw new DatasetValidationError('annualInvalidPayload');
  }

  const counts = new Map<number, AnnualStatusCounts>();

  payload.data.forEach((value, index) => {
    const record = parseRecord(value, index);
    const year = Number(record.ANO);
    const yearCounts = counts.get(year) ?? {
      year,
      ABERTO: 0,
      FECHADO: 0,
      FECHADO_TEMPORARIAMENTE: 0,
    };

    if (record.STATUS === 'FECHADO TEMPORARIAMENTE') {
      yearCounts.FECHADO_TEMPORARIAMENTE += 1;
    } else {
      yearCounts[record.STATUS] += 1;
    }

    counts.set(year, yearCounts);
  });

  return [...counts.values()].sort((a, b) => a.year - b.year);
}
