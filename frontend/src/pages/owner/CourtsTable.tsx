import type { ReactNode } from 'react'
import type { Court } from '../../types/models'
import { Button } from '../../components/Button'
import { IconButton } from '../../components/IconButton'
import { CourtIcon } from '../../components/Sidebar'
import { PauseIcon, PencilIcon, PlayIcon, TrashIcon } from '../../components/Icons'
import { formatCurrency } from '../../lib/format'
import { statusMeta } from './courts'

const tdClass =
  'h-[72px] border-t border-surface-high px-4 text-[14px] text-on-surface-variant first:pl-6 last:pr-6 max-760:px-3'
const thClass =
  'h-11 px-4 text-[11px] font-bold uppercase tracking-[0.08em] text-on-surface-variant first:pl-6 last:pr-6 max-760:px-3'

export type CourtActionHandlers = {
  onEdit: (court: Court) => void
  onDeactivate: (court: Court) => void
  onReactivate: (court: Court) => void
  onRemove: (court: Court) => void
}

function StatusBadge({ status }: { status: string }) {
  const meta = statusMeta[status]
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${
        meta?.className ?? 'bg-surface-container-high text-on-surface-variant'
      }`}
    >
      <i className="h-1.5 w-1.5 rounded-full bg-current" />
      {meta?.label ?? status}
    </span>
  )
}

function SportsChips({ court, emptyLabel }: { court: Court; emptyLabel: string }) {
  if (!court.esportes.length) {
    return <span className="text-on-surface-variant">{emptyLabel}</span>
  }
  return (
    <>
      {court.esportes.map(({ esporte }) => (
        <span
          key={esporte.id}
          className="rounded-full border border-primary/15 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-on-primary-container"
        >
          {esporte.nome}
        </span>
      ))}
    </>
  )
}

function CourtIconActions({
  court,
  onEdit,
  onDeactivate,
  onReactivate,
  onRemove,
}: { court: Court } & CourtActionHandlers) {
  return (
    <div className="flex justify-end gap-1">
      <IconButton label={`Editar ${court.nome}`} title="Editar" variant="ghost" size="md" onClick={() => onEdit(court)}>
        <PencilIcon />
      </IconButton>
      {court.status === 'ATIVA' && (
        <IconButton label={`Inativar ${court.nome}`} title="Inativar e retirar do catálogo" variant="ghost" size="md" onClick={() => onDeactivate(court)}>
          <PauseIcon />
        </IconButton>
      )}
      {court.status === 'INATIVA' && (
        <IconButton label={`Reativar ${court.nome}`} title="Reativar e devolver ao catálogo" variant="ghost" size="md" className="text-primary" onClick={() => onReactivate(court)}>
          <PlayIcon />
        </IconButton>
      )}
      <IconButton label={`Excluir ${court.nome}`} title="Excluir" variant="danger" size="md" onClick={() => onRemove(court)}>
        <TrashIcon />
      </IconButton>
    </div>
  )
}

function CourtCardActions({
  court,
  onEdit,
  onDeactivate,
  onReactivate,
  onRemove,
}: { court: Court } & CourtActionHandlers) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button size="md" variant="subtle" className="flex-1" onClick={() => onEdit(court)}>
        <PencilIcon className="h-4 w-4" /> Editar
      </Button>
      {court.status === 'ATIVA' && (
        <Button size="md" variant="subtle" className="flex-1" onClick={() => onDeactivate(court)}>
          <PauseIcon className="h-4 w-4" /> Inativar
        </Button>
      )}
      {court.status === 'INATIVA' && (
        <Button size="md" variant="subtle" className="flex-1" onClick={() => onReactivate(court)}>
          <PlayIcon className="h-4 w-4" /> Reativar
        </Button>
      )}
      <Button size="md" variant="dangerSolid" className="flex-1" onClick={() => onRemove(court)}>
        <TrashIcon className="h-4 w-4" /> Excluir
      </Button>
    </div>
  )
}

function CourtTableRow({ court, ...handlers }: { court: Court } & CourtActionHandlers) {
  return (
    <tr className="transition hover:bg-surface-low">
      <td className={tdClass}>
        <div className="flex min-w-[240px] items-center gap-3 max-760:min-w-[200px]">
          <div className="grid h-11 w-11 flex-none place-items-center rounded-lg bg-primary/10 text-primary">
            <CourtIcon className="h-5 w-5" />
          </div>
          <div className="grid min-w-0 gap-0.5">
            <strong className="truncate text-[14px] font-semibold text-on-surface">{court.nome}</strong>
            <span className="max-w-[280px] truncate text-[13px] text-on-surface-variant max-760:max-w-[180px]">
              {court.endereco}
            </span>
          </div>
        </div>
      </td>
      <td className={tdClass}>
        <div className="flex min-w-[100px] flex-wrap gap-1.5">
          <SportsChips court={court} emptyLabel="—" />
        </div>
      </td>
      <td className={tdClass}>
        <strong className="whitespace-nowrap text-[14px] font-semibold text-on-surface">
          {formatCurrency(court.precoHora)}
        </strong>
      </td>
      <td className={tdClass}>
        <StatusBadge status={court.status} />
      </td>
      <td className={tdClass}>
        <CourtIconActions court={court} {...handlers} />
      </td>
    </tr>
  )
}

function CourtCard({ court, ...handlers }: { court: Court } & CourtActionHandlers) {
  return (
    <li className="grid gap-3 border-t border-surface-high px-4 py-4 first:border-t-0">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-10 w-10 flex-none place-items-center rounded-lg bg-primary/10 text-primary">
            <CourtIcon className="h-5 w-5" />
          </div>
          <div className="grid min-w-0 gap-0.5">
            <strong className="truncate text-[14px] font-semibold text-on-surface">{court.nome}</strong>
            <span className="truncate text-[12px] text-on-surface-variant">{court.endereco}</span>
          </div>
        </div>
        <span className="flex-none">
          <StatusBadge status={court.status} />
        </span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-on-surface-variant">
        <div className="flex flex-wrap gap-1.5">
          <SportsChips court={court} emptyLabel="Sem esportes" />
        </div>
        <strong className="whitespace-nowrap text-[14px] text-on-surface">
          {formatCurrency(court.precoHora)}
        </strong>
      </div>
      <CourtCardActions court={court} {...handlers} />
    </li>
  )
}

export function CourtsList({
  courts,
  loading,
  empty,
  ...handlers
}: { courts: Court[]; loading: boolean; empty: ReactNode } & CourtActionHandlers) {
  return (
    <>
      <div className="overflow-x-auto max-760:hidden" aria-busy={loading}>
        <table className="w-full border-collapse text-left">
          <thead className="bg-surface-low">
            <tr>
              <th scope="col" className={thClass}>Quadra</th>
              <th scope="col" className={thClass}>Esportes</th>
              <th scope="col" className={thClass}>Preço / hora</th>
              <th scope="col" className={thClass}>Status</th>
              <th scope="col" className={`${thClass} text-right`}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="h-[200px] border-t border-surface-high px-6 py-6 text-center text-[14px] text-on-surface-variant">
                  Carregando quadras…
                </td>
              </tr>
            ) : courts.length === 0 ? (
              <tr>
                <td colSpan={5} className="h-[200px] border-t border-surface-high px-6 py-6 text-center">
                  {empty}
                </td>
              </tr>
            ) : (
              courts.map((court) => <CourtTableRow key={court.id} court={court} {...handlers} />)
            )}
          </tbody>
        </table>
      </div>
      <ul className="m-0 hidden list-none p-0 max-760:block">
        {loading ? (
          <li className="grid h-[160px] place-items-center px-6 text-[14px] text-on-surface-variant">
            Carregando quadras…
          </li>
        ) : courts.length === 0 ? (
          <li className="border-t border-surface-high px-6 py-10 text-center">{empty}</li>
        ) : (
          courts.map((court) => <CourtCard key={court.id} court={court} {...handlers} />)
        )}
      </ul>
    </>
  )
}
