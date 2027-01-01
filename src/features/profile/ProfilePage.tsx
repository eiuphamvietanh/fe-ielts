import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { ApiError, errorMessage } from '../../shared/api/client'
import { getProfile, updateProfile } from '../../shared/api/endpoints'
import type { Profile } from '../../shared/api/types'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { SelectField, TextField } from '../../shared/ui/Field'
import { Page } from '../../shared/ui/Page'
import { ErrorState, Loading } from '../../shared/ui/States'
import { useMe } from '../auth/session'

const KEY = ['profile']
const BANDS = Array.from({ length: 19 }, (_, i) => i / 2)

export function ProfilePage() {
  const me = useMe()
  const profile = useQuery({ queryKey: KEY, queryFn: getProfile })
  return (
    <Page title="Your profile" intro={me.data && `${me.data.username} · ${me.data.email}`}>
      {profile.isPending ? (
        <Loading />
      ) : profile.isError ? (
        <ErrorState error={profile.error} onRetry={() => void profile.refetch()} />
      ) : (
        <ProfileForm profile={profile.data} />
      )}
    </Page>
  )
}

function ProfileForm({ profile }: { profile: Profile }) {
  const client = useQueryClient()
  const [form, setForm] = useState({
    fullName: profile.fullName ?? '',
    avatarUrl: profile.avatarUrl ?? '',
    phone: profile.phone ?? '',
    targetBand: profile.targetBand?.toString() ?? '',
  })
  const save = useMutation({
    // PUT replaces the whole profile, and the API rejects "" where it accepts null.
    mutationFn: () =>
      updateProfile({
        fullName: form.fullName.trim() || null,
        avatarUrl: form.avatarUrl.trim() || null,
        phone: form.phone.trim() || null,
        targetBand: form.targetBand ? Number(form.targetBand) : null,
      }),
    onSuccess: (saved) => client.setQueryData(KEY, saved),
  })
  const errors = save.error instanceof ApiError ? save.error.fieldErrors : {}

  function change(name: keyof typeof form, value: string) {
    setForm({ ...form, [name]: value })
    if (save.isSuccess) save.reset()
  }
  function submit(event: FormEvent) {
    event.preventDefault()
    save.mutate()
  }

  return (
    <form onSubmit={submit} className="max-w-md space-y-5">
      <TextField
        label="Full name"
        autoComplete="name"
        maxLength={100}
        value={form.fullName}
        error={errors.fullName}
        onChange={(e) => change('fullName', e.target.value)}
      />
      <TextField
        label="Phone"
        type="tel"
        autoComplete="tel"
        hint="8 to 15 digits, with an optional + at the start"
        value={form.phone}
        error={errors.phone}
        onChange={(e) => change('phone', e.target.value)}
      />
      <TextField
        label="Picture link"
        type="url"
        maxLength={255}
        placeholder="https://"
        value={form.avatarUrl}
        error={errors.avatarUrl}
        onChange={(e) => change('avatarUrl', e.target.value)}
      />
      <SelectField
        label="Target band"
        value={form.targetBand}
        // The backend names this error after its check, not after the field.
        error={errors.targetBandValid ?? errors.targetBand}
        onChange={(e) => change('targetBand', e.target.value)}
      >
        <option value="">Not set</option>
        {BANDS.map((band) => (
          <option key={band} value={band}>
            {band.toFixed(1)}
          </option>
        ))}
      </SelectField>
      {save.error && <Alert>{errorMessage(save.error)}</Alert>}
      {save.isSuccess && <Alert tone="success">Profile saved.</Alert>}
      <Button type="submit" loading={save.isPending}>
        Save profile
      </Button>
    </form>
  )
}
