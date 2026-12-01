import type { EnrollmentView } from '@contracts';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { Roles } from '../../identity';
import { EnrollmentService } from '../services/enrollment.service';
import { RegisterStudentDto } from './dto/register-student.dto';
import { toEnrollmentView } from './enrollment.mapper';

@Roles(['ENROLLMENT_ADMIN'])
@Controller('enrollment/students')
export class EnrollmentController {
  constructor(private readonly enrollments: EnrollmentService) {}

  @Post()
  async register(
    @Body() { studentId, programName }: RegisterStudentDto,
  ): Promise<EnrollmentView> {
    return toEnrollmentView(
      await this.enrollments.register(studentId, programName),
    );
  }

  @Get()
  async list(): Promise<EnrollmentView[]> {
    return (await this.enrollments.list()).map(toEnrollmentView);
  }

  @Post(':id/suspend')
  @HttpCode(200)
  async suspend(
    @Param('id', ParseUUIDPipe) studentId: string,
  ): Promise<EnrollmentView> {
    return toEnrollmentView(await this.enrollments.suspend(studentId));
  }

  @Post(':id/reactivate')
  @HttpCode(200)
  async reactivate(
    @Param('id', ParseUUIDPipe) studentId: string,
  ): Promise<EnrollmentView> {
    return toEnrollmentView(await this.enrollments.reactivate(studentId));
  }
}
