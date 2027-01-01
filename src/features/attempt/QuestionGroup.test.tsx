import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import type { GroupView } from '../../shared/api/types'
import { findGroup, makeAttempt } from '../../test/fixtures'
import type { Answers } from './answers'
import { QuestionGroup } from './QuestionGroup'

let latest: Answers
function Harness({ group, locked = false }: { group: GroupView; locked?: boolean }) {
  const [answers, setAnswers] = useState<Answers>({})
  return (
    <QuestionGroup
      group={group}
      answers={answers}
      locked={locked}
      onChange={(changes) => {
        latest = { ...answers, ...changes }
        setAnswers(latest)
      }}
    />
  )
}
const idOf = (group: GroupView, number: number) => group.questions.find((q) => q.number === number)!.id
beforeEach(() => (latest = {}))

describe('QuestionGroup', () => {
  const groups = [...makeAttempt('READING').sections, ...makeAttempt('LISTENING').sections].flatMap((s) =>
    s.groups.map((g) => [`${g.questionType} ${g.answerFormat} ${g.firstNumber}-${g.lastNumber}`, g] as const),
  )

  it.each(groups)('gives %s one input per question, which the lock disables', (_, group) => {
    const { unmount } = render(<Harness group={group} />)
    for (const q of group.questions) {
      const box = document.querySelector(`[data-question~="${q.id}"]`)
      expect(box?.querySelector('input, select')).toBeTruthy()
    }
    unmount()
    render(<Harness group={group} locked />)
    const inputs = document.querySelectorAll('input, select')
    inputs.forEach((input) => expect(input).toBeDisabled())
  })

  it('uses radios for multiple choice, with the options of each question', async () => {
    const group = findGroup('READING', 'MULTIPLE_CHOICE', 'SINGLE_CHOICE')
    render(<Harness group={group} />)
    const question = screen.getByRole('group', { name: /Why do city bees/ })
    expect(within(question).getAllByRole('radio')).toHaveLength(4)
    await userEvent.click(within(question).getByRole('radio', { name: /Flowers are available/ }))
    expect(latest).toEqual({ [idOf(group, 9)]: 'B' })
    await userEvent.click(screen.getByRole('button', { name: 'Clear answer to question 9' }))
    expect(latest).toEqual({ [idOf(group, 9)]: null })
  })

  it.each([
    ['TRUE_FALSE_NOT_GIVEN', ['TRUE', 'FALSE', 'NOT GIVEN']],
    ['YES_NO_NOT_GIVEN', ['YES', 'NO', 'NOT GIVEN']],
    ['MATCHING_INFORMATION', ['A', 'B', 'C', 'D']],
  ] as const)('uses radios for the fixed answers of %s', async (type, values) => {
    const group = findGroup('READING', type)
    render(<Harness group={group} />)
    const first = screen.getAllByRole('group')[0]
    expect(within(first).getAllByRole('radio').map((r) => r.getAttribute('value'))).toEqual(values)
    await userEvent.click(within(first).getByRole('radio', { name: values[2] ?? 'C' }))
    expect(latest).toEqual({ [group.questions[0].id]: values[2] })
  })

  it('uses a select and shows the shared list for headings', async () => {
    const group = findGroup('READING', 'MATCHING_HEADINGS')
    render(<Harness group={group} />)
    expect(screen.getByText('Practical ways to remember')).toBeInTheDocument()
    await userEvent.selectOptions(screen.getByLabelText('Question 14: Paragraph A'), 'vi')
    expect(latest).toEqual({ [idOf(group, 14)]: 'vi' })
  })

  it('puts a word list inside the template', async () => {
    const group = findGroup('READING', 'SUMMARY_COMPLETION')
    render(<Harness group={group} />)
    const select = screen.getByLabelText('Question 21')
    expect(select.closest('p')).toHaveTextContent(/Names are/)
    await userEvent.selectOptions(select, 'A')
    expect(latest).toEqual({ [idOf(group, 21)]: 'A' })
  })

  it('puts inputs inside a table', () => {
    render(<Harness group={findGroup('LISTENING', 'TABLE_COMPLETION')} />)
    const row = screen.getByRole('row', { name: /North/ })
    expect(within(row).getByLabelText('Question 35')).toBeInTheDocument()
    expect(within(row).getByLabelText('Question 36')).toBeInTheDocument()
  })

  it('accepts long typed answers, up to 200 characters, without spellcheck', async () => {
    const group = findGroup('READING', 'SHORT_ANSWER')
    render(<Harness group={group} />)
    const input = screen.getByRole('textbox')
    expect(screen.getByText('Write NO MORE THAN TWO WORDS.')).toBeInTheDocument()
    expect(input).toHaveAttribute('maxlength', '200')
    expect(input).toHaveAttribute('spellcheck', 'false')
    expect(input).toHaveAttribute('autocomplete', 'off')
    await userEvent.type(input, 'a retired old teacher')
    expect(latest).toEqual({ [group.questions[0].id]: 'a retired old teacher' })
  })

  it('shows a map with zoom, and letters without text', async () => {
    const group = findGroup('LISTENING', 'PLAN_MAP_DIAGRAM_LABELLING')
    render(<Harness group={group} />)
    await userEvent.click(screen.getByRole('button', { name: /Enlarge image/ }))
    const dialog = screen.getByRole('dialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Zoom in' }))
    expect(within(dialog).getByRole('status')).toHaveTextContent('200%')
    expect(within(screen.getByLabelText('Question 11: cafe')).getAllByRole('option')).toHaveLength(8)
  })

  it('handles "Choose TWO" as one set of checkboxes, one letter per question', async () => {
    const group = findGroup('READING', 'MULTIPLE_CHOICE', 'MULTI_CHOICE')
    const [first, second] = group.questions.map((q) => q.id)
    render(<Harness group={group} />)
    expect(screen.getAllByRole('checkbox')).toHaveLength(5)
    await userEvent.click(screen.getByRole('checkbox', { name: /Sponsorship/ }))
    expect(latest).toEqual({ [first]: 'C', [second]: null })
    await userEvent.click(screen.getByRole('checkbox', { name: /Training/ }))
    expect(latest).toEqual({ [first]: 'A', [second]: 'C' })
    expect(screen.getByRole('checkbox', { name: /bank loan/ })).toBeDisabled()
    await userEvent.click(screen.getByRole('checkbox', { name: /Training/ }))
    expect(latest).toEqual({ [first]: 'C', [second]: null })
  })

  it('never renders HTML from the API', () => {
    const group = { ...findGroup('READING', 'NOTE_COMPLETION'), template: '<img src=x onerror=alert(1)> {{5}}' }
    render(<Harness group={group} />)
    expect(document.querySelector('img')).toBeNull()
    expect(screen.getByText(/<img src=x/)).toBeInTheDocument()
  })
})
