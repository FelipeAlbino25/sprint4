import type { ComponentProps } from 'react'
import { cn } from '../lib/cn'

type ButtonVariant = 'primary' | 'subtle' | 'ghost' | 'text' | 'danger' | 'dangerSolid'
type ButtonSize = 'sm' | 'md' | 'lg'

type ButtonProps = ComponentProps<'button'> & {
  variant?: ButtonVariant
  size?: ButtonSize
}

const base =
  'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition duration-150 disabled:cursor-wait disabled:opacity-[0.6]'

const variants: Record<ButtonVariant, string> = {
  primary:
    'border border-transparent bg-primary text-on-primary shadow-ambient hover:-translate-y-0.5 hover:bg-on-primary-container hover:shadow-lift disabled:translate-y-0',
  subtle:
    'border border-outline-variant bg-surface-lowest text-tertiary hover:border-primary hover:bg-primary/5 hover:text-primary',
  ghost:
    'border border-transparent bg-transparent text-on-surface-variant hover:border-surface-high hover:bg-surface-container',
  text: 'border-0 bg-transparent text-primary hover:bg-primary/10',
  danger: 'border border-transparent bg-transparent text-error hover:bg-error-container',
  dangerSolid:
    'border border-transparent bg-error text-on-error shadow-ambient hover:-translate-y-0.5 hover:opacity-95 hover:shadow-lift disabled:translate-y-0',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'min-h-[40px] px-4 text-[13px]',
  md: 'min-h-[44px] px-5 text-[14px]',
  lg: 'min-h-[48px] px-5 text-[15px]',
}

export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(base, variants[variant], sizes[size], className)}
      {...props}
    />
  )
}
