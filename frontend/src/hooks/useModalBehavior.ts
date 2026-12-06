import { useEffect, useRef, type RefObject } from 'react'

const focusableSelector =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function useModalBehavior(
  ref: RefObject<HTMLElement | null>,
  open: boolean,
  onClose: () => void,
  closeDisabled = false,
  initialFocusSelector?: string,
) {
  const onCloseRef = useRef(onClose)
  const closeDisabledRef = useRef(closeDisabled)

  useEffect(() => {
    onCloseRef.current = onClose
    closeDisabledRef.current = closeDisabled
  })

  useEffect(() => {
    if (!open) return
    const focoAnterior = document.activeElement as HTMLElement | null
    const inerts: { elemento: HTMLElement; anterior: boolean }[] = []
    let no: HTMLElement | null = ref.current
    while (no?.parentElement) {
      for (const irmao of Array.from(no.parentElement.children)) {
        if (irmao === no || !(irmao instanceof HTMLElement)) continue
        inerts.push({ elemento: irmao, anterior: irmao.inert })
        irmao.inert = true
      }
      no = no.parentElement
      if (no === document.body) break
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !closeDisabledRef.current) {
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const focaveis = ref.current?.querySelectorAll<HTMLElement>(focusableSelector)
      if (!focaveis?.length) return
      const primeiro = focaveis[0]
      const ultimo = focaveis[focaveis.length - 1]
      if (event.shiftKey && document.activeElement === primeiro) {
        event.preventDefault()
        ultimo.focus()
      } else if (!event.shiftKey && document.activeElement === ultimo) {
        event.preventDefault()
        primeiro.focus()
      }
    }
    document.addEventListener('keydown', handleKey)
    document.body.style.overflow = 'hidden'
    if (!ref.current?.contains(document.activeElement)) {
      const alvo = initialFocusSelector
        ? ref.current?.querySelector<HTMLElement>(initialFocusSelector)
        : null
      ;(alvo ?? ref.current?.querySelector<HTMLElement>(focusableSelector))?.focus()
    }
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = ''
      inerts.forEach(({ elemento, anterior }) => {
        elemento.inert = anterior
      })
      focoAnterior?.focus?.()
    }
  }, [open, ref, initialFocusSelector])
}
