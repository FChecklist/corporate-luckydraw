// Old pay links (removed with the own checkout, WO-26: nobody can make, open or pay one). The table stays because live databases hold rows and account closing deletes them.
// packFor is the one rule for the smallest pack that holds a game.
import { PACKS } from "../../../packages/shared/src/pricing";

export const PAYLINK_SCHEMA: string[] = [
  `CREATE TABLE IF NOT EXISTS paylink (hash TEXT PRIMARY KEY, eid TEXT NOT NULL, org TEXT NOT NULL, created_ms INTEGER NOT NULL, exp_ms INTEGER NOT NULL, revoked INTEGER NOT NULL DEFAULT 0, created_by TEXT)`,
  `CREATE INDEX IF NOT EXISTS paylink_eid ON paylink (eid)`,
];

/** The smallest pack that holds the game's limit, or null when the game needs a custom arrangement. */
export const packFor = (cap: number): number | null => PACKS.find((x) => x[0] >= cap)?.[0] ?? null;
