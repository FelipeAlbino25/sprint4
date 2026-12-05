import type { ComponentProps } from 'react'
import { cn } from '../lib/cn'

type TextareaProps = ComponentProps<'textarea'>

const base =
  'min-h-[88px] w-full resize-y rounded-lg border border-outline-variant bg-surface-lowest px-3 py-2 text-[14px] text-on-surface outline-none transition placeholder:text-on-surface-variant focus:border-primary focus:shadow-focus-primary disabled:cursor-not-allowed disabled:opacity-60 max-760:text-[16px]'

export function Textarea({ className, ...props }: TextareaProps) {
  return <textarea className={cn(base, className)} {...props} />
}
