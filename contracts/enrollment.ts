export type EnrollmentStatus = 'ACTIVE' | 'SUSPENDED';

export type RegisterStudentRequest = {
  studentId: string; // an existing STUDENT account
  programName: string;
};

export type EnrollmentView = {
  studentId: string;
  programName: string;
  status: EnrollmentStatus;
  updatedAt: string;
};
