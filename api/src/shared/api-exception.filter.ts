import type { ApiErrorBody, ErrorCode } from '@contracts';
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { DomainError } from './domain-error';

const STATUS_BY_CODE: Record<ErrorCode, number> = {
  VALIDATION_FAILED: 400,
  INVALID_RANGE: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  BOOKING_NOT_ALLOWED: 403,
  NOT_FOUND: 404,
  SLOT_ALREADY_BOOKED: 409,
  AVAILABILITY_OVERLAPS: 409,
  SESSION_NOT_ACTIVE: 409,
  ALREADY_ENROLLED: 409,
  BOOKING_LIMIT_REACHED: 422,
  CANCELLATION_TOO_LATE: 422,
  INVALID_BLOCK: 422,
  SLOT_IN_PAST: 422,
  BUSY: 503,
  INTERNAL: 500,
};

/** Gives every error response the same `{ code, message }` body. */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const body = this.toBody(exception);
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(STATUS_BY_CODE[body.code])
      .json(body);
  }

  private toBody(exception: unknown): ApiErrorBody {
    if (exception instanceof DomainError) {
      return { code: exception.code, message: exception.message };
    }
    if (exception instanceof HttpException) {
      const code = codeForHttpStatus(exception.getStatus());
      if (code) {
        return { code, message: httpMessage(exception) };
      }
    }
    this.logger.error(
      exception instanceof Error ? exception.stack : String(exception),
    );
    // Never leak details of an unexpected failure.
    return { code: 'INTERNAL', message: 'Internal server error' };
  }
}

/** Maps the exceptions Nest throws itself (pipes, guards, unknown routes). */
function codeForHttpStatus(status: number): ErrorCode | undefined {
  switch (status) {
    case 400:
      return 'VALIDATION_FAILED';
    case 401:
      return 'UNAUTHENTICATED';
    case 403:
      return 'FORBIDDEN';
    case 404:
      return 'NOT_FOUND';
    default:
      // The contract has no code for e.g. 413 (body too large), but any other
      // client error is still a bad request, not a server failure.
      return status >= 400 && status < 500 ? 'VALIDATION_FAILED' : undefined;
  }
}

/** ValidationPipe reports a list of messages; the contract wants one string. */
function httpMessage(exception: HttpException): string {
  const response = exception.getResponse();
  if (typeof response === 'object' && 'message' in response) {
    const { message } = response;
    // Two decorators with the same message would otherwise repeat it.
    if (Array.isArray(message)) return [...new Set(message)].join('; ');
  }
  return exception.message;
}
