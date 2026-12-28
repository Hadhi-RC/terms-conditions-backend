export const EnvErrorNames = ['VALIDATION_FAILED'] as const;
export type EnvErrorType = (typeof EnvErrorNames)[number];

export const EnvErrorMessages: Record<EnvErrorType, string> = {
  VALIDATION_FAILED: 'Environment variable validation failed',
};

export class EnvError extends Error {
  readonly domain = 'ENV' as const;
  readonly errorName: EnvErrorType;
  override readonly cause?: unknown;

  constructor(
    name: EnvErrorType,
    details?: { message?: string; cause?: unknown },
  ) {
    super(details?.message || EnvErrorMessages[name], { cause: details?.cause });
    this.name = 'EnvError';
    this.errorName = name;
    this.cause = details?.cause;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
