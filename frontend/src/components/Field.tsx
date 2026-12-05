import type { ReactNode } from 'react'
import { cn } from '../lib/cn'

type FieldProps = {
  label: ReactNode
  required?: boolean
  hint?: ReactNode
  className?: string
  children: ReactNode
}

export function Field({ label, required, hint, className, children }: FieldProps) {
  return (
    <label className={cn('flex flex-col gap-1.5 text-[13px] text-on-surface-variant', className)}>
      <span className="font-semibold text-tertiary">
        {label}
        {required && <b className="text-error"> *</b>}
      </span>
      {children}
      {hint && <small className="text-[12px] text-on-surface-variant">{hint}</small>}
    </label>
  )
}
