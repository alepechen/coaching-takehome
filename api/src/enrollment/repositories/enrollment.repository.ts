import type { EnrollmentStatus } from '@contracts';
import { Injectable } from '@nestjs/common';
import { pgErrorCode } from '../../shared/pg-error';
import { PrismaService } from '../../shared/prisma.service';
import type { Enrollment } from '../domain/enrollment';
import { AlreadyEnrolled } from '../domain/errors';

const UNIQUE_VIOLATION = '23505';

const ENROLLMENT_FIELDS = {
  studentId: true,
  programName: true,
  status: true,
  updatedAt: true,
} as const;

@Injectable()
export class EnrollmentRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Inserts an ACTIVE enrollment. Throws `AlreadyEnrolled` if one exists. */
  async create(studentId: string, programName: string): Promise<Enrollment> {
    try {
      return await this.prisma.enrollment.create({
        data: { studentId, programName, status: 'ACTIVE' },
        select: ENROLLMENT_FIELDS,
      });
    } catch (error) {
      if (pgErrorCode(error) === UNIQUE_VIOLATION) {
        throw new AlreadyEnrolled('This student is already enrolled');
      }
      throw error;
    }
  }

  findByStudent(studentId: string): Promise<Enrollment | null> {
    return this.prisma.enrollment.findUnique({
      where: { studentId },
      select: ENROLLMENT_FIELDS,
    });
  }

  /**
   * Sets the status and returns the enrollment, or null if there is none. An
   * enrollment that already has this status is returned unchanged.
   */
  async setStatus(
    studentId: string,
    status: EnrollmentStatus,
  ): Promise<Enrollment | null> {
    await this.prisma.enrollment.updateMany({
      where: { studentId, status: { not: status } },
      data: { status },
    });
    return this.findByStudent(studentId);
  }

  /** Ordered by student id, for a stable list. */
  list(): Promise<Enrollment[]> {
    return this.prisma.enrollment.findMany({
      select: ENROLLMENT_FIELDS,
      orderBy: { studentId: 'asc' },
    });
  }
}
