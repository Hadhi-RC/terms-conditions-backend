import { DURATION_MS_MULTIPLIERS } from './duration.constants.js';

/** Parses a compact duration string (e.g. `15m`, `30d`) into milliseconds. */
export function parseDurationMs(value: string, fallbackMs: number): number {
  const match = /^(\d+)([smhd])$/i.exec(value.trim());
  if (!match) return fallbackMs;
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  return amount * (DURATION_MS_MULTIPLIERS[unit] ?? fallbackMs);
}
