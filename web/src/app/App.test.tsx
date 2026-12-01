import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { renderWithProviders } from '../../test/render';
import { App } from './App';

test('renders the app', () => {
  renderWithProviders(<App />);

  expect(
    screen.getByRole('heading', { name: 'Coaching session booking' }),
  ).toBeDefined();
});
