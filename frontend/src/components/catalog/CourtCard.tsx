import type { CatalogCourt } from '../../types/models'

type CourtCardProps = {
  court: CatalogCourt
  onOpen: () => void
  selo?: string
}

export function CourtCard({ court, onOpen, selo }: CourtCardProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Ver detalhes de ${court.nome}`}
      className="group flex w-full flex-col overflow-hidden rounded-xl border border-surface-high bg-surface-lowest text-left shadow-ambient transition duration-150 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lift focus-visible:-translate-y-0.5"
    >
      <span className="relative block h-[160px] w-full overflow-hidden bg-surface-container">
        {court.fotoPrincipal ? (
          <img
            src={court.fotoPrincipal.url}
            alt={`Foto de ${court.nome}`}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <span className="grid h-full place-items-center text-[30px] text-outline" aria-hidden="true">
            ⌂
          </span>
        )}
        {selo ? (
          <span className="absolute left-3 top-3 rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-on-primary shadow-ambient">
            {selo}
          </span>
        ) : (
          !court.disponivel && (
            <span className="absolute left-3 top-3 rounded-full bg-inverse-surface/85 px-2.5 py-1 text-[11px] font-bold text-inverse-on-surface">
              Indisponível no horário
            </span>
          )
        )}
        {court.distanciaKm != null && (
          <span className="absolute right-3 top-3 rounded-full bg-surface-lowest/95 px-2.5 py-1 text-[11px] font-bold text-on-surface shadow-ambient">
            {court.distanciaKm.toFixed(1)} km
          </span>
        )}
      </span>

      <span className="flex flex-1 flex-col gap-3 p-4">
        <span className="block min-w-0">
          <strong className="block truncate text-[15px] font-semibold text-on-surface">
            {court.nome}
          </strong>
          <span className="mt-0.5 block truncate text-[13px] text-on-surface-variant">
            {court.bairro} · {court.cidade}
          </span>
        </span>

        <span className="flex flex-wrap gap-1.5">
          {court.esportes.length ? (
            court.esportes.map((esporte) => (
              <span
                key={esporte.id}
                className="rounded-full border border-primary/15 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-on-primary-container"
              >
                {esporte.nome}
              </span>
            ))
          ) : (
            <span className="text-[12px] text-on-surface-variant">Sem esportes cadastrados</span>
          )}
        </span>

        <span className="mt-auto flex items-center justify-between gap-2 border-t border-surface-high pt-3">
          <span className="text-[12px] font-medium text-on-surface-variant">por hora</span>
          <strong className="text-[16px] font-semibold text-primary">
            R$ {Number(court.precoHora).toFixed(2).replace('.', ',')}
            <small className="text-[12px] font-medium text-on-surface-variant">/h</small>
          </strong>
        </span>
      </span>
    </button>
  )
}
