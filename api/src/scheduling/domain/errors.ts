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
