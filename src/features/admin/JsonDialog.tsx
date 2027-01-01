import { useState } from 'react'
import type { TestRequest } from '../../shared/api/types'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { Dialog } from '../../shared/ui/Dialog'
import { TextAreaField } from '../../shared/ui/Field'
import { parseTestJson } from './parse-test-json'

type Props = { onLoad: (test: TestRequest) => void; onClose: () => void }

export function JsonDialog({ onLoad, onClose }: Props) {
  const [source, setSource] = useState('')
  const [errors, setErrors] = useState<string[]>([])

  function load() {
    const { test, errors: found } = parseTestJson(source)
    setErrors(found)
    if (test) onLoad(test)
  }

  return (
    <Dialog title="Paste a test as JSON" onClose={onClose} className="w-[min(56rem,calc(100vw-2rem))]">
      <TextAreaField
        label="Test JSON"
        hint="This replaces everything in the form. Nothing is saved until you press Save."
        rows={14}
        spellCheck={false}
        className="font-mono text-body-sm"
        value={source}
        onChange={(e) => setSource(e.target.value)}
      />
      {errors.length > 0 && (
        <Alert className="mt-4 max-h-48 overflow-y-auto">
          <p className="font-semibold">
            {errors.length === 1 ? '1 problem' : `${errors.length} problems`} to fix first:
          </p>
          <ul className="mt-1 list-disc pl-5">
            {errors.map((error, i) => (
              <li key={i}>{error}</li>
            ))}
          </ul>
        </Alert>
      )}
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button disabled={!source.trim()} onClick={load}>
          Load into the form
        </Button>
      </div>
    </Dialog>
  )
}
