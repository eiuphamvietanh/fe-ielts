import { useMutation } from '@tanstack/react-query'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { ApiError, errorMessage } from '../../shared/api/client'
import { register } from '../../shared/api/endpoints'
import type { RegisterRequest } from '../../shared/api/types'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { TextField } from '../../shared/ui/Field'
import { AuthLayout } from './AuthLayout'
import { safeNext, useLogin, useMe } from './session'

export function RegisterPage() {
  const me = useMe()
  const navigate = useNavigate()
  const login = useLogin()
  const [params] = useSearchParams()
  const [form, setForm] = useState<RegisterRequest>({ email: '', username: '', password: '' })

  useEffect(() => {
    document.title = 'Create an account | Shark IELTS'
  }, [])

  const signUp = useMutation({
    mutationFn: async () => {
      await register(form)
      // Registering does not log the user in. If this fails, the account still exists.
      try {
        await login.mutateAsync({ identifier: form.username, password: form.password })
      } catch {
        await navigate({ pathname: '/login', search: params.toString() })
      }
    },
  })

  if (me.data) return <Navigate to={safeNext(params.get('next'))} replace />

  function submit(event: FormEvent) {
    event.preventDefault()
    signUp.mutate()
  }

  const fieldErrors = signUp.error instanceof ApiError ? signUp.error.fieldErrors : {}
  const field = (name: keyof RegisterRequest) => ({
    value: form[name],
    error: fieldErrors[name],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [name]: e.target.value }),
  })

  return (
    <AuthLayout title="Create an account">
      <form onSubmit={submit} className="space-y-5">
        {signUp.error && <Alert>{errorMessage(signUp.error)}</Alert>}
        <TextField label="Email" type="email" autoComplete="email" required maxLength={100} {...field('email')} />
        <TextField
          label="Username"
          autoComplete="username"
          autoCapitalize="none"
          required
          minLength={3}
          maxLength={50}
          pattern="[A-Za-z0-9._]{3,50}"
          hint="3 to 50 letters, numbers, dots or underscores"
          {...field('username')}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={72}
          hint="At least 8 characters"
          {...field('password')}
        />
        <div className="space-y-2 text-body-sm">
          <label className="flex min-h-11 items-center gap-3">
            <input type="checkbox" required className="size-5 shrink-0 accent-ink" />
            <span>
              I agree to the{' '}
              <Link className="font-semibold underline" to="/policies/terms" target="_blank">
                Terms of use
              </Link>
              . If I am under 18, my parent or guardian agrees too.
            </span>
          </label>
          <p className="text-muted">
            The{' '}
            <Link className="font-semibold underline" to="/policies/privacy" target="_blank">
              Privacy policy
            </Link>{' '}
            explains how we use your data.
          </p>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={signUp.isPending}>
          Create account
        </Button>
      </form>
      <p className="mt-6 text-body-sm">
        Already registered?{' '}
        <Link className="font-semibold underline" to={{ pathname: '/login', search: params.toString() }}>
          Log in
        </Link>
      </p>
    </AuthLayout>
  )
}
