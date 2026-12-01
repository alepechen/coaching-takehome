import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { renderWithProviders } from '../helpers/render';
import { App } from '../../src/app/App';

test('renders the app', () => {
  renderWithProviders(<App />);

  expect(screen.getByRole('heading', { name: 'Sign in' })).toBeDefined();
});
