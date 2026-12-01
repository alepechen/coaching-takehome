export type ErrorCode =
  // 400
  | 'VALIDATION_FAILED'
  | 'INVALID_RANGE'
  // 401
  | 'UNAUTHENTICATED'
  // 403
  | 'FORBIDDEN'            // wrong role
  | 'BOOKING_NOT_ALLOWED'  // StudentAccess.canBook returned false
  // 404
  | 'NOT_FOUND'
  // 409
  | 'SLOT_ALREADY_BOOKED'
  | 'AVAILABILITY_OVERLAPS'
  | 'SESSION_NOT_ACTIVE'
  | 'ALREADY_ENROLLED'
  // 422
  | 'BOOKING_LIMIT_REACHED'
  | 'CANCELLATION_TOO_LATE'
  | 'INVALID_BLOCK'
  | 'SLOT_IN_PAST'
  // 503
  | 'BUSY'
  // 500
  | 'INTERNAL';

export type ApiErrorBody = {
  code: ErrorCode;
  message: string; // for VALIDATION_FAILED, the validation messages joined with '; '
};
