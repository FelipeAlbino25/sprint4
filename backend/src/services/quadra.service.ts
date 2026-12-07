import type { Prisma } from "../generated/prisma/client.js";
import { AuditoriaRepository } from "../repositories/auditoria.repository.js";
import { QuadraRepository } from "../repositories/quadra.repository.js";
import { ReservaRepository } from "../repositories/reserva.repository.js";
import {
  distanciaKm,
  normalizarTexto,
  type Geolocalizacao,
} from "../external/geolocalizacao.js";

export type FiltrosCatalogo = {
  q?: string;
  esporteId?: string;
  cidade?: string;
  lat?: string;
  lng?: string;
  raioKm?: string;
  precoMin?: string;
  precoMax?: string;
  data?: string;
  horaInicio?: string;
  horaFim?: string;
  ordenar?: string;
};

const erroDominio = (mensagem: string, status = 400) =>
  Object.assign(new Error(mensagem), { status });

function janelaFimDeSemana(agora = new Date()) {
  const sabado = new Date(agora);
  sabado.setHours(0, 0, 0, 0);
  const dia = agora.getDay();
  sabado.setDate(sabado.getDate() + (dia === 0 ? -1 : 6 - dia));
  const fim = new Date(sabado);
  fim.setDate(fim.getDate() + 2);
  return { inicio: sabado, fim };
}
export class QuadraService {
  constructor(
    private quadras = new QuadraRepository(),
    private reservas = new ReservaRepository(),
    private auditoria = new AuditoriaRepository(),
    private geo: Geolocalizacao,
  ) {}
  listar(ownerId: number) {
    return this.quadras.listarDoProprietario(ownerId);
  }
  listarEsportes() {
    return this.quadras.listarEsportes();
  }

  async listarCatalogo(filtros: FiltrosCatalogo) {
    const busca = filtros.q?.trim() ? normalizarTexto(filtros.q) : null;
    const esporteId = this.inteiroOpcional(filtros.esporteId, "esporteId");
    const cidade = filtros.cidade?.trim() || null;
    const lat = this.numeroOpcional(filtros.lat, "lat");
    const lng = this.numeroOpcional(filtros.lng, "lng");
    const raioKm = this.numeroOpcional(filtros.raioKm, "raioKm");
    const precoMin = this.numeroOpcional(filtros.precoMin, "precoMin");
    const precoMax = this.numeroOpcional(filtros.precoMax, "precoMax");
    const ordenar = this.ordenacao(filtros.ordenar);

    if ((lat == null) !== (lng == null))
      throw erroDominio("Informe latitude e longitude juntas");
    if (raioKm != null) {
      if (raioKm <= 0)
        throw erroDominio("O raio de distância deve ser maior que zero");
      if (lat == null || lng == null)
        throw erroDominio("O raio de distância exige latitude e longitude");
    }
    if ((precoMin != null && precoMin < 0) || (precoMax != null && precoMax < 0))
      throw erroDominio("A faixa de preço não aceita valores negativos");
    if (precoMin != null && precoMax != null && precoMin > precoMax)
      throw erroDominio("O preço mínimo deve ser menor ou igual ao máximo");

    const janela = this.janelaDisponibilidade(filtros);
    const origem =
      lat != null && lng != null ? { latitude: lat, longitude: lng } : null;

    const quadras = await this.quadras.listarAtivas();
    const ids = quadras.map((quadra) => quadra.id);
    const ocupadas = janela
      ? await this.reservas.quadrasOcupadas(ids, janela.inicio, janela.fim)
      : new Set<number>();
    const fimDeSemana = janelaFimDeSemana();
    const reservasFimDeSemana = await this.reservas.contarPorQuadra(
      ids,
      fimDeSemana.inicio,
      fimDeSemana.fim,
    );

    const itens = quadras
      .filter(
        (quadra) =>
          !busca ||
          normalizarTexto(
            `${quadra.nome} ${quadra.bairro} ${quadra.cidade}`,
          ).includes(busca),
      )
      .filter(
        (quadra) =>
          !esporteId ||
          quadra.esportes.some((item) => item.esporteId === esporteId),
      )
      .filter(
        (quadra) =>
          !cidade || normalizarTexto(quadra.cidade) === normalizarTexto(cidade),
      )
      .filter(
        (quadra) =>
          precoMin == null || Number(quadra.precoHora) >= precoMin,
      )
      .filter(
        (quadra) =>
          precoMax == null || Number(quadra.precoHora) <= precoMax,
      )
      .filter((quadra) => !janela || !ocupadas.has(quadra.id))
      .map((quadra) => {
        const distancia =
          origem && quadra.latitude != null && quadra.longitude != null
            ? distanciaKm(origem, {
                latitude: quadra.latitude,
                longitude: quadra.longitude,
              })
            : null;
        return {
          id: quadra.id,
          nome: quadra.nome,
          endereco: quadra.endereco,
          bairro: quadra.bairro,
          cidade: quadra.cidade,
          precoHora: Number(quadra.precoHora).toFixed(2),
          distanciaKm:
            distancia == null ? null : Math.round(distancia * 10) / 10,
          esportes: quadra.esportes.map((item) => item.esporte),
          fotoPrincipal: quadra.fotos[0] ?? null,
          disponivel: !ocupadas.has(quadra.id),
          reservasFimDeSemana: reservasFimDeSemana.get(quadra.id) ?? 0,
        };
      })
      .filter(
        (item) =>
          raioKm == null ||
          (item.distanciaKm != null && item.distanciaKm <= raioKm),
      );

    if (ordenar === "preco")
      itens.sort((a, b) => Number(a.precoHora) - Number(b.precoHora));
    else if (ordenar === "distancia" && origem)
      itens.sort(
        (a, b) => (a.distanciaKm ?? Infinity) - (b.distanciaKm ?? Infinity),
      );

    return {
      itens,
      total: itens.length,
      ordenacaoAplicada: ordenar ?? (origem ? "distancia" : "nome"),
    };
  }

