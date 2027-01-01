# Vocabulary

Code: `src/features/vocabulary` (students) and `src/features/admin-vocabulary`. Requests: `vocabulary.ts` and
`vocabulary-admin.ts` in `src/shared/api`. The rules are in the backend's `docs/modules/vocabulary.md`.

| Page | What it does |
|---|---|
| `/vocabulary` | Words to review now, statistics, decks |
| `/vocabulary/decks/:id` | Words of a deck, and learning up to 20 new ones a day |
| `/vocabulary/search`, `/vocabulary/words/:id` | Dictionary, and everything about one word |
| `/vocabulary/mine` | Saved words: filter, edit, remove |
| `/vocabulary/review` | Review session |
| `/admin/words`, `/new`, `/import`, `/:id` | Dictionary words |
| `/admin/decks`, `/:id` | Decks, their words and order |

- **Two ids:** `word.id` is a dictionary word. `myWordId` is the student's saved copy. Every `/mine/{id}` address
  uses the second one.
- **Refreshing:** student queries start with `['vocabulary']`, and admin ones with `['admin-vocabulary']`.
  `useRefreshVocabulary` and `useRefreshAdminVocabulary` refresh all of them after a change.
- **Editing** always sends both the note and the sentence, because the API erases a missing one.
- **One deck:** students have no endpoint for a single deck, so its name comes from the full deck list.
- **Review session:** `useReviewSession` asks for a new list when the old one runs out, because words still being
  learned return within minutes. After a 409 it also asks for a new list: if that is a 409 too, an exam is running
  and the session stops. After a lost connection the card stays. Dates come only from the server.
- **Saving while reading:** select text in practice or on a result page. The lookup also tries basic forms, such as
  "hive" for "hives". The dictionary page finds only words that start with what was typed.
- **Exams:** the exam screen has no vocabulary tools, and the server refuses every vocabulary request.
- **Plain text:** nothing from the API is used as HTML. `Linkify` makes web addresses in deck descriptions
  clickable, because licences often ask for a link.
- **Access:** tests and vocabulary have separate permissions, so `useAdminAccess` tries each one. Someone who can
  only view finds out when saving, because the API does not say so earlier.
- **Import:** the page checks only the shape of the JSON. The server checks every row and reports problems by row.
