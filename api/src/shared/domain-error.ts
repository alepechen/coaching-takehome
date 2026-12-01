import type { ErrorCode } from '@contracts';

/**
 * Base class for business errors. Each module defines its own subclasses in
 * `domain/errors.ts`; the exception filter turns the code into an HTTP status.
 */
export abstract class DomainError extends Error {
  abstract readonly code: ErrorCode;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}