  async detalharCatalogo(id: number, data?: string) {
    if (!Number.isInteger(id) || id <= 0)
      throw erroDominio("Identificador de quadra inválido");
    const quadra = await this.quadras.buscarAtiva(id);
    if (!quadra) throw erroDominio("Quadra não encontrada", 404);

    const dia = this.dataDoDia(data);
    const agora = new Date();
    const preco = Number(quadra.precoHora);
    const horarios = Array.from({ length: 14 }, (_, indice) => {
      const hora = indice + 8;
      const inicio = new Date(dia);
      inicio.setHours(hora, 0, 0, 0);
      const fim = new Date(dia);
      fim.setHours(hora + 1, 0, 0, 0);

      let motivo: "PASSADO" | "OCUPADO" | "BLOQUEIO_TEMPORARIO" | null = null;
      if (inicio.getTime() < agora.getTime()) {
        motivo = "PASSADO";
      } else {
        const conflito = quadra.reservas.find(
          (reserva) => reserva.inicio < fim && reserva.fim > inicio,
        );
        if (conflito) {
          motivo =
            conflito.status === "AGUARDANDO_PAGAMENTO"
              ? "BLOQUEIO_TEMPORARIO"
              : "OCUPADO";
        }
      }

      return {
        hora: `${String(hora).padStart(2, "0")}:00`,
        disponivel: motivo === null,
        motivo,
        preco,
      };
    });

    return {
      id: quadra.id,
      nome: quadra.nome,
      endereco: quadra.endereco,
      bairro: quadra.bairro,
      cidade: quadra.cidade,
      precoHora: Number(quadra.precoHora).toFixed(2),
      regrasUso: quadra.regrasUso,
      funcionamento: quadra.funcionamento,
      politicaCancelamento: quadra.politicaCancelamento,
      modoConfirmacao: quadra.modoConfirmacao,
      fotos: quadra.fotos,
      esportes: quadra.esportes.map((item) => item.esporte),
      avaliacoes: [],
      horarios,
    };
  }

  private janelaDisponibilidade(filtros: FiltrosCatalogo) {
    const { data, horaInicio, horaFim } = filtros;
    if (!data && !horaInicio && !horaFim) return null;
    if (!data)
      throw erroDominio(
        "Informe a data para filtrar por disponibilidade",
      );
    const dia = this.dataDoDia(data);
    const inicioTexto = horaInicio?.trim() || "08:00";
    const fimTexto = horaFim?.trim() || "22:00";
    const formatoHora = /^([01]\d|2[0-3]):([0-5]\d)$/;
    if (!formatoHora.test(inicioTexto) || !formatoHora.test(fimTexto))
      throw erroDominio("Horário inválido; use o formato HH:mm");
    const [horaInicial, minutoInicial] = inicioTexto.split(":").map(Number);
    const [horaFinal, minutoFinal] = fimTexto.split(":").map(Number);
    const inicio = new Date(dia);
    inicio.setHours(horaInicial, minutoInicial, 0, 0);
    const fim = new Date(dia);
    fim.setHours(horaFinal, minutoFinal, 0, 0);
    if (fim <= inicio)
      throw erroDominio("O horário final deve ser maior que o inicial");
    return { inicio, fim };
  }

