# Test screen

Code: `src/features/attempt`. Page: `/attempts/:id`. `TestWorkspace` draws every scope and mode, and the admin
preview.

## Layout

| Screen | Reading | Question numbers |
|---|---|---|
| Desktop, 1024px and wider | Passage and questions side by side, with a divider | Full bar |
| Tablet, 768 to 1023px | Tabs | Strip that scrolls sideways |
| Phone, under 768px | Tabs | Drawer that opens from the bottom |

- `SplitPane.tsx` draws the panes. Each one scrolls alone. It takes any two panes, so Writing can use it for the
  prompt and the essay.
- The divider moves by dragging, or with the arrow, Home and End keys. Double-click resets it. The width, 30% to 70%, is
  kept in the browser.
- Behind a tab, the other pane is invisible but still laid out, so it keeps its scroll position.
- The screen is exactly as tall as the window (`dvh`), so a phone's address bar cannot hide the question bar.
- The header with the clock stays on screen. On phones, leaving and quitting are in its menu.
- Listening is one column. A map or diagram sits beside its questions when there is room, and opens larger on a tap.

## Display settings

Text size (16, 18 or 22px) and colours (black on white, white on black, yellow on black). `display.ts` keeps them in the
browser. They only change CSS variables, in `index.css`, so components must use the colour names and not `white`.

## Questions

`QuestionGroup` chooses the input:

| Group | Input |
|---|---|
| Multiple choice with one answer, True/False, Yes/No, paragraph letters | Radio buttons |
| `MULTI_CHOICE` ("Choose TWO") | One set of checkboxes for the group |
| Other `SINGLE_CHOICE` | Select, with the shared option list above. With a mouse, a letter can also be dragged to a question |
| `TEXT` | Text input, with no check of the word limit |

- Inputs go inside the template where `{{14}}` appears. `parse-template.ts` understands gaps, line breaks and
  tables. Everything else is shown as plain text, never as HTML.
- Questions are always identified by id. Numbers repeat in question type practice, so each section also names
  its test.
- Flags are kept in the browser only.

## Highlights, notes and words

Select text in the passage or the questions, then choose one of seven colours, or press 1 to 7. Click a
highlight to change or remove it. In answer choices a click picks the answer, so select the text again instead.

- `highlights.ts` stores character positions and paints them with the CSS Custom Highlight API. The page's elements do
  not change, so inputs and answers are not affected.
- Text inside buttons, selects and status lines is not counted, because it changes while answering.
- Highlights are kept in the browser only, per attempt. They are not on other devices or on the result page.
- Browsers without the API (before Chrome 105, Safari 17.2 and Firefox 140) show the test without highlighting.
- Admin previews have no highlighting.
- **Notes** (300 characters) belong to a highlight, are underlined, and are kept in the same place.
- **Add to vocabulary** looks the word up in the backend's dictionary, tries its basic form ("hives", then "hive"), and
  saves it with its sentence and section. A word that is not in the dictionary cannot be saved. It is hidden in exams,
  because the backend closes vocabulary then.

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

The player can pause, move, go back 5 or 10 seconds, and play at 0.75x to 1.5x. The next part's recording loads in the
background.

The student can submit at any time, with a warning about blanks. Answers are saved first, and if that fails
nothing is submitted.
