import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { Court, CourtForm, Photo, Sport } from '../../types/models'
import { Button } from '../../components/Button'
import { Field } from '../../components/Field'
import { IconButton } from '../../components/IconButton'
import { Input } from '../../components/Input'
import { Select } from '../../components/Select'
import { Textarea } from '../../components/Textarea'
import { CourtIcon } from '../../components/Sidebar'
import { AlertIcon, CloseIcon, PlusIcon, TrashIcon } from '../../components/Icons'
import { useModalBehavior } from '../../hooks/useModalBehavior'

const sectionClass = 'border-b border-surface-high py-5 last:border-b-0'
const sectionTitleClass =
  'mb-3 mt-0 font-display text-[16px] font-semibold leading-[24px] text-tertiary'

export function CourtFormDialog({
  editing,
  form,
  sports,
  busy,
  error,
  onUpdate,
  onToggleSport,
  onAddPhoto,
  onEditPhoto,
  onRemovePhoto,
  onSubmit,
  onClose,
}: {
  editing: Court | null
  form: CourtForm
  sports: Sport[]
  busy: boolean
  error: string | null
  onUpdate: <K extends keyof CourtForm>(key: K, value: CourtForm[K]) => void
  onToggleSport: (id: number) => void
  onAddPhoto: () => void
  onEditPhoto: (index: number, field: keyof Photo, value: string | number) => void
  onRemovePhoto: (index: number) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onClose: () => void
}) {
  const dialogRef = useRef<HTMLElement>(null)
  const formErrorRef = useRef<HTMLDivElement>(null)
  const [initialSnapshot] = useState(() => JSON.stringify(form))
  const dirty = JSON.stringify(form) !== initialSnapshot

  useModalBehavior(dialogRef, true, onClose, busy, 'input')
  useEffect(() => {
    if (error) formErrorRef.current?.focus()
  }, [error])

  return (
    <div
      className="fixed inset-0 z-[5] flex items-center justify-center bg-inverse-surface/50 p-6 backdrop-blur-[2px] max-500:p-3"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy && !dirty) onClose()
      }}
    >
      <section
        ref={dialogRef}
        aria-busy={busy}
        className="flex max-h-[min(90vh,900px)] w-[min(680px,100%)] flex-col overflow-hidden rounded-xl bg-surface-lowest shadow-modal max-500:max-h-[94vh]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="form-title"
      >
        <header className="flex items-center justify-between border-b border-surface-high px-6 pb-4 pt-5 max-500:px-4">
          <div>
            <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
              Cadastro de quadra
            </div>
            <h2 id="form-title" className="m-0 font-display text-headline-md text-on-surface">
              {editing ? 'Editar quadra' : 'Nova quadra'}
            </h2>
          </div>
          <IconButton label="Fechar" variant="plain" size="md" disabled={busy} onClick={onClose}>
            <CloseIcon className="h-5 w-5" />
          </IconButton>
        </header>

        <form className="flex min-h-0 flex-col" onSubmit={onSubmit}>
          <div className="overflow-y-auto px-6 pb-3 pt-1 max-500:px-4">
            {error && (
              <div
                ref={formErrorRef}
                tabIndex={-1}
                role="alert"
                className="mt-3 flex items-center gap-3 rounded-lg border border-error/20 bg-error-container px-4 py-3 text-[13px] font-medium text-on-error-container outline-none"
              >
                <AlertIcon className="h-4 w-4 flex-none" />
                <span>{error}</span>
              </div>
            )}

            <div className={sectionClass}>
              <h3 className={sectionTitleClass}>Informações básicas</h3>
              <div className="grid grid-cols-2 gap-4 max-500:grid-cols-1">
                <Field label="Nome da quadra" required className="col-span-2 max-500:col-span-1">
                  <Input required maxLength={100} value={form.nome} onChange={(e) => onUpdate('nome', e.target.value)} placeholder="Ex.: Arena Central — Quadra 1" />
                </Field>
                <Field label="Endereço" required className="col-span-2 max-500:col-span-1" hint="Informe rua e número para facilitar a localização da quadra.">
                  <Input required maxLength={200} value={form.endereco} onChange={(e) => onUpdate('endereco', e.target.value)} placeholder="Rua e número" />
                </Field>
                <Field label="Bairro" required>
                  <Input required maxLength={100} value={form.bairro} onChange={(e) => onUpdate('bairro', e.target.value)} placeholder="Ex.: Centro" />
                </Field>
                <Field label="Cidade" required>
                  <Input required maxLength={100} value={form.cidade} onChange={(e) => onUpdate('cidade', e.target.value)} placeholder="Ex.: São Paulo" />
                </Field>
                <Field label="Preço por hora (R$)" required>
                  <Input required type="text" inputMode="decimal" value={form.precoHora} onChange={(e) => onUpdate('precoHora', e.target.value)} placeholder="100,00" />
                </Field>
                <Field label="Modo de confirmação" hint="Automática confirma reservas na hora; Manual exige sua aprovação de cada solicitação.">
                  <Select value={form.modoConfirmacao} onChange={(e) => onUpdate('modoConfirmacao', e.target.value)}>
                    <option value="AUTOMATICA">Automática</option>
                    <option value="MANUAL">Manual</option>
                  </Select>
                </Field>
                <Field label="Regras de uso" required className="col-span-2 max-500:col-span-1">
                  <Textarea required maxLength={1000} rows={3} value={form.regrasUso} onChange={(e) => onUpdate('regrasUso', e.target.value)} placeholder="Descreva as regras para utilização da quadra" />
                </Field>
              </div>
            </div>

            <div className={sectionClass}>
              <h3 className={sectionTitleClass}>Esportes disponíveis</h3>
              {sports.length ? (
                <div className="flex flex-wrap gap-2">
                  {sports.map((sport) => (
                    <label
                      key={sport.id}
                      className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] font-medium transition ${
                        form.sportIds.includes(sport.id)
                          ? 'border-primary bg-primary/10 text-on-primary-container'
                          : 'border-outline-variant text-on-surface-variant hover:border-primary/40 hover:bg-primary/5'
                      }`}
                    >
                      <input className="accent-primary" type="checkbox" checked={form.sportIds.includes(sport.id)} onChange={() => onToggleSport(sport.id)} />
                      {sport.nome}
                    </label>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-surface-high bg-surface-low p-3 text-[13px] text-on-surface-variant">
                  O catálogo de esportes está vazio no momento.
                </div>
              )}
            </div>

            <div className={sectionClass}>
              <h3 className={sectionTitleClass}>Funcionamento e cancelamento</h3>
              <div className="grid grid-cols-2 gap-4 max-500:grid-cols-1">
                <Field label="Horário de funcionamento" className="col-span-2 max-500:col-span-1">
                  <Input value={form.funcionamento} onChange={(e) => onUpdate('funcionamento', e.target.value)} placeholder="Segunda a domingo, 08:00 às 22:00" />
                </Field>
                <Field label="Prazo de cancelamento (horas)" hint="Prazo e percentual devolvido ao praticante quando ele cancela.">
                  <Input type="number" min="0" value={form.cancelamentoHoras} onChange={(e) => onUpdate('cancelamentoHoras', e.target.value)} />
                </Field>
                <Field label="Reembolso (%)">
                  <Input type="number" min="0" max="100" value={form.cancelamentoPercentual} onChange={(e) => onUpdate('cancelamentoPercentual', e.target.value)} />
                </Field>
              </div>
            </div>

            <div className={sectionClass}>
              <div className="flex items-center justify-between">
                <h3 className={`${sectionTitleClass} mb-0`}>Fotos</h3>
                <Button variant="text" size="sm" className="px-2 py-1" onClick={onAddPhoto}>
                  <PlusIcon /> Adicionar foto por URL
                </Button>
              </div>
              {form.fotos.length > 0 && (
                <div className="mt-3 grid grid-cols-[40px_1fr_78px_90px_44px] items-center gap-2 text-[11px] font-bold uppercase tracking-[0.06em] text-on-surface-variant max-500:grid-cols-[32px_1fr_64px_72px_44px]">
                  <span aria-hidden="true" />
                  <span>URL</span>
                  <span>Formato</span>
                  <span>Tamanho (MB)</span>
                  <span className="sr-only">Remover</span>
                </div>
              )}
              {form.fotos.map((photo, index) => (
                <div
                  key={index}
                  className="mt-2 grid grid-cols-[40px_1fr_78px_90px_44px] items-center gap-2 max-500:grid-cols-[32px_1fr_64px_72px_44px]"
                >
                  <span className="grid h-9 w-9 place-items-center overflow-hidden rounded bg-surface-container-high">
                    {photo.url ? (
                      <img
                        key={photo.url}
                        src={photo.url}
                        alt=""
                        className="h-full w-full object-cover"
                        onError={(event) => {
                          event.currentTarget.style.display = 'none'
                        }}
                      />
                    ) : (
                      <CourtIcon className="h-4 w-4 text-on-surface-variant" />
                    )}
                  </span>
                  <Input controlSize="sm" aria-label={`URL da foto ${index + 1}`} placeholder="https://…" value={photo.url} onChange={(e) => onEditPhoto(index, 'url', e.target.value)} />
                  <Select controlSize="sm" aria-label={`Formato da foto ${index + 1}`} value={photo.formato} onChange={(e) => onEditPhoto(index, 'formato', e.target.value)}>
                    <option>JPG</option>
                    <option>PNG</option>
                  </Select>
                  <Input controlSize="sm" aria-label={`Tamanho em MB da foto ${index + 1}`} type="number" min="0" max="5" step="0.1" placeholder="MB" value={photo.tamanhoBytes ? (photo.tamanhoBytes / 1048576).toFixed(2) : ''} onChange={(e) => onEditPhoto(index, 'tamanhoBytes', Math.round(Number(e.target.value) * 1048576))} />
                  <IconButton label={`Remover foto ${index + 1}`} variant="dangerPlain" size="md" onClick={() => onRemovePhoto(index)}>
                    <TrashIcon className="h-4 w-4" />
                  </IconButton>
                </div>
              ))}
              <small className="mt-2 block text-[12px] text-on-surface-variant">
                JPG ou PNG, até 5 MB por imagem. Cole o link público da imagem.
              </small>
            </div>
          </div>

          <footer className="flex items-center justify-between gap-3 border-t border-surface-high bg-surface-low px-6 py-4 max-500:px-4">
            <span className="text-[12px] text-on-surface-variant">
              <b className="text-error">*</b> Campos obrigatórios
            </span>
            <div className="flex gap-2">
              <Button variant="subtle" className="max-500:px-3 max-500:text-[13px]" disabled={busy} onClick={onClose}>
                Cancelar
              </Button>
              <Button type="submit" className="max-500:px-3 max-500:text-[13px]" disabled={busy}>
                {busy ? 'Salvando…' : editing ? 'Salvar alterações' : 'Cadastrar quadra'}
              </Button>
            </div>
          </footer>
        </form>
      </section>
    </div>
  )
}
