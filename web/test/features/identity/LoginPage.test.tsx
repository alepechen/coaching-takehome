import type { ApiErrorBody } from '@contracts';
import { fireEvent, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { renderWithProviders } from '../../helpers/render';
import { LoginPage } from '../../../src/features/identity/LoginPage';

test('a wrong password shows an error message', async () => {
  const body: ApiErrorBody = {
    code: 'UNAUTHENTICATED',
    message: 'Invalid email or password',
  };
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(Response.json(body, { status: 401 }))),
  );
  renderWithProviders(<LoginPage />, { route: '/login' });

  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'noah@example.com' },
  });
  fireEvent.change(screen.getByLabelText('Password'), {
    target: { value: 'wrong' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

  const alert = await screen.findByRole('alert');
  expect(alert.textContent).toBe('Wrong email or password.');
});
