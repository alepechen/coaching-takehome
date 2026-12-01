import { AppRoutes } from './router';

/** The router and providers wrap this from outside, so tests can swap them. */
export function App() {
  return <AppRoutes />;
}
