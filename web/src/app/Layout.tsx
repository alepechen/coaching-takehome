import { Link, Outlet } from 'react-router';
import { useCurrentUser, useLogout } from '../features/identity';

export function Layout() {
  const user = useCurrentUser();
  const logout = useLogout();

  return (
    <>
      <header>
        <span>{user?.displayName}</span>{' '}
        {user?.role === 'STUDENT' && <Link to="/student/inbox">Inbox</Link>}{' '}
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
