import type { ComponentProps } from 'react'
import { cn } from '../lib/cn'

type InputSize = 'md' | 'sm'

type InputProps = ComponentProps<'input'> & {
  controlSize?: InputSize
}

const base =
  'w-full rounded-lg border border-outline-variant bg-surface-lowest text-on-surface outline-none transition placeholder:text-on-surface-variant focus:border-primary focus:shadow-focus-primary disabled:cursor-not-allowed disabled:opacity-60 max-760:text-[16px]'

const sizes: Record<InputSize, string> = {
  md: 'h-11 px-3 py-2 text-[14px]',
  sm: 'h-10 px-2.5 py-2 text-[13px]',
}

export function Input({ controlSize = 'md', className, ...props }: InputProps) {
  return <input className={cn(base, sizes[controlSize], className)} {...props} />
}
