import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Attempt, QuestionResult, Result, Skill } from '../../shared/api/types'
import { listeningTest, makeAttempt, readingTest } from '../../test/fixtures'
import { mockApi, renderApp } from '../../test/render'
import { questionsOf } from '../attempt/answers'
import { findQuote } from './find-quote'

/** Everything blank, except for the given changes by question number. */
function makeResult(skill: Skill, attempt: Attempt, changes: Record<number, Partial<QuestionResult>>): Result {
  const test = skill === 'READING' ? readingTest : listeningTest
  const keys = test.sections.flatMap((s) => s.groups.flatMap((g) => g.questions))
  return {
    attemptId: 7,
    skill,
    scope: 'FULL_TEST',
    mode: 'PRACTICE',
    testId: 1,
    testTitle: test.title,
    submittedAt: '2026-01-01T11:00:00Z',
    correct: 1,
    total: 40,
    percentage: 2.5,
    band: 1,
    bandNote: 'Estimated band. Real IELTS boundaries vary slightly by test.',
    transcripts: attempt.sections.map((s, i) => ({ sectionId: s.id, transcript: test.sections[i].transcript ?? '' })),
    questions: questionsOf(attempt.sections).map((q, i) => ({
      questionId: q.id,
      number: q.number,
      questionType: 'SHORT_ANSWER',
      answer: null,
      correct: false,
      wrongReason: 'BLANK',
      acceptedAnswers: keys[i].acceptedAnswers,
      explanation: keys[i].explanation,
      evidence: {
        quote: keys[i].evidenceQuote,
        paragraph: keys[i].evidenceParagraph,
        audioStart: keys[i].evidenceStart,
        audioEnd: keys[i].evidenceEnd,
      },
      wrongOptionReason: null,
      ...changes[q.number],
    })),
  }
}

function show(skill: Skill, changes: Record<number, Partial<QuestionResult>> = {}, result: Partial<Result> = {}) {
  const attempt = makeAttempt(skill, { status: 'SUBMITTED' })
  mockApi({
    'GET /api/attempts/7': () => ({ body: attempt }),
    'GET /api/attempts/7/result': () => ({ body: { ...makeResult(skill, attempt, changes), ...result } }),
  })
  renderApp('/attempts/7/result')
}
const card = (number: number) => screen.findByRole('listitem', { name: `Question ${number}` })

describe('result page', () => {
  it('shows the score, the band note, and that the band is from untimed practice', async () => {
    show('READING')
    expect(await screen.findByText('1/40')).toBeInTheDocument()
    expect(screen.getByText('2.5%')).toBeInTheDocument()
    expect(screen.getByText('1.0')).toBeInTheDocument()
    expect(screen.getByText(/Real IELTS boundaries vary/)).toBeInTheDocument()
    expect(screen.getByText(/comes from untimed practice/)).toBeInTheDocument()
  })

  it('has no untimed warning for exams, and no band for other scopes', async () => {
    show('READING', {}, { mode: 'EXAM', scope: 'SECTION', band: null, bandNote: null })
    await screen.findByText('1/40')
    expect(screen.queryByText(/untimed practice/)).toBeNull()
    expect(screen.queryByText(/Estimated band/)).toBeNull()
  })

  it('explains right, blank, too long and wrong answers in words', async () => {
    show('READING', {
      1: { answer: 'TRUE', correct: true, wrongReason: null },
      2: { answer: 'NOT GIVEN', wrongReason: 'INCORRECT', wrongOptionReason: 'The passage says who paid.' },
      9: { answer: 'C', wrongReason: 'INCORRECT' },
      13: { answer: 'an old teacher', wrongReason: 'OVER_WORD_LIMIT' },
    })
    expect(await card(1)).toHaveTextContent('Right')
    expect(await card(2)).toHaveTextContent('Wrong')
    expect(await card(2)).toHaveTextContent('Why not NOT GIVEN? The passage says who paid.')
    expect(await card(3)).toHaveTextContent('You left this blank.')
    expect(await card(9)).toHaveTextContent('C. There are more hives')
    expect(await card(9)).toHaveTextContent('B. Flowers are available for longer')
    expect(await card(13)).toHaveTextContent('over the word limit')
    expect(await card(13)).toHaveTextContent('(retired) teacher')
    expect(screen.getByText(/brackets mark a part you may leave out/)).toBeInTheDocument()
  })

  it('filters to wrong answers', async () => {
    show('READING', { 1: { answer: 'TRUE', correct: true, wrongReason: null } })
    await card(1)
    await userEvent.click(screen.getByRole('radio', { name: 'Wrong only' }))
    expect(screen.queryByRole('listitem', { name: 'Question 1' })).toBeNull()
    expect(await card(2)).toBeInTheDocument()
  })

  it('highlights the quote in its paragraph', async () => {
    show('READING')
    await userEvent.click(await screen.findByRole('button', { name: 'Show in passage for question 3' }))
    const mark = within(screen.getByRole('region', { name: 'Passage' })).getByText(/Tests have also found/)
    expect(mark.tagName).toBe('MARK')
  })

  it('highlights the transcript and plays only the evidence', async () => {
    show('LISTENING')
    await userEvent.click(await screen.findByRole('button', { name: 'Show in transcript for question 4' }))
    expect(screen.getByText('we have a grey one').tagName).toBe('MARK')
    await userEvent.click(screen.getByRole('button', { name: /Play the answer to question 4 \(0:30 to 0:33\)/ }))
    const audio = screen.getByLabelText('Recording for part 1') as HTMLAudioElement
    expect(audio.currentTime).toBe(30)
    expect(audio.play).toHaveBeenCalled()
    vi.mocked(audio.pause).mockClear()
    audio.currentTime = 33
    audio.dispatchEvent(new Event('timeupdate'))
    expect(audio.pause).toHaveBeenCalledOnce()
  })

  it("shows the server's message when results are hidden", async () => {
    mockApi({
      'GET /api/attempts/7/result': () => ({
        status: 409,
        body: { message: 'These answers are hidden until your exam on the same test ends' },
      }),
    })
    renderApp('/attempts/7/result')
    expect(await screen.findByText(/hidden until your exam/)).toBeInTheDocument()
  })

  it('finds quotes with different spacing, and special characters', () => {
    expect(findQuote('It costs\n £5 (or so).', 'costs £5 (or')).toEqual([3, 16])
    expect(findQuote('abc', 'x')).toBeNull()
    expect(findQuote('abc', null)).toBeNull()
  })
})
