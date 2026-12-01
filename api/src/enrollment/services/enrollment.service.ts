import type { EnrollmentStatus } from '@contracts';
import { Inject, Injectable } from '@nestjs/common';
import type { Enrollment } from '../domain/enrollment';
import { canBook } from '../domain/enrollment.rules';
import { NotFound } from '../domain/errors';
import { STUDENT_DIRECTORY } from '../ports/student-directory.port';
import type { StudentDirectory } from '../ports/student-directory.port';
import { EnrollmentRepository } from '../repositories/enrollment.repository';

@Injectable()
export class EnrollmentService {
  constructor(
    private readonly enrollments: EnrollmentRepository,
    @Inject(STUDENT_DIRECTORY) private readonly students: StudentDirectory,
  ) {}

  /** Enrolls an existing student account; it never creates one. */
  async register(studentId: string, programName: string): Promise<Enrollment> {
    if (!(await this.students.isStudent(studentId))) {
      throw new NotFound('No student account with this id');
    }
    return this.enrollments.create(studentId, programName);
  }

  /** Keeps the student's existing sessions. */
  suspend(studentId: string): Promise<Enrollment> {
    return this.setStatus(studentId, 'SUSPENDED');
  }

  reactivate(studentId: string): Promise<Enrollment> {
    return this.setStatus(studentId, 'ACTIVE');
  }

  list(): Promise<Enrollment[]> {
    return this.enrollments.list();
  }

  async canBook(studentId: string): Promise<boolean> {
    return canBook(await this.enrollments.findByStudent(studentId));
  }

  private async setStatus(
    studentId: string,
    status: EnrollmentStatus,
  ): Promise<Enrollment> {
    const enrollment = await this.enrollments.setStatus(studentId, status);
    if (!enrollment) throw new NotFound('This student is not enrolled');
    return enrollment;
  }
}
