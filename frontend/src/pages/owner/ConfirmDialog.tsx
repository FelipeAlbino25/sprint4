import { useRef } from 'react'
import { Button } from '../../components/Button'
import { IconButton } from '../../components/IconButton'
import { CloseIcon } from '../../components/Icons'
import { useModalBehavior } from '../../hooks/useModalBehavior'

export type ConfirmAction = {
  title: string
  message: string
  confirmLabel: string
  tone: 'danger' | 'neutral'
  onConfirm: () => Promise<void>
}

export function ConfirmDialog({
  action,
  busy,
  onCancel,
  onConfirm,
}: {
  action: ConfirmAction
  busy: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  const dialogRef = useRef<HTMLElement>(null)
  useModalBehavior(dialogRef, true, onCancel, busy, '[data-autofocus]')

  return (
    <div
      className="fixed inset-0 z-[40] flex items-center justify-center bg-inverse-surface/50 p-6 backdrop-blur-[2px] max-500:p-3"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel()
      }}
    >
      <section
        ref={dialogRef}
        className="flex w-[min(480px,100%)] flex-col overflow-hidden rounded-xl bg-surface-lowest shadow-modal"
        role="dialog"
        aria-modal="true"
        aria-busy={busy}
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
      >
        <header className="flex items-center justify-between border-b border-surface-high px-6 pb-4 pt-5 max-500:px-4">
          <h2 id="confirm-title" className="m-0 font-display text-headline-md text-on-surface">
            {action.title}
          </h2>
          <IconButton label="Fechar" variant="plain" size="md" disabled={busy} onClick={onCancel}>
            <CloseIcon className="h-5 w-5" />
          </IconButton>
        </header>
        <p id="confirm-message" className="m-0 px-6 py-5 text-[14px] leading-[22px] text-on-surface-variant max-500:px-4">
          {action.message}
        </p>
        <footer className="flex justify-end gap-2 border-t border-surface-high bg-surface-low px-6 py-4 max-500:px-4">
          <Button variant="subtle" data-autofocus disabled={busy} onClick={onCancel}>
            Cancelar
          </Button>
          <Button
            variant={action.tone === 'danger' ? 'dangerSolid' : 'primary'}
            disabled={busy}
            onClick={onConfirm}
          >
            {busy ? 'Processando…' : action.confirmLabel}
          </Button>
        </footer>
      </section>
    </div>
  )
}
