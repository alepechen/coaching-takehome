import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC = Symbol('IS_PUBLIC');

/** Skips authentication for a route. Every other route requires a token. */
export const Public = () => SetMetadata(IS_PUBLIC, true);
