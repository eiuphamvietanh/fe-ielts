# Results

Code: `src/features/result`. Page: `/attempts/:id/result`. It joins the result with the attempt by question id,
because the result has no question text.

- The mode is always next to the band, and a band from practice says it is untimed.
- Right and wrong are shown with a word and an icon as well as colour.
- **Evidence:** Reading highlights the quote in its paragraph. Listening highlights it in the transcript and can
  play only that part. The search ignores differences in spaces, as the backend's publish check does.
- While a recording plays, the answer being spoken is marked in the transcript. The transcript has no times, so this uses
  the times of each answer's evidence. It can be switched off.
- Words in the passage or transcript can be selected and saved to the vocabulary.
- Results are not cached. While an exam runs, the server hides results for the same test and the page shows its
  message.
- In a "Choose TWO" or any-order set, the explanation belongs to the answer that was matched, so explanations
  can be in a different order from the questions.
