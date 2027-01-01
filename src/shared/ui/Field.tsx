import { useId, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cn } from '../lib/cn'
import { controlClasses } from './control-classes'

type Common = { label: string; hint?: string; error?: string }

function useField({ hint, error }: Omit<Common, 'label'>) {
  const id = useId()
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  return { id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined }
}

function Shell({ id, label, hint, error, children }: Common & { id: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-body-sm font-semibold">
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-body-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-body-sm font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

export function TextField({ label, hint, error, className, ...props }: Common & InputHTMLAttributes<HTMLInputElement>) {
  const field = useField({ hint, error })
  return (
    <Shell id={field.id} label={label} hint={hint} error={error}>
      <input {...props} {...field} className={cn(controlClasses, className)} />
    </Shell>
  )
}

export function TextAreaField({
  label,
  hint,
  error,
  className,
  ...props
}: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const field = useField({ hint, error })
  return (
    <Shell id={field.id} label={label} hint={hint} error={error}>
      <textarea rows={3} {...props} {...field} className={cn(controlClasses, 'py-2', className)} />
    </Shell>
  )
}

export function SelectField({
  label,
  hint,
  error,
  className,
  ...props
}: Common & SelectHTMLAttributes<HTMLSelectElement>) {
  const field = useField({ hint, error })
  return (
    <Shell id={field.id} label={label} hint={hint} error={error}>
      <select {...props} {...field} className={cn(controlClasses, className)} />
    </Shell>
  )
}
