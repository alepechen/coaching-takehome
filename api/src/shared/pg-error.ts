/**
 * Extracts the Postgres SQLSTATE (e.g. `23P01`) from a Prisma error.
 *
 * With the `pg` driver adapter, Prisma 7 keeps it at
 * `meta.driverAdapterError.cause.originalCode`. Prisma's own `code` differs
 * between model queries and raw queries, so it is not used.
 */
export function pgErrorCode(error: unknown): string | undefined {
  const code = prop(
    prop(prop(prop(error, 'meta'), 'driverAdapterError'), 'cause'),
    'originalCode',
  );
  return typeof code === 'string' ? code : undefined;
}

function prop(value: unknown, key: string): unknown {
  if (typeof value !== 'object' || value === null) return undefined;
  return (value as Record<string, unknown>)[key];
}
