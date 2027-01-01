# Choosing what to practise

Code: `src/features/practice`. Pages: `/practice/reading` and `/practice/listening`, with `?tab=full`,
`section` or `type`.

| Tab | What it starts |
|---|---|
| Full test | Practice mode at once, or exam mode after the rules are explained |
| One section | A part (Listening) or passage (Reading), always as practice |
| One question type | 1 to 10 groups, 3 by default. Types without groups are disabled |

If starting an exam returns 409, the page looks for the running exam and offers to resume it. Only one exam can
run at a time, so a running one is always the newest. Other refusals show the server's message.