  private dataDoDia(data?: string) {
    if (!data) return new Date();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data))
      throw erroDominio("Data inválida; use o formato AAAA-MM-DD");
    const [ano, mes, dia] = data.split("-").map(Number);
    const resultado = new Date(ano, mes - 1, dia);
    if (
      resultado.getFullYear() !== ano ||
      resultado.getMonth() !== mes - 1 ||
      resultado.getDate() !== dia
    )
      throw erroDominio("Data inválida");
    return resultado;
  }

  private numeroOpcional(valor: string | undefined, nome: string) {
    if (valor == null || valor.trim() === "") return undefined;
    const numero = Number(valor);
    if (!Number.isFinite(numero))
      throw erroDominio(`Parâmetro ${nome} inválido`);
    return numero;
  }

  private inteiroOpcional(valor: string | undefined, nome: string) {
    const numero = this.numeroOpcional(valor, nome);
    if (numero == null) return undefined;
    if (!Number.isInteger(numero) || numero <= 0)
      throw erroDominio(`Parâmetro ${nome} inválido`);
    return numero;
  }

  private ordenacao(valor?: string) {
    if (!valor) return undefined;
    if (valor === "avaliacao")
      throw erroDominio(
        "Ordenação por avaliação ainda não está disponível (PT.07 pendente)",
      );
    if (valor !== "distancia" && valor !== "preco")
      throw erroDominio(
        "Ordenação inválida; use distancia ou preco",
      );
    return valor;
  }
  async criar(ownerId: number, dados: any) {
    this.validar(dados);
    const coords = await this.geo.geocodificar(dados.endereco, dados.cidade);
    if (!coords) await this.auditoria.registrar("falha de geolocalização");
    const { esporteIds = [], fotos = [], ...campos } = dados;
    const item = await this.quadras.salvar({
      ...campos,
      proprietarioId: ownerId,
      latitude: coords?.latitude,
      longitude: coords?.longitude,
      esportes: {
        create: esporteIds.map((id: number) => ({
          esporte: { connect: { id } },
        })),
      },
      fotos: {
        create: fotos.map((f: any) => ({
          formato: f.formato,
          tamanhoBytes: f.tamanhoBytes,
          url: f.url,
        })),
      },
    });
    await this.auditoria.registrar("cadastro de quadra", item.id);
    return item;
  }
  async editar(ownerId: number, id: number, dados: any) {
    const atual = await this.quadras.buscarDoProprietario(ownerId, id);
    if (!atual)
      throw Object.assign(new Error("Quadra não encontrada"), { status: 404 });
    this.validar(dados, true);
    const coords =
      (dados.endereco && dados.endereco !== atual.endereco) ||
      (dados.cidade && dados.cidade !== atual.cidade)
        ? await this.geo.geocodificar(
            dados.endereco ?? atual.endereco,
            dados.cidade ?? atual.cidade,
          )
        : null;
    const { esporteIds, fotos, ...campos } = dados;
    const data: Prisma.QuadraUpdateInput = { ...campos };
    if (coords) {
      data.latitude = coords.latitude;
      data.longitude = coords.longitude;
    }
    if (esporteIds)
      data.esportes = {
        deleteMany: {},
        create: esporteIds.map((esporteId: number) => ({
          esporte: { connect: { id: esporteId } },
        })),
      };
    if (fotos)
      data.fotos = {
        deleteMany: {},
        create: fotos.map((f: any) => ({
          formato: f.formato,
          tamanhoBytes: f.tamanhoBytes,
          url: f.url,
        })),
      };
    const item = await this.quadras.atualizar(id, data);
    await this.auditoria.registrar("edição de quadra", id);
    return item;
  }
  async inativar(ownerId: number, id: number) {
    const atual = await this.quadras.buscarDoProprietario(ownerId, id);
    if (!atual)
      throw Object.assign(new Error("Quadra não encontrada"), { status: 404 });
    if (atual.status === "INATIVA") return atual;
    const item = await this.quadras.atualizar(id, { status: "INATIVA" });
    await this.auditoria.registrar("inativação de quadra", id);
    return item;
  }
  async reativar(ownerId: number, id: number) {
    const atual = await this.quadras.buscarDoProprietario(ownerId, id);
    if (!atual)
      throw Object.assign(new Error("Quadra não encontrada"), { status: 404 });
    if (atual.status === "ATIVA") return atual;
    const item = await this.quadras.atualizar(id, { status: "ATIVA" });
    await this.auditoria.registrar("reativação de quadra", id);
    return item;
  }
  async excluir(ownerId: number, id: number) {
    if (!(await this.quadras.buscarDoProprietario(ownerId, id)))
      throw Object.assign(new Error("Quadra não encontrada"), { status: 404 });
    if (await this.reservas.temReservasFuturas(id))
      throw Object.assign(
        new Error("Quadra possui reservas futuras; opte por inativar"),
        { status: 409 },
      );
    await this.quadras.excluir(id);
    await this.auditoria.registrar("exclusão de quadra", id);
  }
  private validar(d: any, parcial = false) {
    if (
      (!parcial &&
        (!d.nome ||
          !d.endereco ||
          !d.bairro ||
          !d.cidade ||
          d.precoHora == null ||
          !d.regrasUso)) ||
      (d.precoHora != null && Number(d.precoHora) < 0)
    )
      throw Object.assign(
        new Error("Informe nome, endereço, bairro, cidade, preço e regras de uso válidos"),
        { status: 400 },
      );
    if (
      d.fotos?.some(
        (f: any) =>
          !["JPG", "JPEG", "PNG"].includes(String(f.formato).toUpperCase()) ||
          f.tamanhoBytes > 5 * 1024 * 1024,
      )
    )
      throw Object.assign(
        new Error("Fotos devem ser JPG ou PNG com até 5 MB cada"),
        { status: 400 },
      );
  }
}
