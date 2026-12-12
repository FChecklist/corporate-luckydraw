# Known issues (Corporate Lucky Draw)

## Wording drift: vendored documents.ts (found 12 Dec 2026, release 1.6.8)
- `vendor/game-core/packages/wording/src/documents.ts` (payment section, sub "credit") holds an older text for clause 2.3. In 1.6.8 its stopped-game sentence was made the same as the live Terms page. Its other sentences (for example "as credit for 365 days" and "Unused credit lapses") still differ from the live Terms page.
- The live Terms page is `apps/web/public/terms.html`. It is kept by hand: `tools/make-legal-pages.mjs` refuses to run (disabled in Bingo 1.4.0), and `tools/legal/terms.frag.html` does not carry clause 2.3.
- Nothing on the live pages is generated from `documents.ts`, so this does not change what customers see. Fix or remove it in a later release, with its own tests.
