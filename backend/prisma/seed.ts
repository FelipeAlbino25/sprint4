import { existsSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { prisma } from "../src/lib/prisma.js";
import { GeolocalizacaoMock } from "../src/external/geolocalizacao.js";

const publicDir = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../frontend/public",
);

function fotoDemo(url: string) {
  const caminho = resolve(publicDir, `.${url}`);
  return {
    formato: "JPG",
    tamanhoBytes: existsSync(caminho) ? statSync(caminho).size : 0,
    url,
  };
}

const usuariosDemo = [
  {
    nomeUsuario: "proprietario",
    senha: "prop123",
    nome: "Carlos Proprietário",
    perfil: "PROPRIETARIO",
    ativo: true,
    statusAprovacao: "APROVADO",
  },
  {
    nomeUsuario: "admin",
    senha: "admin123",
    nome: "Ana Administradora",
    perfil: "ADMINISTRADOR",
    ativo: true,
    statusAprovacao: null,
  },
  {
    nomeUsuario: "praticante",
    senha: "prat123",
    nome: "Lucas Praticante",
    perfil: "PRATICANTE",
    ativo: true,
    statusAprovacao: null,
  },
  {
    nomeUsuario: "proprietario_pendente",
    senha: "prop123",
    nome: "Mariana Pendente",
    perfil: "PROPRIETARIO",
    ativo: true,
    statusAprovacao: "PENDENTE_APROVACAO",
  },
  {
    nomeUsuario: "proprietario_rejeitado",
    senha: "prop123",
    nome: "Bruno Rejeitado",
    perfil: "PROPRIETARIO",
    ativo: true,
    statusAprovacao: "REJEITADO",
  },
  {
    nomeUsuario: "inativo",
    senha: "inat123",
    nome: "Usuário Inativo",
    perfil: "PRATICANTE",
    ativo: false,
    statusAprovacao: null,
  },
  {
    nomeUsuario: "fernanda_prat",
    senha: "prat123",
    nome: "Fernanda Costa",
    perfil: "PRATICANTE",
    ativo: true,
    statusAprovacao: null,
  },
  {
    nomeUsuario: "rafael_prat",
    senha: "prat123",
    nome: "Rafael Mendes",
    perfil: "PRATICANTE",
    ativo: true,
    statusAprovacao: null,
  },
];

const esportesDemo = [
  "Tênis",
  "Padel",
  "Futebol Society",
  "Basquete",
  "Vôlei de Praia",
];

function dataRelativa(diasOffset: number, hora: number, minuto = 0): Date {
  const data = new Date();
  data.setDate(data.getDate() + diasOffset);
  data.setHours(hora, minuto, 0, 0);
  return data;
}

