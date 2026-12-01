import { NavLink, Outlet } from 'react-router';
import { useCurrentUser, useLogout } from '../features/identity';

export function Layout() {
  const user = useCurrentUser();
  const logout = useLogout();

  return (
    <>
      <header className="app-header">
        <span className="user">{user?.displayName}</span>
        {user?.role === 'STUDENT' && (
          <nav>
            <NavLink to="/student/book">Book</NavLink>
            <NavLink to="/student/sessions">My sessions</NavLink>
            <NavLink to="/student/inbox">Inbox</NavLink>
          </nav>
        )}
        <button type="button" className="sign-out" onClick={logout}>
          Sign out
        </button>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}
