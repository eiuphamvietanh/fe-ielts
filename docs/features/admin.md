# Writing and publishing tests

Code: `src/features/admin`. Pages: `/admin/tests`, `/admin/tests/new`, `/admin/tests/:id` and its `/preview`.
The writing rules are in the backend's `content.md`.

- **Access:** the API does not return permissions, so the app tries `GET /api/admin/tests`. Someone with
  `TEST_VIEW` but not `TEST_MANAGE` sees the forms and gets an error when saving.
- **Saving:** always sends every section. Empty fields become `null`, and anything the chosen question type does
  not use is left out. The number range of a group comes from its questions.
- **Paste JSON:** `parse-test-json.ts` checks the shape first. The backend gives no useful message for a
  misspelled question type, and may ignore a misspelled field name.
- **Preview:** uses the real test screen. It shows the saved version, so unsaved changes are saved first.
- **Publish problems** are plain text. `placeOfProblem` reads the section or question number from them. If the
  backend changes that wording, links go to the top of the form instead.
- **Published tests** are read-only. To fix one, use "Copy to a new draft", publish the copy, and archive the
  old one.

## Add a question type

After adding it to the backend, add it to `QuestionType` in `types.ts`, `QUESTION_TYPE_NAMES` in `labels.ts` and
`TYPE_RULES` in `type-rules.ts`. If it uses radio buttons, also add it to `RADIO_TYPES` in `answers.ts`.
