import { Navigate, Route, Routes } from 'react-router';
import { LoginPage, RequireRole } from '../features/identity';
import { InboxPage } from '../features/notifications';
import {
  BookPage,
  CoachAvailabilityPage,
  MySessionsPage,
} from '../features/scheduling';
import { Landing } from './landing';
import { Layout } from './Layout';
import { PagePlaceholder } from './PagePlaceholder';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<Landing />} />

      <Route
        path="/student"
        element={
          <RequireRole role="STUDENT">
            <Layout />
          </RequireRole>
        }
      >
        <Route path="book" element={<BookPage />} />
        <Route path="sessions" element={<MySessionsPage />} />
        <Route path="inbox" element={<InboxPage />} />
      </Route>

      <Route
        path="/coach"
        element={
          <RequireRole role="COACH">
            <Layout />
          </RequireRole>
        }
      >
        <Route path="availability" element={<CoachAvailabilityPage />} />
      </Route>

      <Route
        path="/admin"
        element={
          <RequireRole role="ENROLLMENT_ADMIN">
            <Layout />
          </RequireRole>
        }
      >
        <Route
          path="students"
          element={<PagePlaceholder title="Student enrollment" />}
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
