# Exam mode

Code: `ExamAttempt`, `ExamAudio`, `useCountdown` and `finish-exam` in `src/features/attempt`.

## Clock

The time left is `deadline` minus `serverTime`, then counted with `performance.now()`. A wrong or changed device
clock makes no difference. Returning to the tab asks the server again, because a sleeping computer may have
stopped counting. There are warnings at 10 and 5 minutes.

## When time runs out

1. The inputs lock.
2. Unsaved answers are sent, for at most 4 seconds. The server accepts them for 5.
3. The exam is submitted, and the result opens.

A 409 on submit can mean that the exam has ended or that the server's clock has a moment left. The page asks for
the attempt to tell them apart, and tries again if it is still running. Without a connection it keeps trying.

## Recording

It starts from a button, because browsers block automatic sound. It plays each part once, in order, and volume
is the only control. The position is in `localStorage`, so a refresh continues from the same second. The next part loads in the
background. After the last part, a final review shows the time left. This only
discourages replaying: a determined student can still open the audio link.

The review lasts two minutes only if the recordings fill 30 minutes: the backend always ends a Listening exam after 32
minutes and refuses to end it earlier.

## Quitting

Needs a confirmation. There is no score, and answers are not shown.
