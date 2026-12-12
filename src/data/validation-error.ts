export type DatasetValidationCode =
  | 'annualInvalidPayload'
  | 'revenueInvalidPayload'
  | 'invalidRecord'
  | 'invalidYear'
  | 'unknownStatus'
  | 'invalidDistributor'
  | 'invalidRevenue';

export class DatasetValidationError extends Error {
  constructor(
    readonly code: DatasetValidationCode,
    readonly row?: number,
  ) {
    super(code);
    this.name = 'DatasetValidationError';
  }
}
