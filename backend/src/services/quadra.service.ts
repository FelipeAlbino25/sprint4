import type { Prisma } from "../generated/prisma/client.js";
import { AuditoriaRepository } from "../repositories/auditoria.repository.js";
import { QuadraRepository } from "../repositories/quadra.repository.js";
import { ReservaRepository } from "../repositories/reserva.repository.js";
import type { Geolocalizacao } from "../external/geolocalizacao.js";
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
  async criar(ownerId: number, dados: any) {
    this.validar(dados);
    const coords = await this.geo.geocodificar(dados.endereco);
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
      dados.endereco && dados.endereco !== atual.endereco
        ? await this.geo.geocodificar(dados.endereco)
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
        (!d.nome || !d.endereco || d.precoHora == null || !d.regrasUso)) ||
      (d.precoHora != null && Number(d.precoHora) < 0)
    )
      throw Object.assign(
        new Error("Informe nome, endereço, preço e regras de uso válidos"),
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
