import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useBlocker, useNavigate, useParams } from 'react-router'
import { ApiError, errorMessage } from '../../shared/api/client'
import {
  archiveTest,
  createTest,
  deleteTest,
  getAdminTest,
  publishTest,
  updateTest,
} from '../../shared/api/endpoints'
import type { AdminTest, Skill, TestRequest } from '../../shared/api/types'
import { STATUS_NAMES } from '../../shared/config/labels'
import { SKILLS, skillInfo } from '../../shared/config/skills'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog'
import { SelectField, TextField } from '../../shared/ui/Field'
import { Page } from '../../shared/ui/Page'
import { ErrorState, Loading } from '../../shared/ui/States'
import { AddButton } from './editor-parts'
import { JsonDialog } from './JsonDialog'
import { removeAt, replaceAt } from './lists'
import { PlaceTargetContext, type PlaceTarget } from './place-target'
import { SectionEditor } from './SectionEditor'
import {
  describeField,
  newSection,
  nextNumber,
  placeId,
  placeOfField,
  placeOfProblem,
  toForm,
  toRequest,
  TOP,
} from './test-form'

const EMPTY: TestRequest = { title: '', skill: 'READING', sections: [] }

export function TestEditorPage() {
  const { id } = useParams()
  const isNew = id === undefined
  const test = useQuery({
    queryKey: ['admin-test', Number(id)],
    queryFn: () => getAdminTest(Number(id)),
    enabled: !isNew,
    staleTime: Infinity, // never replace the form while someone is typing
  })
  if (isNew) return <Editor key="new" existing={null} />
  if (test.isPending) return <Loading />
  if (test.isError) return <ErrorState error={test.error} onRetry={() => void test.refetch()} />
  return <Editor key={id} existing={test.data} />
}

type Action = 'publish' | 'archive' | 'delete'

