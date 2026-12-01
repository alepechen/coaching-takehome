import { Injectable } from '@nestjs/common';
import type { StudentAccess } from '../ports/student-access.port';

/** Stub until the enrollment module provides the real adapter. */
@Injectable()
export class AllStudentsActive implements StudentAccess {
  canBook(): Promise<boolean> {
    return Promise.resolve(true);
  }
}
