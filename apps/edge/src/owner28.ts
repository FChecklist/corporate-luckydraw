// Project CORP_TAMBOLA (Lucky Draw) v1.7.11, 28 Dec 2026. Purpose: the release time of the 28 Dec rules, in one place.
// A game made before this instant keeps every rule it had; only games made from it on follow the new ones. No stored row is changed.
/** 28 Dec 2026 17:45 IST. */
export const OWNER28_FROM_MS = Date.UTC(2026, 11, 28, 12, 15);
/** Does this game follow the 28 Dec rules? The global flag is set only by the test preload (tests/runner-preload.ts) for tests written for older games; nothing a request or a setting can reach sets it. */
export const owner28On = (e: { created_ms?: number | null } | null | undefined): boolean =>
  (globalThis as { __OWNER28_OFF?: boolean }).__OWNER28_OFF !== true && Number(e?.created_ms) >= OWNER28_FROM_MS;
