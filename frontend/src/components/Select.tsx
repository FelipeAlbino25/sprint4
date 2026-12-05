import type { ComponentProps } from 'react'
import { cn } from '../lib/cn'

type SelectSize = 'md' | 'sm'

type SelectProps = ComponentProps<'select'> & {
  controlSize?: SelectSize
}

const base =
  'w-full rounded-lg border border-outline-variant bg-surface-lowest text-on-surface outline-none transition focus:border-primary focus:shadow-focus-primary disabled:cursor-not-allowed disabled:opacity-60 max-760:text-[16px]'

const sizes: Record<SelectSize, string> = {
  md: 'h-11 py-2 pl-3 pr-8 text-[14px]',
  sm: 'h-10 py-2 pl-2.5 pr-7 text-[13px]',
}

export function Select({ controlSize = 'md', className, ...props }: SelectProps) {
  return <select className={cn(base, sizes[controlSize], className)} {...props} />
}
