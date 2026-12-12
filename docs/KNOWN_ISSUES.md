# Known issues (Corporate Lucky Draw)

## Wording drift: vendored documents.ts (found 12 Dec 2026, release 1.6.8)
- `vendor/game-core/packages/wording/src/documents.ts` (payment section, sub "credit") holds an older text for clause 2.3. In 1.6.8 its stopped-game sentence was made the same as the live Terms page. Its other sentences (for example "as credit for 365 days" and "Unused credit lapses") still differ from the live Terms page.
- The live Terms page is `apps/web/public/terms.html`. It is kept by hand: `tools/make-legal-pages.mjs` refuses to run (disabled in Bingo 1.4.0), and `tools/legal/terms.frag.html` does not carry clause 2.3.
- Nothing on the live pages is generated from `documents.ts`, so this does not change what customers see. Fix or remove it in a later release, with its own tests.

## Two cancel promises on one site (owner item, found 12 Dec 2026, release 1.6.8)
- The Terms page (clause 2.3) now says: "A paid game can be cancelled until its start time. It then stays with the Organizer as Moneypenny Credits for a new game of the same kind, in the same currency, within the same 365 days from the date of payment. Unused Moneypenny Credits lapse at the end of day 365, and an e-mail is sent before it lapses." (Housie wording, DEC-P05-010)
- Twelve other Lucky Draw pages still say: "If you cancel a paid game before it starts, your payment comes back as Moneypenny Credits, valid for 365 days. Unused credits end at the end of the 365th day." (owner sentence, unchanged in 1.6.8)
- These are two different promises on one site. Owner options: align all pages to Housie 2.3 in 1.6.9, or keep the owner sentence and revert the Terms page.
