import { Link, Outlet } from 'react-router';
import { useCurrentUser, useLogout } from '../features/identity';

export function Layout() {
  const user = useCurrentUser();
  const logout = useLogout();

  return (
    <>
      <header>
        <span>{user?.displayName}</span>{' '}
        {user?.role === 'STUDENT' && (
          <nav>
            <Link to="/student/book">Book</Link>{' '}
            <Link to="/student/sessions">My sessions</Link>{' '}
            <Link to="/student/inbox">Inbox</Link>
          </nav>
        )}{' '}
        <button type="button" onClick={logout}>
          Sign out
        </button>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}
