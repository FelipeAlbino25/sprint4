import { useMemo, useState } from 'react'
import { ApiError, request } from '../../lib/api'
import { formatCurrency } from '../../lib/format'
import type {
  ConflitoReservaDetalhes,
  CourtDetail,
  CriacaoReservaResponse,
} from '../../types/models'
import { Button } from '../Button'
import { Field } from '../Field'
import { Input } from '../Input'

type BookingPanelProps = {
  court: CourtDetail
  data: string
  onDataChange: (data: string) => void
  praticanteId: number
  onClose: () => void
  onReload: () => void
}

type Etapa = 'selecao' | 'resumo' | 'sucesso'

const motivoLabel: Record<string, string> = {
  PASSADO: 'horário já passou',
  OCUPADO: 'horário ocupado',
  BLOQUEIO_TEMPORARIO: 'aguardando pagamento',
}

function minutos(hora: string) {
  const [h, m] = hora.split(':').map(Number)
  return h * 60 + m
}

function horaDe(minutosTotais: number) {
  const h = Math.floor(minutosTotais / 60) % 24
  const m = minutosTotais % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

function hojeIso() {
  const agora = new Date()
  return `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`
}

function somarDias(data: string, dias: number) {
  const [ano, mes, dia] = data.split('-').map(Number)
  const resultado = new Date(ano, mes - 1, dia + dias)
  return `${resultado.getFullYear()}-${String(resultado.getMonth() + 1).padStart(2, '0')}-${String(resultado.getDate()).padStart(2, '0')}`
}

function formatarData(data: string) {
  const [ano, mes, dia] = data.split('-').map(Number)
  if (!ano || !mes || !dia) return data
  return new Date(ano, mes - 1, dia).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  })
}

