import type { RegisterStudentRequest } from '@contracts';
import { IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';

export class RegisterStudentDto implements RegisterStudentRequest {
  @IsUUID()
  studentId: string = '';

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  programName: string = '';
}
