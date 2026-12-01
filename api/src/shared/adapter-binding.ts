import type { ModuleMetadata, Type } from '@nestjs/common';

/**
 * How a port gets its adapter: `useClass` to create it in the module, or
 * `useExisting` to use one that a module listed in `imports` exports.
 */
export type AdapterBinding<T> =
  { useClass: Type<T> } | { useExisting: Type<T> };

export type ModuleImports = NonNullable<ModuleMetadata['imports']>;
