import { GENERIC_ERROR_MESSAGE } from '../../shared/http/api-error';
import { useStudents } from '../identity';
import { useEnrollments } from './hooks';
import { StudentRow } from './StudentRow';

export function EnrollmentAdminPage() {
  const students = useStudents();
  const enrollments = useEnrollments();

  function renderTable() {
    // Both lists are needed: without the enrollments, every student would look
    // "Not enrolled".
    if (!students.data || !enrollments.data) {
      return students.isError || enrollments.isError ? (
        <p role="alert">{GENERIC_ERROR_MESSAGE}</p>
      ) : (
        <p>Loading…</p>
      );
    }
    const byStudentId = new Map(
      enrollments.data.map((enrollment) => [enrollment.studentId, enrollment]),
    );

    return (
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Program</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {students.data.map((student) => (
              <StudentRow
                key={student.id}
                student={student}
                enrollment={byStudentId.get(student.id)}
              />
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <>
      <h1>Student enrollment</h1>
      {renderTable()}
    </>
  );
}