const quadrasDemo = [
  {
    nome: "Arena Central — Quadra 1",
    endereco: "Rua das Palmeiras, 120",
    bairro: "Centro",
    cidade: "São Paulo",
    precoHora: 100,
    modoConfirmacao: "MANUAL",
    regrasUso:
      "Uso obrigatório de tênis adequado. Proibido consumo de alimentos na quadra.",
    esportes: ["Tênis", "Padel"],
    fotos: ["/courts/tennis-1.jpg", "/courts/padel-1.jpg"],
  },
  {
    nome: "Quadra do Parque",
    endereco: "Av. do Parque, 45",
    bairro: "Vila Mariana",
    cidade: "São Paulo",
    precoHora: 80,
    modoConfirmacao: "MANUAL",
    regrasUso:
      "Chuteira society obrigatória. Não é permitido uso de travas de alumínio.",
    esportes: ["Futebol Society", "Basquete"],
    fotos: ["/courts/futsal-1.jpg", "/courts/basketball-1.jpg"],
  },
  {
    nome: "Sunset Padel Club",
    endereco: "Rua à Beira-Mar, 300",
    bairro: "Copacabana",
    cidade: "Rio de Janeiro",
    precoHora: 150,
    modoConfirmacao: "MANUAL",
    regrasUso:
      "Raquete disponível para aluguel na recepção. Reserva mínima de 1 hora.",
    esportes: ["Padel"],
    fotos: ["/courts/padel-2.jpg", "/courts/padel-3.jpg"],
  },
  {
    nome: "Mineirão Sport Hall",
    endereco: "Rua Savassi, 210",
    bairro: "Savassi",
    cidade: "Belo Horizonte",
    precoHora: 110,
    modoConfirmacao: "AUTOMATICA",
    regrasUso:
      "Uso de calçado de sola não marcante. Bebida apenas na área externa.",
    esportes: ["Basquete", "Vôlei de Praia"],
    fotos: ["/courts/basketball-2.jpg"],
  },
  {
    nome: "Curitiba Beach Courts",
    endereco: "Rua do Batel, 510",
    bairro: "Batel",
    cidade: "Curitiba",
    precoHora: 70,
    modoConfirmacao: "AUTOMATICA",
    regrasUso:
      "Área descoberta; em caso de chuva a reserva pode ser remarcada.",
    esportes: ["Vôlei de Praia"],
    fotos: ["/courts/volleyball-2.jpg"],
  },
  {
    nome: "Porto Alegre Tênis Center",
    endereco: "Rua Moinhos, 77",
    bairro: "Moinhos de Vento",
    cidade: "Porto Alegre",
    precoHora: 130,
    modoConfirmacao: "AUTOMATICA",
    regrasUso: "Aulas particulares apenas com professor credenciado.",
    esportes: ["Tênis"],
    fotos: ["/courts/tennis-3.jpg"],
  },
];

