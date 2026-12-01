/** Whether a student account exists. Identity answers it; enrollment owns it. */
export interface StudentDirectory {
  isStudent(userId: string): Promise<boolean>;
}

export const STUDENT_DIRECTORY = Symbol('STUDENT_DIRECTORY');
