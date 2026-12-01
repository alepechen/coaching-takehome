import { DomainError } from '../../shared/domain-error';

export class Unauthenticated extends DomainError {
  readonly code = 'UNAUTHENTICATED';
}
