import { DynamicModule, Module } from '@nestjs/common';
import type { AdapterBinding, ModuleImports } from '../shared/adapter-binding';
import { EnrollmentStudentAccess } from './adapters/enrollment-student-access';
import { EnrollmentController } from './http/enrollment.controller';
import { STUDENT_DIRECTORY } from './ports/student-directory.port';
import type { StudentDirectory } from './ports/student-directory.port';
import { EnrollmentRepository } from './repositories/enrollment.repository';
import { EnrollmentService } from './services/enrollment.service';

export type EnrollmentPorts = {
  imports: ModuleImports;
  studentDirectory: AdapterBinding<StudentDirectory>;
};

@Module({})
export class EnrollmentModule {
  static register(ports: EnrollmentPorts): DynamicModule {
    return {
      module: EnrollmentModule,
      imports: ports.imports,
      controllers: [EnrollmentController],
      providers: [
        EnrollmentService,
        EnrollmentRepository,
        EnrollmentStudentAccess,
        { provide: STUDENT_DIRECTORY, ...ports.studentDirectory },
      ],
      exports: [EnrollmentStudentAccess],
    };
  }
}
