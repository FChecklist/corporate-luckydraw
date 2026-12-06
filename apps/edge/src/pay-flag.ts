// 1.6.3 (audit LD162-A-L1/L2): ONE reading of PAY_VIA_CONSOLE for every pay-mode check, so no route reads it its own way.
// "1" exactly means the console takes the payment. Unset or exactly "0" means it does not. Any other value ("true", "1 ", "yes")
// is a typing slip: it never counts as "1" for a go-live, and it never opens this game's own pay path either (fail closed).
// FALSIFIED BY: an own order or a pay-with-credit answered 200 while PAY_VIA_CONSOLE holds "1" or an odd value.

/** true only for the exact text "1" */
export const isOne = (v: unknown): boolean => v === "1";
/** this game's own pay paths (own checkout, game-held credit) stay open only when the flag is unset or exactly "0" */
export const ownPayClosed = (env: unknown): boolean => {
  const v = (env as { PAY_VIA_CONSOLE?: unknown } | null | undefined)?.PAY_VIA_CONSOLE;
  return v !== undefined && v !== null && v !== "" && v !== "0";
};
/** 1.6.5: console payment switched off = the flag is written and is not exactly "1" (the free-only setting is "0"). console-adapter.ts reads it here, not on its own. */
export const consolePayOff = (env: unknown): boolean => {
  const v = (env as { PAY_VIA_CONSOLE?: unknown } | null | undefined)?.PAY_VIA_CONSOLE;
  return v !== undefined && !isOne(v);
};
