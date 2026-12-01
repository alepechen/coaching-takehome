import { Injectable } from '@nestjs/common';
import { EnrollmentService } from '../services/enrollment.service';

/**
 * Scheduling's `StudentAccess` port. Like the notifications adapter, it
 * doesn't import the port: `AppModule` binds it, and TypeScript checks the
 * shape there.
 */
@Injectable()
export class EnrollmentStudentAccess {
  constructor(private readonly enrollments: EnrollmentService) {}

  canBook(studentId: string): Promise<boolean> {
    return this.enrollments.canBook(studentId);
  }
}
