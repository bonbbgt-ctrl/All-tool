/**
 * Typed application error classes and safe PostgreSQL error mapping.
 * Internal database details (SQL, table names, hostnames, credentials) are never returned to clients.
 */

export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: Record<string, string[] | string>;

  constructor(
    status: number,
    code: string,
    message: string,
    options?: {
      details?: Record<string, string[] | string>;
      cause?: unknown;
    },
  ) {
    super(message, options?.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = options?.details;
  }
}

export class DatabaseNotConfiguredError extends AppError {
  constructor() {
    super(
      503,
      'DATABASE_NOT_CONFIGURED',
      'Database service is not configured yet. Please set DATABASE_URL on the server.',
    );
    this.name = 'DatabaseNotConfiguredError';
  }
}

export class DatabaseUnavailableError extends AppError {
  constructor(cause?: unknown) {
    super(
      503,
      'DATABASE_UNAVAILABLE',
      'Database service is temporarily unavailable. Please try again shortly.',
      { cause },
    );
    this.name = 'DatabaseUnavailableError';
  }
}

export class NotFoundError extends AppError {
  constructor(code: string, message: string) {
    super(404, code, message);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends AppError {
  constructor(code: string, message: string, cause?: unknown) {
    super(409, code, message, { cause });
    this.name = 'ConflictError';
  }
}

export class BadRequestError extends AppError {
  constructor(code: string, message: string, cause?: unknown) {
    super(400, code, message, { cause });
    this.name = 'BadRequestError';
  }
}

interface PgErrorLike {
  code?: string;
  message?: string;
}

/**
 * Converts low-level PostgreSQL / network errors into sanitized AppError instances.
 */
export function mapDatabaseError(error: unknown, fallbackMessage = 'Database operation failed.'): AppError {
  if (error instanceof AppError) {
    return error;
  }

  const err = error as PgErrorLike | null;
  const code = typeof err?.code === 'string' ? err.code : '';
  const message = typeof err?.message === 'string' ? err.message : '';

  if (message === 'DATABASE_NOT_CONFIGURED') {
    return new DatabaseNotConfiguredError();
  }

  switch (code) {
    case '23505':
      return new ConflictError('DUPLICATE_RECORD', 'A record with the same unique value already exists.', error);
    case '23503':
      return new BadRequestError('INVALID_REFERENCE', 'Referenced resource does not exist.', error);
    case '23514':
      return new BadRequestError('CONSTRAINT_VIOLATION', 'One or more field values failed validation.', error);
    case '22P02':
      return new BadRequestError('INVALID_INPUT_FORMAT', 'Invalid identifier or input format.', error);
    case '57014':
      return new AppError(504, 'DATABASE_TIMEOUT', 'Database query timed out.', { cause: error });
    case 'ECONNREFUSED':
    case 'ETIMEDOUT':
    case 'ENOTFOUND':
    case 'ECONNRESET':
    case '08000':
    case '08001':
    case '08003':
    case '08006':
    case '53300':
    case '57P01':
      return new DatabaseUnavailableError(error);
    default:
      return new AppError(500, 'DATABASE_ERROR', fallbackMessage, { cause: error });
  }
}