export function BookingPanel({
  court,
  data,
  onDataChange,
  praticanteId,
  onClose,
  onReload,
}: BookingPanelProps) {
  const [esporteId, setEsporteId] = useState<number | null>(null)
  const [selecionados, setSelecionados] = useState<string[]>([])
  const [etapa, setEtapa] = useState<Etapa>('selecao')
  const [busy, setBusy] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [alternativas, setAlternativas] = useState<
    ConflitoReservaDetalhes['alternativas']
  >([])
  const [criada, setCriada] = useState<CriacaoReservaResponse | null>(null)

  const selecionadosValidos = useMemo(
    () =>
      selecionados.filter(
        (hora) => court.horarios.find((slot) => slot.hora === hora)?.disponivel,
      ),
    [court.horarios, selecionados],
  )

  const esporteSelecionado = court.esportes.find(
    (esporte) => esporte.id === esporteId,
  )
  const horas = selecionadosValidos.length
  const inicio = selecionadosValidos[0]
  const fim = inicio ? horaDe(minutos(selecionadosValidos[horas - 1]) + 60) : ''
  const valorTotal = horas * Number(court.precoHora)
  const hoje = hojeIso()
  const semDisponiveis =
    court.horarios.length > 0 && court.horarios.every((slot) => !slot.disponivel)
  const todosPassados =
    court.horarios.length > 0 &&
    court.horarios.every((slot) => slot.motivo === 'PASSADO')

  function alternarHorario(hora: string, disponivel: boolean) {
    if (!disponivel) return
    setErro(null)
    setAlternativas([])
    setSelecionados((atual) => {
      if (!atual.length) return [hora]
      const primeiro = minutos(atual[0])
      const ultimo = minutos(atual[atual.length - 1])
      const alvo = minutos(hora)
      if (atual.includes(hora)) {
        if (alvo === primeiro) return atual.slice(1)
        if (alvo === ultimo) return atual.slice(0, -1)
        return [hora]
      }
      if (alvo === primeiro - 60) return [hora, ...atual]
      if (alvo === ultimo + 60) return [...atual, hora]
      return [hora]
    })
  }

  function escolherAlternativa(horarios: string[]) {
    setSelecionados(horarios)
    setErro(null)
    setAlternativas([])
  }

  function reiniciar() {
    setCriada(null)
    setSelecionados([])
    setErro(null)
    setAlternativas([])
    setEtapa('selecao')
    onReload()
  }

  async function confirmar() {
    if (!esporteId || !horas) return
    setBusy(true)
    setErro(null)

    try {
      const resposta = await request<CriacaoReservaResponse>('/api/reservas', {
        method: 'POST',
        body: JSON.stringify({
          praticanteId,
          quadraId: court.id,
          esporteId,
          data,
          horarios: selecionadosValidos,
        }),
      })
      setCriada(resposta)
      setEtapa('sucesso')
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        const detalhes = err.detalhes as ConflitoReservaDetalhes | undefined
        setAlternativas(detalhes?.alternativas ?? [])
        onReload()
      }
      setErro(
        err instanceof Error
          ? err.message
          : 'Não foi possível concluir a reserva.',
      )
      setEtapa('selecao')
    } finally {
      setBusy(false)
    }
  }

  if (etapa === 'sucesso' && criada) {
    return (
      <section
        aria-labelledby="booking-title"
        className="grid gap-4 rounded-lg border border-primary/20 bg-primary/5 p-4"
      >
        <div>
          <h3
            id="booking-title"
            className="m-0 font-display text-[15px] font-semibold text-primary"
          >
            Reserva criada
          </h3>
          <p className="mt-1 text-[13px] text-on-surface-variant">
            {criada.mensagem}
          </p>
        </div>

        <dl className="grid gap-1.5 text-[13px]">
          <ResumoItem label="Reserva" value={`#${criada.reserva.id}`} />
          <ResumoItem label="Status" value="Aguardando pagamento" />
          <ResumoItem label="Quadra" value={criada.resumo.quadraNome} />
          <ResumoItem label="Esporte" value={criada.resumo.esporteNome} />
          <ResumoItem label="Data" value={formatarData(criada.resumo.data)} />
          <ResumoItem
            label="Horário"
            value={`${criada.resumo.inicio} – ${criada.resumo.fim}`}
          />
          <ResumoItem
            label="Total"
            value={formatCurrency(criada.resumo.valorTotal)}
          />
        </dl>

        <div className="flex gap-2">
          <Button
            variant="subtle"
            size="sm"
            className="flex-1"
            onClick={reiniciar}
          >
            Fazer outra reserva
          </Button>
          <Button size="sm" className="flex-1" onClick={onClose}>
            Fechar
          </Button>
        </div>
      </section>
    )
  }

  return (
    <section
      aria-labelledby="booking-title"
      className="grid gap-4 rounded-lg border border-surface-high bg-surface-low p-4"
    >
      <header>
        <h3
          id="booking-title"
          className="m-0 font-display text-[15px] font-semibold text-tertiary"
        >
          Reservar horário
        </h3>
        <p className="mt-1 text-[12px] leading-[18px] text-on-surface-variant">
          Selecione o esporte, a data e um ou mais horários consecutivos.
        </p>
      </header>

      {etapa === 'selecao' ? (
        <>
          <div role="group" aria-label="Esporte">
            <span className="mb-1.5 block text-[13px] font-semibold text-tertiary">
              Esporte <b className="text-error">*</b>
            </span>
            <div className="flex flex-wrap gap-2">
              {court.esportes.map((esporte) => {
                const ativo = esporteId === esporte.id
                return (
                  <button
                    key={esporte.id}
                    type="button"
                    aria-pressed={ativo}
                    onClick={() => setEsporteId(esporte.id)}
                    className={`rounded-full border px-3 py-1.5 text-[12px] font-semibold transition ${
                      ativo
                        ? 'border-primary bg-primary text-on-primary'
                        : 'border-primary/20 bg-primary/5 text-primary hover:border-primary hover:bg-primary/10'
                    }`}
                  >
                    {esporte.nome}
                  </button>
                )
              })}
            </div>
          </div>

          <Field label="Data" required>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Dia anterior"
                disabled={data <= hoje}
                onClick={() => onDataChange(somarDias(data, -1))}
                className="grid h-11 w-11 flex-none place-items-center rounded-lg border border-outline-variant bg-surface-lowest text-[16px] font-semibold text-tertiary transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                ‹
              </button>
              <Input
                type="date"
                min={hoje}
                value={data}
                onChange={(event) => {
                  if (event.target.value) onDataChange(event.target.value)
                }}
              />
              <button
                type="button"
                aria-label="Próximo dia"
                onClick={() => onDataChange(somarDias(data, 1))}
                className="grid h-11 w-11 flex-none place-items-center rounded-lg border border-outline-variant bg-surface-lowest text-[16px] font-semibold text-tertiary transition hover:border-primary hover:text-primary"
              >
                ›
              </button>
            </div>
          </Field>

          <div>
            <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-1">
              <span className="text-[13px] font-semibold text-tertiary">
                Horários <b className="text-error">*</b>
              </span>
              <small className="text-[12px] capitalize text-on-surface-variant">
                {formatarData(data)}
              </small>
            </div>
            <div
              className="grid grid-cols-4 gap-2 max-500:grid-cols-3"
              role="group"
              aria-label="Horários disponíveis"
            >
              {court.horarios.map((horario) => {
                const selecionado = selecionadosValidos.includes(horario.hora)
                return (
                  <button
                    key={horario.hora}
                    type="button"
                    aria-pressed={selecionado}
                    disabled={!horario.disponivel}
                    title={`${horario.hora} · ${
                      horario.disponivel
                        ? 'disponível'
                        : (motivoLabel[horario.motivo ?? ''] ?? 'indisponível')
                    }`}
                    onClick={() =>
                      alternarHorario(horario.hora, horario.disponivel)
                    }
                    className={`rounded-lg border px-2 py-1.5 text-center text-[12px] font-semibold transition disabled:cursor-not-allowed ${
                      selecionado
                        ? 'border-primary bg-primary text-on-primary shadow-ambient'
                        : horario.disponivel
                          ? 'border-primary/20 bg-primary/5 text-primary hover:border-primary hover:bg-primary/10'
                          : horario.motivo === 'PASSADO'
                            ? 'border-surface-high bg-surface-container text-on-surface-variant opacity-40'
                            : 'border-surface-high bg-surface-container text-on-surface-variant opacity-60'
                    }`}
                  >
                    {horario.hora}
                  </button>
                )
              })}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-on-surface-variant">
              <span className="inline-flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-full border border-primary/20 bg-primary/5" />
                Disponível
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-full bg-primary" />
                Selecionado
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-full bg-surface-container ring-1 ring-surface-high" />
                Ocupado / bloqueado
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-full bg-surface-container opacity-40 ring-1 ring-surface-high" />
                Já passou
              </span>
            </div>

            {semDisponiveis && (
              <div className="mt-2 rounded-lg border border-surface-high bg-surface-container px-3 py-2 text-[12px] text-on-surface-variant">
                {todosPassados
                  ? 'Todos os horários desta data já passaram.'
                  : 'Nenhum horário disponível nesta data.'}{' '}
                <button
                  type="button"
                  onClick={() => onDataChange(somarDias(data, 1))}
                  className="font-semibold text-primary underline-offset-2 hover:underline"
                >
                  Ver próximo dia
                </button>
              </div>
            )}
          </div>

          {erro && (
            <div
              role="alert"
              className="rounded-lg border border-error/20 bg-error-container px-4 py-3 text-[13px] font-medium text-on-error-container"
            >
              <p className="m-0">{erro}</p>
              {alternativas.length > 0 && (
                <div className="mt-2">
                  <span className="text-[12px] font-semibold">
                    Horários alternativos:
                  </span>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {alternativas.map((alternativa) => (
                      <button
                        key={alternativa.inicio}
                        type="button"
                        onClick={() => escolherAlternativa(alternativa.horarios)}
                        className="rounded-full border border-on-error-container/30 bg-surface-lowest/60 px-2.5 py-1 text-[12px] font-semibold text-on-error-container transition hover:bg-surface-lowest"
                      >
                        {alternativa.inicio} –{' '}
                        {horaDe(
                          minutos(
                            alternativa.horarios[
                              alternativa.horarios.length - 1
                            ],
                          ) + 60,
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {horas > 0 && (
            <div className="grid gap-1.5 rounded-lg border border-primary/20 bg-primary/5 p-3 text-[13px]">
              <ResumoItem
                label="Horário"
                value={`${inicio} – ${fim}`}
              />
              <ResumoItem
                label="Duração"
                value={`${horas} ${horas === 1 ? 'hora' : 'horas'}`}
              />
              <ResumoItem
                label="Valor total"
                value={`${formatCurrency(valorTotal)} (${horas} × ${formatCurrency(Number(court.precoHora))})`}
              />
            </div>
          )}

          {!esporteSelecionado && horas > 0 && (
            <small className="text-[12px] text-on-surface-variant">
              Escolha um esporte para continuar.
            </small>
          )}

          <Button
            size="md"
            className="w-full"
            disabled={!esporteSelecionado || horas === 0}
            onClick={() => setEtapa('resumo')}
          >
            Continuar
          </Button>
        </>
      ) : (
        <div className="grid gap-3">
          <h4 className="m-0 font-display text-[14px] font-semibold text-on-surface">
            Resumo da reserva
          </h4>
          <dl className="grid gap-1.5 rounded-lg border border-primary/20 bg-primary/5 p-3 text-[13px]">
            <ResumoItem label="Quadra" value={court.nome} />
            <ResumoItem
              label="Esporte"
              value={esporteSelecionado?.nome ?? '—'}
            />
            <ResumoItem label="Data" value={formatarData(data)} />
            <ResumoItem label="Horário" value={`${inicio} – ${fim}`} />
            <ResumoItem
              label="Duração"
              value={`${horas} ${horas === 1 ? 'hora' : 'horas'}`}
            />
            <ResumoItem
              label="Valor total"
              value={formatCurrency(valorTotal)}
            />
          </dl>

          <div className="flex gap-2">
            <Button
              variant="subtle"
              className="flex-1"
              disabled={busy}
              onClick={() => setEtapa('selecao')}
            >
              Voltar
            </Button>
            <Button
              className="flex-1"
              disabled={busy}
              onClick={() => void confirmar()}
            >
              {busy ? 'Reservando…' : 'Confirmar reserva'}
            </Button>
          </div>
        </div>
      )}
    </section>
  )
}

function ResumoItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-on-surface-variant">{label}</dt>
      <dd className="m-0 text-right font-semibold text-on-surface">{value}</dd>
    </div>
  )
}