function Editor({ existing }: { existing: AdminTest | null }) {
  const client = useQueryClient()
  const navigate = useNavigate()
  const [test, setTest] = useState<TestRequest>(() => (existing ? toForm(existing) : EMPTY))
  const [saved, setSaved] = useState(() => JSON.stringify(test))
  const [pasting, setPasting] = useState(false)
  const [action, setAction] = useState<Action | null>(null)
  const [target, setTarget] = useState<PlaceTarget>(null)
  const goTo = useCallback((id: string) => setTarget({ id }), [])
  const places = useMemo(() => ({ target, goTo }), [target, goTo])
  const readOnly = existing !== null && existing.status !== 'DRAFT'
  const dirty = !readOnly && JSON.stringify(test) !== saved

  // Unsaved changes: ask before leaving, unless the editor itself is moving on after a save.
  const leaving = useRef(false)
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && !leaving.current && currentLocation.pathname !== nextLocation.pathname,
  )
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  // Runs after the parts around the target have opened.
  useEffect(() => {
    if (!target) return
    const place = document.getElementById(target.id)
    place?.scrollIntoView({ block: 'start' })
    place?.querySelector<HTMLElement>('summary, input')?.focus({ preventScroll: true })
  }, [target])

  function remember(result: AdminTest) {
    client.setQueryData(['admin-test', result.id], result)
    void client.invalidateQueries({ queryKey: ['admin-tests'] })
  }
  async function go(path: string, replace = false) {
    leaving.current = true
    await navigate(path, { replace })
    leaving.current = false
  }

  const save = useMutation({
    mutationFn: async () => {
      const body = toRequest(test)
      const result = await (existing ? updateTest(existing.id, body) : createTest(body))
      remember(result)
      setSaved(JSON.stringify(test))
      return result
    },
  })
  const publish = useMutation({
    mutationFn: async () => {
      if (dirty) await save.mutateAsync()
      remember(await publishTest(existing!.id))
    },
    onSettled: () => setAction(null),
  })
  const archive = useMutation({
    mutationFn: async () => remember(await archiveTest(existing!.id)),
    onSuccess: () => setAction(null),
  })
  const remove = useMutation({
    mutationFn: () => deleteTest(existing!.id),
    onSuccess: async () => {
      await go('/admin/tests', true)
      client.removeQueries({ queryKey: ['admin-test', existing!.id] })
      void client.invalidateQueries({ queryKey: ['admin-tests'] })
    },
  })
  const copy = useMutation({
    mutationFn: () => createTest(toRequest({ ...test, title: `${test.title.slice(0, 190)} (copy)` })),
    onSuccess: (result) => {
      remember(result)
      void navigate(`/admin/tests/${result.id}`)
    },
  })

  async function saveAnd(next: (result: AdminTest) => void) {
    try {
      next(await save.mutateAsync())
    } catch {
      // The form shows save.error.
    }
  }

  const fieldErrors = save.error instanceof ApiError ? save.error.fieldErrors : {}
  const problems = publish.error instanceof ApiError ? publish.error.problems : []
  const actionError = copy.error ?? (publish.error !== save.error ? publish.error : null)
  const number = nextNumber(test.sections)
  const { partName } = skillInfo(test.skill)

  return (
    <Page
      title={existing ? test.title || 'Untitled test' : 'New test'}
      intro={
        existing
          ? `${STATUS_NAMES[existing.status]}${readOnly ? '. It can no longer be changed, so past results stay accurate.' : ''}`
          : 'A draft can be incomplete. It is checked when you publish it.'
      }
      actions={
        <>
          {!readOnly && (
            <Button variant="outline" onClick={() => setPasting(true)}>
              Paste JSON
            </Button>
          )}
          {existing && (
            <Button
              variant="outline"
              onClick={() => {
                const path = `/admin/tests/${existing.id}/preview`
                if (dirty) void saveAnd(() => void go(path))
                else void navigate(path)
              }}
            >
              {dirty ? 'Save and preview' : 'Preview'}
            </Button>
          )}
          {readOnly && (
            <Button variant="outline" loading={copy.isPending} onClick={() => copy.mutate()}>
              Copy to a new draft
            </Button>
          )}
          {existing?.status === 'DRAFT' && (
            <>
              <Button variant="outline" onClick={() => setAction('delete')}>
                Delete
              </Button>
              <Button variant="outline" onClick={() => setAction('publish')}>
                Publish
              </Button>
            </>
          )}
          {existing?.status === 'PUBLISHED' && (
            <Button variant="danger" onClick={() => setAction('archive')}>
              Archive
            </Button>
          )}
        </>
      }
    >
      {problems.length > 0 && (
        <Alert className="mb-6">
          <p className="font-semibold">{publish.error?.message}. Fix these and publish again:</p>
          <LinkList onOpen={goTo} items={problems.map((p) => ({ text: p, place: placeOfProblem(p, test.sections) }))} />
        </Alert>
      )}
      {actionError && problems.length === 0 && <Alert className="mb-6">{errorMessage(actionError)}</Alert>}
      {save.error && (
        <Alert className="mb-6">
          <p className="font-semibold">Not saved. {errorMessage(save.error)}</p>
          <LinkList
            onOpen={goTo}
            items={Object.entries(fieldErrors).map(([path, message]) => ({
              text: `${describeField(path, test.sections)}: ${message}`,
              place: placeOfField(path),
            }))}
          />
        </Alert>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault()
          void saveAnd((result) => {
            if (!existing) void go(`/admin/tests/${result.id}`, true)
          })
        }}
        noValidate // drafts may be incomplete, and closed parts could not show a browser message
      >
        <fieldset disabled={readOnly} className="space-y-4">
          <div id={TOP} className="grid scroll-mt-24 gap-5 sm:grid-cols-[1fr_14rem]">
            <TextField
              label="Title"
              maxLength={200}
              value={test.title}
              error={fieldErrors.title}
              onChange={(e) => setTest({ ...test, title: e.target.value })}
            />
            <SelectField
              label="Skill"
              value={test.skill}
              disabled={test.sections.length > 0}
              hint={test.sections.length > 0 ? 'Remove all sections to change it' : undefined}
              onChange={(e) => setTest({ ...test, skill: e.target.value as Skill })}
            >
              {SKILLS.map((s) => (
                <option key={s.skill} value={s.skill}>
                  {s.name}
                </option>
              ))}
            </SelectField>
          </div>
          <PlaceTargetContext value={places}>
            {test.sections.map((section, i) => (
              <SectionEditor
                key={i}
                id={placeId(i)}
                index={i}
                skill={test.skill}
                section={section}
                nextNumber={number}
                errors={(field) => fieldErrors[`sections[${i}].${field}`]}
                onChange={(next) => setTest({ ...test, sections: replaceAt(test.sections, i, next) })}
                onRemove={() => setTest({ ...test, sections: removeAt(test.sections, i) })}
              />
            ))}
          </PlaceTargetContext>
          {test.sections.length < 4 && !readOnly && (
            <AddButton
              onClick={() => {
                setTest({ ...test, sections: [...test.sections, newSection(test.skill)] })
                goTo(placeId(test.sections.length))
              }}
            >
              Add {partName.toLowerCase()}
            </AddButton>
          )}
        </fieldset>
        {!readOnly && (
          <div className="sticky bottom-0 mt-8 flex items-center justify-end gap-4 border-t border-line bg-surface py-4">
            <p role="status" className="text-body-sm">
              {save.isPending ? 'Saving' : dirty ? 'Unsaved changes' : save.isSuccess ? 'Saved' : ''}
            </p>
            <Button type="submit" loading={save.isPending}>
              Save draft
            </Button>
          </div>
        )}
      </form>

      {pasting && (
        <JsonDialog
          onClose={() => setPasting(false)}
          onLoad={(loaded) => {
            setTest(loaded)
            setPasting(false)
          }}
        />
      )}
      {action === 'publish' && (
        <ConfirmDialog
          title="Publish this test?"
          confirmLabel={dirty ? 'Save and publish' : 'Publish'}
          busy={publish.isPending}
          onConfirm={() => publish.mutate()}
          onClose={() => setAction(null)}
        >
          <p>Students will see it at once. A published test can never be edited, deleted or made a draft again.</p>
          <p>The checks cannot tell whether an answer is right, so someone should read the test first.</p>
        </ConfirmDialog>
      )}
      {action === 'archive' && (
        <ConfirmDialog
          title="Archive this test?"
          confirmLabel="Archive"
          danger
          busy={archive.isPending}
          error={archive.error && errorMessage(archive.error)}
          onConfirm={() => archive.mutate()}
          onClose={() => setAction(null)}
        >
          <p>Students can no longer start it. Their past results stay. This cannot be undone.</p>
        </ConfirmDialog>
      )}
      {action === 'delete' && (
        <ConfirmDialog
          title="Delete this draft?"
          confirmLabel="Delete"
          danger
          busy={remove.isPending}
          error={remove.error && errorMessage(remove.error)}
          onConfirm={() => remove.mutate()}
          onClose={() => setAction(null)}
        >
          <p>The draft and all its questions are deleted. This cannot be undone.</p>
        </ConfirmDialog>
      )}
      {blocker.state === 'blocked' && (
        <ConfirmDialog
          title="Leave without saving?"
          confirmLabel="Leave"
          cancelLabel="Stay"
          danger
          onConfirm={() => blocker.proceed()}
          onClose={() => blocker.reset()}
        >
          <p>Your changes to this test are not saved.</p>
        </ConfirmDialog>
      )}
    </Page>
  )
}

type LinkListProps = { items: { text: string; place: string }[]; onOpen: (place: string) => void }

function LinkList({ items, onOpen }: LinkListProps) {
  return (
    <ul className="mt-2 max-h-72 list-disc space-y-1 overflow-y-auto pl-5">
      {items.map(({ text, place }, i) => (
        <li key={i}>
          <button type="button" className="text-left underline" onClick={() => onOpen(place)}>
            {text}
          </button>
        </li>
      ))}
    </ul>
  )
}
