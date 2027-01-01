# Policies and footer

Code: `src/features/policies`, `src/app/layout/Footer.tsx`. Pages: `/policies/terms`, `disclaimer`, `privacy`,
`cookies`, `copyright`. Open to everyone.

- The texts are data in `policies.ts`. Change `POLICIES_DATE` whenever a text changes.
- The operator's name and contact email are in `src/shared/config/site.ts`.
- Registering needs a tick in an empty "I agree to the Terms of use" box. The privacy policy is only linked there,
  because agreeing to data use must not be a condition of the contract.

## Before going public

These texts were not written by a lawyer. Have one check them.

- [ ] Fill in `site.ts`.
- [ ] Publish a Vietnamese version. The law requires one for consumer terms.
- [ ] Have the backend store who agreed, when, and to which version. The operator must prove consent.
- [ ] Have a way to delete an account. The backend has no endpoint for it.
- [ ] Check that the privacy policy matches the real hosting, logs and countries used.
- [ ] Ask about the name "Shark IELTS". The IELTS owners do not allow use of their trade mark without permission.

## Why the wording is careful

| Rule | Effect on the text |
|---|---|
| Consumer Protection Law 19/2023/QH15, art. 25 | A clause that removes liability set by law, blocks lawsuits, changes agreed terms alone, or ties the contract to data consent is not allowed. So limits say "as far as the law allows" |
| Same law, art. 23, 24, 27 | Terms must be in Vietnamese and published before they apply. Unclear terms are read in the consumer's favour |
| Personal Data Protection Law 91/2025/QH15, art. 4, 9, 14, 23, 24 | Data rights, clear consent, deletion, 72-hour breach notice, and parents acting for children |
| Decree 356/2025/ND-CP, art. 5, 6 | Requests: reply in 2 working days, then 10 days to correct or provide, 15 to stop, 20 to delete. No default consent |
| IELTS copyright and trade mark statement | No logo, no official material, and a clear "not connected" notice |
