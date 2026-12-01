export interface StudentAccess {
  canBook(studentId: string): Promise<boolean>;
}

export const STUDENT_ACCESS = Symbol('STUDENT_ACCESS');
