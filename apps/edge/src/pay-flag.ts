// 1.6.3 (audit LD162-A-L1/L2): ONE reading of PAY_VIA_CONSOLE for every pay-mode check, so no route reads it its own way.
// "1" exactly means the console takes the payment. Any other value never counts as "1" for a go-live. This game has no pay path of its own to switch back to (WO-26).

/** true only for the exact text "1" */
export const isOne = (v: unknown): boolean => v === "1";
/** 1.6.5: console payment switched off = the flag is written and is not exactly "1" (the free-only setting is "0"). console-adapter.ts reads it here, not on its own. */
export const consolePayOff = (env: unknown): boolean => {
  const v = (env as { PAY_VIA_CONSOLE?: unknown } | null | undefined)?.PAY_VIA_CONSOLE;
  return v !== undefined && !isOne(v);
};
