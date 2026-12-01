import { DomainError } from '../../shared/domain-error';

export class NotFound extends DomainError {
  readonly code = 'NOT_FOUND';
}

export class AlreadyEnrolled extends DomainError {
  readonly code = 'ALREADY_ENROLLED';
}
