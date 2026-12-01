import { useState } from 'react';
import type { SyntheticEvent } from 'react';
import { Navigate } from 'react-router';
import { loginErrorMessage } from './errors';
import { useCurrentUser, useLogin } from './hooks';

export function LoginPage() {
  const user = useCurrentUser();
  const login = useLogin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Also covers a successful sign-in: "/" picks the landing page for the role.
  if (user) return <Navigate to="/" replace />;

  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    login.mutate({ email, password });
  }

  return (
    <main className="login">
      <h1>Sign in</h1>
      <form onSubmit={handleSubmit}>
        <p>
          <label>
            Email{' '}
            <input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
        </p>
        <p>
          <label>
            Password{' '}
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
          </label>
        </p>
        <button type="submit" disabled={login.isPending}>
          Sign in
        </button>
      </form>
      {login.error && <p role="alert">{loginErrorMessage(login.error)}</p>}
    </main>
  );
}
