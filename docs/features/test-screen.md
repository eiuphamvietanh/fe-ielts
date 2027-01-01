# Test screen

Code: `src/features/attempt`. Page: `/attempts/:id`. `TestWorkspace` draws every scope and mode, and the admin
preview.

## Questions

`QuestionGroup` chooses the input:

| Group | Input |
|---|---|
| Multiple choice with one answer, True/False, Yes/No, paragraph letters | Radio buttons |
| `MULTI_CHOICE` ("Choose TWO") | One set of checkboxes for the group |
| Other `SINGLE_CHOICE` | Select, with the shared option list above |
| `TEXT` | Text input, with no check of the word limit |

- Inputs go inside the template where `{{14}}` appears. `parse-template.ts` understands gaps, line breaks and
  tables. Everything else is shown as plain text, never as HTML.
- Questions are always identified by id. Numbers repeat in question type practice, so each section also names
  its test.
- Flags are kept in the browser only.

## Highlighting

Select text in the passage or the questions, then choose one of seven colours from the bar, or press 1 to 7. Click a
highlight to change or remove it. In answer choices a click picks the answer, so select the text again instead.

- `highlights.ts` stores character positions and paints them with the CSS Custom Highlight API. The page's elements do
  not change, so inputs and answers are not affected.
- Text inside buttons, selects and status lines is not counted, because it changes while answering.
- Highlights are kept in the browser only, per attempt. They are not on other devices or on the result page.
- Browsers without the API (before Chrome 105, Safari 17.2 and Firefox 140) show the test without highlighting.
- Admin previews have no highlighting.

## Saving

`answer-saver.ts` does all of it:

- It saves about a second after a change, when leaving, and when the connection returns.
- One save runs at a time, even if the page was closed and opened again.
- Each unsaved answer stays in `localStorage` until the server accepts that exact value.
- A "Choose TWO" is always sent whole, or the server could see the same letter twice.
- One invalid answer makes the server refuse the whole request. The saver then sends each question alone, keeps
  the good ones, and names the refused one.
- After a 409 it stops, and the page loads the attempt again.

## Practice mode

The student can submit at any time, with a warning about blanks. Answers are saved first, and if that fails
nothing is submitted.
