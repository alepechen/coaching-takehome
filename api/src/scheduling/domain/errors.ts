import { DomainError } from '../../shared/domain-error';

export class InvalidBlock extends DomainError {
  readonly code = 'INVALID_BLOCK';
}

export class SlotInPast extends DomainError {
  readonly code = 'SLOT_IN_PAST';
}

export class AvailabilityOverlaps extends DomainError {
  readonly code = 'AVAILABILITY_OVERLAPS';
}

export class InvalidRange extends DomainError {
  readonly code = 'INVALID_RANGE';
}

export class NotFound extends DomainError {
  readonly code = 'NOT_FOUND';
}

export class BookingNotAllowed extends DomainError {
  readonly code = 'BOOKING_NOT_ALLOWED';
}

export class SlotAlreadyBooked extends DomainError {
  readonly code = 'SLOT_ALREADY_BOOKED';
}

export class BookingLimitReached extends DomainError {
  readonly code = 'BOOKING_LIMIT_REACHED';
}

export class SessionNotActive extends DomainError {
  readonly code = 'SESSION_NOT_ACTIVE';
}

export class CancellationTooLate extends DomainError {
  readonly code = 'CANCELLATION_TOO_LATE';
}

export class Busy extends DomainError {
  readonly code = 'BUSY';
}
