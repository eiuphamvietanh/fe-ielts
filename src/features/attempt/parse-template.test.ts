import { parseTemplate, templateGaps } from './parse-template'

describe('parseTemplate', () => {
  it('splits lines and gaps, keeping the text around them', () => {
    expect(parseTemplate('Deposit: £{{9}}\nCloses: {{ 10 }}.')).toEqual([
      { type: 'line', pieces: [{ text: 'Deposit: £' }, { gap: 9 }] },
      { type: 'line', pieces: [{ text: 'Closes: ' }, { gap: 10 }, { text: '.' }] },
    ])
  })

  it('reads Markdown tables with empty cells and escaped bars', () => {
    const [before, table, after] = parseTemplate('Salt\n| | Source |\n|:--|---|\n| North | {{35}} a\\|b |\nEnd')
    expect(before).toMatchObject({ type: 'line' })
    expect(table).toEqual({
      type: 'table',
      head: [[], [{ text: 'Source' }]],
      rows: [[[{ text: 'North' }], [{ gap: 35 }, { text: ' a|b' }]]],
    })
    expect(after).toMatchObject({ type: 'line', pieces: [{ text: 'End' }] })
  })

  it('does not mistake a flow chart or a lone bar for a table', () => {
    expect(parseTemplate('{{26}} the data -> {{27}} it\na | b').every((b) => b.type === 'line')).toBe(true)
    expect(templateGaps('{{26}} -> {{27}}')).toEqual([26, 27])
  })
})
