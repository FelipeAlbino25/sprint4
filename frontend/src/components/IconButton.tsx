import type { ComponentProps } from 'react'
import { cn } from '../lib/cn'

type IconButtonVariant = 'ghost' | 'plain' | 'danger' | 'dangerPlain'
type IconButtonSize = 'xs' | 'sm' | 'md'

type IconButtonProps = ComponentProps<'button'> & {
  label: string
  variant?: IconButtonVariant
  size?: IconButtonSize
}

const base = 'grid place-items-center rounded-lg transition'

const variants: Record<IconButtonVariant, string> = {
  ghost:
    'border border-transparent bg-transparent text-on-surface-variant hover:border-surface-high hover:bg-surface-container',
  plain: 'border-0 bg-transparent text-on-surface-variant hover:bg-surface-container',
  danger:
    'border border-transparent bg-transparent text-on-surface-variant hover:border-error/20 hover:bg-error-container hover:text-on-error-container',
  dangerPlain: 'border-0 bg-transparent text-error hover:bg-error-container',
}

const sizes: Record<IconButtonSize, string> = {
  xs: 'h-9 w-9 text-[18px]',
  sm: 'h-10 w-10 text-[16px]',
  md: 'h-11 w-11 text-[18px]',
}

export function IconButton({
  label,
  variant = 'ghost',
  size = 'sm',
  type = 'button',
  className,
  title,
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={title ?? label}
      className={cn(base, variants[variant], sizes[size], className)}
      {...props}
    />
  )
}
