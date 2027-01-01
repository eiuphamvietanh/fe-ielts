import { Fragment, useMemo, type ReactNode } from 'react'
import { parseTemplate, type Piece } from './parse-template'

type Props = { template: string; renderGap: (number: number) => ReactNode }

export function Template({ template, renderGap }: Props) {
  const blocks = useMemo(() => parseTemplate(template), [template])
  const show = (pieces: Piece[]) =>
    pieces.map((piece, i) => <Fragment key={i}>{'gap' in piece ? renderGap(piece.gap) : piece.text}</Fragment>)

  return (
    <div className="space-y-1 border border-line bg-panel p-4 leading-10">
      {blocks.map((block, i) =>
        block.type === 'line' ? (
          <p key={i} className="min-h-4 whitespace-pre-wrap">
            {show(block.pieces)}
          </p>
        ) : (
          <div key={i} className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  {block.head.map((cell, c) => (
                    <th key={c} scope="col" className="border border-line-strong bg-panel-muted px-3 py-1">
                      {show(cell)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, r) => (
                  <tr key={r}>
                    {row.map((cell, c) => (
                      <td key={c} className="border border-line-strong px-3 py-1">
                        {show(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ),
      )}
    </div>
  )
}
