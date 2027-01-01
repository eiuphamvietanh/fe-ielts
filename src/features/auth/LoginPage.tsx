import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { ApiError, errorMessage, isStatus } from '../../shared/api/client'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { TextField } from '../../shared/ui/Field'
import { AuthLayout } from './AuthLayout'
import { safeNext, useLogin, useMe } from './session'

export function LoginPage() {
  const me = useMe()
  const login = useLogin()
  const [params] = useSearchParams()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')

  useEffect(() => {
    document.title = 'Log in | Shark IELTS'
  }, [])

  // Also runs right after a successful login.
  if (me.data) return <Navigate to={safeNext(params.get('next'))} replace />

  function submit(event: FormEvent) {
    event.preventDefault()
    login.mutate({ identifier, password })
  }

  const fieldErrors = login.error instanceof ApiError ? login.error.fieldErrors : {}
  const message = isStatus(login.error, 401)
    ? 'Wrong login or password, or this account is not active.'
    : login.error && errorMessage(login.error)

  return (
    <AuthLayout title="Log in">
      <form onSubmit={submit} className="space-y-5">
        {message && <Alert>{message}</Alert>}
        <TextField
          label="Email or username"
          autoComplete="username"
          autoCapitalize="none"
          required
          maxLength={100}
          value={identifier}
          error={fieldErrors.identifier}
          onChange={(e) => setIdentifier(e.target.value)}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          maxLength={72}
          value={password}
          error={fieldErrors.password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Button type="submit" size="lg" className="w-full" loading={login.isPending}>
          Log in
        </Button>
      </form>
      <p className="mt-6 text-body-sm">
        New here?{' '}
        <Link className="font-semibold underline" to={{ pathname: '/register', search: params.toString() }}>
          Create an account
        </Link>
      </p>
    </AuthLayout>
  )
}