async function main() {
  for (const usuario of usuariosDemo) {
    await prisma.usuario.upsert({
      where: { nomeUsuario: usuario.nomeUsuario },
      update: {},
      create: usuario,
    });
  }

  const esportes = new Map<string, number>();
  for (const nome of esportesDemo) {
    const esporte = await prisma.esporte.upsert({
      where: { nome },
      update: {},
      create: { nome },
    });
    esportes.set(nome, esporte.id);
  }

  const [proprietario, lucas, fernanda, rafael] = await Promise.all([
    prisma.usuario.findUnique({ where: { nomeUsuario: "proprietario" } }),
    prisma.usuario.findUnique({ where: { nomeUsuario: "praticante" } }),
    prisma.usuario.findUnique({ where: { nomeUsuario: "fernanda_prat" } }),
    prisma.usuario.findUnique({ where: { nomeUsuario: "rafael_prat" } }),
  ]);

  if (!proprietario || !lucas || !fernanda || !rafael) {
    throw new Error("Usuários de demonstração não encontrados após upsert.");
  }

  const geo = new GeolocalizacaoMock();
  const quadrasCriadas = new Map<string, number>();

  for (const demo of quadrasDemo) {
    let quadra = await prisma.quadra.findFirst({
      where: { nome: demo.nome, proprietarioId: proprietario.id },
    });
    if (!quadra) {
      const coords = await geo.geocodificar(demo.endereco, demo.cidade);
      quadra = await prisma.quadra.create({
        data: {
          proprietarioId: proprietario.id,
          nome: demo.nome,
          endereco: demo.endereco,
          bairro: demo.bairro,
          cidade: demo.cidade,
          latitude: coords?.latitude,
          longitude: coords?.longitude,
          precoHora: demo.precoHora,
          regrasUso: demo.regrasUso,
          funcionamento: { horario: "Segunda a domingo, 08:00 às 22:00" },
          politicaCancelamento: { prazoHoras: 24, reembolsoPercentual: 100 },
          modoConfirmacao: demo.modoConfirmacao,
          status: "ATIVA",
          esportes: {
            create: demo.esportes.map((nome) => ({
              esporte: { connect: { id: esportes.get(nome)! } },
            })),
          },
          fotos: { create: demo.fotos.map(fotoDemo) },
        },
      });
      console.log(`Quadra criada: ${demo.nome}`);
    } else {
      await prisma.foto.deleteMany({ where: { quadraId: quadra.id } });
      if (demo.fotos.length) {
        await prisma.foto.createMany({
          data: demo.fotos.map((url) => ({
            quadraId: quadra!.id,
            ...fotoDemo(url),
          })),
        });
      }
      console.log(`Fotos atualizadas: ${demo.nome}`);
    }
    quadrasCriadas.set(demo.nome, quadra.id);
  }

  const reservasExistentes = await prisma.reserva.count({
    where: { quadra: { proprietarioId: proprietario.id } },
  });

  if (reservasExistentes === 0) {
    const reservasDemo = [
      // 4 reservas em AGUARDANDO_CONFIRMACAO (para testar Confirmar e Recusar com reembolso)
      {
        quadra: "Arena Central — Quadra 1",
        praticanteId: lucas.id,
        dia: 1,
        horaInicio: 9,
        horaFim: 11,
        valorTotal: 200,
        status: "AGUARDANDO_CONFIRMACAO",
        observacao:
          "Pagamento aprovado no gateway (quadra com confirmação manual).",
      },
      {
        quadra: "Arena Central — Quadra 1",
        praticanteId: fernanda.id,
        dia: 2,
        horaInicio: 18,
        horaFim: 19,
        valorTotal: 100,
        status: "AGUARDANDO_CONFIRMACAO",
        observacao:
          "Pagamento aprovado aguardando confirmação do proprietário.",
      },
      {
        quadra: "Quadra do Parque",
        praticanteId: rafael.id,
        dia: 2,
        horaInicio: 19,
        horaFim: 20,
        valorTotal: 80,
        status: "AGUARDANDO_CONFIRMACAO",
        observacao:
          "Pagamento aprovado aguardando confirmação do proprietário.",
      },
      {
        quadra: "Sunset Padel Club",
        praticanteId: lucas.id,
        dia: 3,
        horaInicio: 10,
        horaFim: 12,
        valorTotal: 300,
        status: "AGUARDANDO_CONFIRMACAO",
        observacao:
          "Pagamento aprovado aguardando confirmação do proprietário.",
      },
      // 2 reservas CONFIRMADAS (para testar Cancelar com reembolso e ocupação no catálogo PT.01)
      {
        quadra: "Mineirão Sport Hall",
        praticanteId: fernanda.id,
        dia: 1,
        horaInicio: 10,
        horaFim: 11,
        valorTotal: 110,
        status: "CONFIRMADA",
        observacao: "Pagamento aprovado com confirmação automática.",
      },
      {
        quadra: "Sunset Padel Club",
        praticanteId: rafael.id,
        dia: 4,
        horaInicio: 17,
        horaFim: 18,
        valorTotal: 150,
        status: "CONFIRMADA",
        responsavelId: proprietario.id,
        observacao: "Reserva confirmada pelo proprietário.",
      },
      // 1 reserva AGUARDANDO_PAGAMENTO (para testar Cancelar sem reembolso)
      {
        quadra: "Curitiba Beach Courts",
        praticanteId: rafael.id,
        dia: 5,
        horaInicio: 15,
        horaFim: 16,
        valorTotal: 70,
        status: "AGUARDANDO_PAGAMENTO",
        expiraEm: new Date(Date.now() + 30 * 60 * 1000),
        observacao: "Horário bloqueado temporariamente aguardando pagamento.",
      },
      // 1 reserva EXPIRADA (bloqueio temporário vencido por falta de pagamento)
      {
        quadra: "Quadra do Parque",
        praticanteId: lucas.id,
        dia: 6,
        horaInicio: 11,
        horaFim: 12,
        valorTotal: 80,
        status: "EXPIRADA",
        expiraEm: new Date(Date.now() - 60 * 60 * 1000),
        observacao:
          "Bloqueio temporário expirado automaticamente por falta de pagamento.",
      },
      // 3 reservas somente leitura (RNG-4): CONCLUIDA, CANCELADA e RECUSADA
      {
        quadra: "Porto Alegre Tênis Center",
        praticanteId: lucas.id,
        dia: -3,
        horaInicio: 18,
        horaFim: 19,
        valorTotal: 130,
        status: "CONCLUIDA",
        responsavelId: null as number | null,
        observacao: "Data e horário da reserva transcorridos.",
      },
      {
        quadra: "Quadra do Parque",
        praticanteId: fernanda.id,
        dia: -2,
        horaInicio: 16,
        horaFim: 17,
        valorTotal: 80,
        status: "CANCELADA",
        responsavelId: proprietario.id,
        justificativa: "Manutenção emergencial nos refletores da quadra.",
        observacao: "Manutenção emergencial nos refletores da quadra.",
      },
      {
        quadra: "Arena Central — Quadra 1",
        praticanteId: rafael.id,
        dia: -1,
        horaInicio: 20,
        horaFim: 21,
        valorTotal: 100,
        status: "RECUSADA",
        responsavelId: proprietario.id,
        justificativa: "Torneio interno agendado para este horário.",
        observacao: "Torneio interno agendado para este horário.",
      },
    ];

    for (const [index, demo] of reservasDemo.entries()) {
      const quadraId = quadrasCriadas.get(demo.quadra);
      if (!quadraId) continue;

      const responsavelId =
        "responsavelId" in demo ? demo.responsavelId : demo.praticanteId;
      const temPagamento =
        demo.status !== "AGUARDANDO_PAGAMENTO" && demo.status !== "EXPIRADA";
      const temReembolso =
        demo.status === "CANCELADA" || demo.status === "RECUSADA";

      await prisma.reserva.create({
        data: {
          quadraId,
          praticanteId: demo.praticanteId,
          inicio: dataRelativa(demo.dia, demo.horaInicio),
          fim: dataRelativa(demo.dia, demo.horaFim),
          valorTotal: demo.valorTotal,
          status: demo.status,
          ...(demo.justificativa ? { justificativa: demo.justificativa } : {}),
          ...("expiraEm" in demo ? { expiraEm: demo.expiraEm } : {}),
          historicos: {
            create: {
              statusAnterior:
                demo.status === "AGUARDANDO_PAGAMENTO"
                  ? null
                  : demo.status === "EXPIRADA"
                    ? "AGUARDANDO_PAGAMENTO"
                    : demo.status === "CONCLUIDA"
                      ? "CONFIRMADA"
                      : demo.status === "RECUSADA"
                        ? "AGUARDANDO_CONFIRMACAO"
                        : demo.status === "CANCELADA"
                          ? "CONFIRMADA"
                          : "AGUARDANDO_PAGAMENTO",
              statusNovo: demo.status,
              usuarioResponsavelId: responsavelId ?? null,
              observacao: demo.observacao,
            },
          },
          ...(temPagamento
            ? {
                transacoes: {
                  create: [
                    {
                      gatewayTxId: `PAY-SEED-${String(index + 1).padStart(3, "0")}`,
                      tipo: "PAGAMENTO",
                      valor: demo.valorTotal,
                      status: "APROVADO",
                      usuarioResponsavelId: demo.praticanteId,
                    },
                    ...(temReembolso
                      ? [
                          {
                            gatewayTxId: `REF-SEED-${String(index + 1).padStart(3, "0")}`,
                            tipo: "REEMBOLSO",
                            valor: demo.valorTotal,
                            status: "REEMBOLSADO",
                            usuarioResponsavelId: proprietario.id,
                          },
                        ]
                      : []),
                  ],
                },
              }
            : {}),
          ...(temReembolso
            ? {
                notificacoes: {
                  create: {
                    usuarioId: demo.praticanteId,
                    titulo:
                      demo.status === "RECUSADA"
                        ? "Reserva recusada"
                        : "Reserva cancelada pelo proprietário",
                    mensagem: `Sua reserva na quadra ${demo.quadra} foi ${demo.status === "RECUSADA" ? "recusada" : "cancelada"}. Motivo: ${demo.justificativa} Reembolso integral de R$ ${demo.valorTotal.toFixed(2).replace(".", ",")} solicitado.`,
                    lida: false,
                  },
                },
              }
            : {}),
        },
      });
    }
    console.log("11 reservas balanceadas criadas para demonstração.");
  }

  console.log("Seed de demonstração concluído.");
}

main()
  .catch((erro) => {
    console.error("Erro ao executar seed:", erro);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
