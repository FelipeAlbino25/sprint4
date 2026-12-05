import { Button } from '../Button'
import { Field } from '../Field'
import { Input } from '../Input'
import { Select } from '../Select'
import type { CatalogFilters as Filters, Coordinates, Sport } from '../../types/models'

type CatalogFiltersProps = {
  filters: Filters
  sports: Sport[]
  coords: Coordinates | null
  geoError: string | null
  geoLoading: boolean
  onChange: <K extends keyof Filters>(key: K, value: Filters[K]) => void
  onClear: () => void
  onUseLocation: () => void
  onSearch: () => void
}

const raios = ['5', '10', '25', '50', '100']
const horarios = Array.from({ length: 14 }, (_, indice) =>
  `${String(indice + 8).padStart(2, '0')}:00`,
)

const rotulosOrdenacao: Record<string, string> = {
  distancia: 'Mais perto',
  preco: 'Menor preço',
}

function proximoHorario(horario: string) {
  return `${String(Number(horario.slice(0, 2)) + 1).padStart(2, '0')}:00`
}

function formatarData(data: string) {
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano}`
}

const segmento =
  'flex min-w-0 flex-col gap-0.5 rounded-full px-4 py-2 transition hover:bg-surface-low focus-within:bg-surface-low'
const rotulo = 'text-[10px] font-bold uppercase tracking-[0.12em] text-tertiary'
const controle =
  'w-full min-w-0 border-0 bg-transparent p-0 text-[14px] text-on-surface outline-none placeholder:text-on-surface-variant disabled:cursor-not-allowed disabled:opacity-50 max-760:text-[16px]'

function PinIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 21s-6.5-5.6-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21Z" />
      <circle cx="12" cy="10.5" r="2.3" />
    </svg>
  )
}

export function CatalogFilters({
  filters,
  sports,
  coords,
  geoError,
  geoLoading,
  onChange,
  onClear,
  onUseLocation,
  onSearch,
}: CatalogFiltersProps) {
  function alterarData(data: string) {
    onChange('data', data)
    if (!data) {
      onChange('horaInicio', '')
      onChange('horaFim', '')
    }
  }

  function alterarHorario(horario: string) {
    onChange('horaInicio', horario)
    onChange('horaFim', horario ? proximoHorario(horario) : '')
  }

  const filtrosAvancadosAtivos = [
    filters.esporteId,
    filters.precoMin,
    filters.precoMax,
    filters.ordenar,
    coords ? filters.raioKm : '',
  ].filter(Boolean).length

  const precoInvalido =
    filters.precoMin !== '' &&
    filters.precoMax !== '' &&
    Number(filters.precoMin) > Number(filters.precoMax)

  const esporteSelecionado = sports.find(
    (sport) => String(sport.id) === filters.esporteId,
  )

  const chips: { id: string; label: string; onRemove: () => void }[] = []
  if (filters.cidade) {
    chips.push({
      id: 'cidade',
      label: `Local: ${filters.cidade}`,
      onRemove: () => onChange('cidade', ''),
    })
  }
  if (filters.data) {
    chips.push({
      id: 'data',
      label: `Data: ${formatarData(filters.data)}`,
      onRemove: () => {
        onChange('data', '')
        onChange('horaInicio', '')
        onChange('horaFim', '')
      },
    })
  }
  if (filters.horaInicio) {
    chips.push({
      id: 'horario',
      label: `Horário: ${filters.horaInicio}–${filters.horaFim}`,
      onRemove: () => {
        onChange('horaInicio', '')
        onChange('horaFim', '')
      },
    })
  }
  if (esporteSelecionado) {
    chips.push({
      id: 'esporte',
      label: `Esporte: ${esporteSelecionado.nome}`,
      onRemove: () => onChange('esporteId', ''),
    })
  }
  if (filters.precoMin) {
    chips.push({
      id: 'precoMin',
      label: `Mín: R$ ${filters.precoMin}`,
      onRemove: () => onChange('precoMin', ''),
    })
  }
  if (filters.precoMax) {
    chips.push({
      id: 'precoMax',
      label: `Máx: R$ ${filters.precoMax}`,
      onRemove: () => onChange('precoMax', ''),
    })
  }
  if (filters.ordenar) {
    chips.push({
      id: 'ordenar',
      label: `Ordem: ${rotulosOrdenacao[filters.ordenar] ?? filters.ordenar}`,
      onRemove: () => onChange('ordenar', ''),
    })
  }
  if (coords && filters.raioKm) {
    chips.push({
      id: 'raio',
      label: `Raio: ${filters.raioKm} km`,
      onRemove: () => onChange('raioKm', ''),
    })
  }

  return (
    <>
      <section
        aria-label="Busca e filtros do catálogo"
        className="relative overflow-hidden rounded-xl border border-surface-high shadow-ambient"
      >
        <img
          src="/courts/hero.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-primary-deep/95 via-primary-deep/75 to-primary-deep/25"
        />

        <div className="relative px-8 pb-8 pt-10 max-760:px-4 max-760:pb-5 max-760:pt-8">
          <h1 className="m-0 max-w-[560px] font-display text-[40px] font-bold leading-[1.08] tracking-[-0.02em] max-760:text-[30px] max-500:text-[26px]">
            <span className="text-white">Eleve sua performance</span>{' '}
            <span className="text-primary-container">Sempre</span>
          </h1>

          <form
            onSubmit={(event) => {
              event.preventDefault()
              onSearch()
            }}
            className="mt-6 flex flex-col gap-2 rounded-2xl bg-surface-lowest p-2 shadow-modal max-760:mt-5 md:flex-row md:items-center md:rounded-full"
          >
            <div className="flex min-w-0 flex-1 items-center gap-1 rounded-full px-4 py-2 transition hover:bg-surface-low focus-within:bg-surface-low">
              <label className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className={rotulo}>Local</span>
                <input
                  className={controle}
                  value={filters.cidade}
                  onChange={(event) => onChange('cidade', event.target.value)}
                  placeholder="Cidade ou bairro"
                  aria-label="Local: cidade ou bairro"
                />
              </label>
              <button
                type="button"
                onClick={onUseLocation}
                disabled={geoLoading}
                aria-label="Usar minha localização"
                title={coords ? 'Localização ativa' : 'Usar minha localização'}
                className={`grid h-9 w-9 flex-none place-items-center rounded-full transition disabled:cursor-wait ${
                  coords
                    ? 'bg-primary/10 text-primary'
                    : 'text-outline hover:bg-primary/10 hover:text-primary'
                }`}
              >
                <PinIcon />
              </button>
            </div>

            <span className="hidden h-8 w-px flex-none bg-surface-high md:block" aria-hidden="true" />

            <label className={`${segmento} md:w-[170px] md:flex-none`}>
              <span className={rotulo}>Data</span>
              <input
                type="date"
                className={controle}
                value={filters.data}
                onChange={(event) => alterarData(event.target.value)}
                aria-label="Data da reserva"
              />
            </label>

            <span className="hidden h-8 w-px flex-none bg-surface-high md:block" aria-hidden="true" />

            <label className={`${segmento} md:w-[170px] md:flex-none`}>
              <span className={rotulo}>Horário</span>
              <select
                className={controle}
                value={filters.horaInicio}
                onChange={(event) => alterarHorario(event.target.value)}
                disabled={!filters.data}
                aria-label="Horário desejado"
              >
                <option value="">Qualquer horário</option>
                {horarios.map((horario) => (
                  <option key={horario} value={horario}>
                    {horario} – {proximoHorario(horario)}
                  </option>
                ))}
              </select>
            </label>

            <Button type="submit" className="h-11 flex-none rounded-full px-6 max-760:w-full">
              Ver resultados
            </Button>
          </form>

          {geoError && (
            <p className="mt-2 text-[12px] font-medium text-primary-container" role="status">
              {geoError}
            </p>
          )}
        </div>
      </section>

      <details className="group mt-4 rounded-xl border border-surface-high bg-surface-lowest px-5 py-3 shadow-ambient max-760:px-4">
        <summary className="flex cursor-pointer select-none list-none items-center justify-between gap-3 text-[13px] font-semibold text-tertiary [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2">
            Mais filtros
            {filtrosAvancadosAtivos > 0 && (
              <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold leading-4 text-on-primary">
                {filtrosAvancadosAtivos}
              </span>
            )}
          </span>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4 flex-none transition-transform group-open:rotate-180"
            aria-hidden="true"
            focusable="false"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </summary>
        <div className="mt-4 grid grid-cols-4 gap-4 max-1050:grid-cols-2 max-500:grid-cols-1">
          <Field label="Esporte">
            <Select
              value={filters.esporteId}
              onChange={(event) => onChange('esporteId', event.target.value)}
            >
              <option value="">Todos</option>
              {sports.map((sport) => (
                <option key={sport.id} value={sport.id}>
                  {sport.nome}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Preço mínimo (R$)">
            <Input
              type="number"
              min="0"
              inputMode="decimal"
              value={filters.precoMin}
              onChange={(event) =>
                onChange('precoMin', event.target.value.replace(/^-+/, ''))
              }
              placeholder="0"
              aria-invalid={precoInvalido || undefined}
              className={precoInvalido ? 'border-error focus:border-error' : undefined}
            />
          </Field>
          <Field
            label="Preço máximo (R$)"
            hint={
              precoInvalido ? (
                <span className="text-error">
                  O preço mínimo não pode ser maior que o máximo.
                </span>
              ) : undefined
            }
          >
            <Input
              type="number"
              min="0"
              inputMode="decimal"
              value={filters.precoMax}
              onChange={(event) =>
                onChange('precoMax', event.target.value.replace(/^-+/, ''))
              }
              placeholder="Sem limite"
              aria-invalid={precoInvalido || undefined}
              className={precoInvalido ? 'border-error focus:border-error' : undefined}
            />
          </Field>
          <Field label="Ordenar por">
            <Select
              value={filters.ordenar}
              onChange={(event) =>
                onChange('ordenar', event.target.value as Filters['ordenar'])
              }
            >
              <option value="">Relevância</option>
              <option value="distancia">Distância</option>
              <option value="preco">Menor preço</option>
              <option value="avaliacao" disabled>
                Melhor avaliação (em breve)
              </option>
            </Select>
          </Field>
          {coords && (
            <Field label="Raio de distância">
              <Select
                value={filters.raioKm}
                onChange={(event) => onChange('raioKm', event.target.value)}
              >
                <option value="">Sem limite</option>
                {raios.map((raio) => (
                  <option key={raio} value={raio}>
                    {raio} km
                  </option>
                ))}
              </Select>
            </Field>
          )}
        </div>
        <div className="mt-3 flex items-center justify-between gap-3">
          <small className="text-[12px] text-on-surface-variant">
            {coords
              ? 'Distância calculada a partir da sua localização.'
              : 'Permita o acesso à localização ou informe a cidade manualmente.'}
          </small>
        </div>
      </details>

      {chips.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {chips.map((chip) => (
            <span
              key={chip.id}
              className="inline-flex items-center gap-1 rounded-full border border-surface-high bg-surface-lowest py-1 pl-3 pr-1 text-[12px] font-medium text-on-surface-variant shadow-ambient"
            >
              {chip.label}
              <button
                type="button"
                onClick={chip.onRemove}
                aria-label={`Remover filtro: ${chip.label}`}
                className="grid h-5 w-5 place-items-center rounded-full text-outline transition hover:bg-surface-container hover:text-on-surface"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="h-3 w-3"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={onClear}
            className="text-[12px] font-semibold text-tertiary underline-offset-2 transition hover:text-on-surface hover:underline"
          >
            Limpar filtros
          </button>
        </div>
      )}
    </>
  )
}
