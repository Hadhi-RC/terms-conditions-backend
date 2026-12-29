import { createHash } from 'node:crypto';

/** Hashes a raw token using SHA-256 hex digest for safe database storage. */
export function hashToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}
