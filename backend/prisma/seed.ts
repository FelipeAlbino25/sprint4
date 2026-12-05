import { prisma } from "../src/lib/prisma.js";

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
  "Futebol Society",
  "Beach Tennis",
  "Tênis",
  "Vôlei",
  "Basquete",
  "Futsal",
];

function dataRelativa(diasOffset: number, hora: number, minuto = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() + diasOffset);
  d.setHours(hora, minuto, 0, 0);
  return d;
}

async function main() {
  for (const usuario of usuariosDemo) {
    await prisma.usuario.upsert({
      where: { nomeUsuario: usuario.nomeUsuario },
      update: {},
      create: usuario,
    });
  }

  for (const nome of esportesDemo) {
    await prisma.esporte.upsert({
      where: { nome },
      update: {},
      create: { nome },
    });
  }

  const proprietario = await prisma.usuario.findUnique({
    where: { nomeUsuario: "proprietario" },
  });
  const lucas = await prisma.usuario.findUnique({
    where: { nomeUsuario: "praticante" },
  });
  const fernanda = await prisma.usuario.findUnique({
    where: { nomeUsuario: "fernanda_prat" },
  });
  const rafael = await prisma.usuario.findUnique({
    where: { nomeUsuario: "rafael_prat" },
  });

  if (!proprietario || !lucas || !fernanda || !rafael) {
    throw new Error("Usuários de demonstração não encontrados após upsert.");
  }

  const society = await prisma.esporte.findUnique({
    where: { nome: "Futebol Society" },
  });
  const beachTennis = await prisma.esporte.findUnique({
    where: { nome: "Beach Tennis" },
  });
  const volei = await prisma.esporte.findUnique({
    where: { nome: "Vôlei" },
  });

  let quadraSociety = await prisma.quadra.findFirst({
    where: {
      proprietarioId: proprietario.id,
      nome: "Arena Central — Society 1",
    },
  });

  if (!quadraSociety) {
    quadraSociety = await prisma.quadra.create({
      data: {
        proprietarioId: proprietario.id,
        nome: "Arena Central — Society 1",
        endereco: "Av. São Carlos, 1450 - Centro, São Carlos - SP",
        latitude: -22.0174,
        longitude: -47.8908,
        precoHora: 150,
        regrasUso: "Obrigatório chuteira society; proibido consumo de garrafas de vidro.",
        funcionamento: { horario: "Segunda a domingo, 08:00 às 23:00" },
        politicaCancelamento: { prazoHoras: 24, reembolsoPercentual: 100 },
        modoConfirmacao: "MANUAL",
        status: "ATIVA",
        ...(society
          ? { esportes: { create: [{ esporteId: society.id }] } }
          : {}),
      },
    });
  }

  let quadraBeach = await prisma.quadra.findFirst({
    where: {
      proprietarioId: proprietario.id,
      nome: "Quadra Beach Club — Areia 1",
    },
  });

  if (!quadraBeach) {
    quadraBeach = await prisma.quadra.create({
      data: {
        proprietarioId: proprietario.id,
        nome: "Quadra Beach Club — Areia 1",
        endereco: "Rua Episcopal, 820 - Centro, São Carlos - SP",
        latitude: -22.0151,
        longitude: -47.8891,
        precoHora: 120,
        regrasUso: "Uso descalço ou com meia de areia; máximo de 8 jogadores por horário.",
        funcionamento: { horario: "Segunda a domingo, 07:00 às 22:00" },
        politicaCancelamento: { prazoHoras: 12, reembolsoPercentual: 100 },
        modoConfirmacao: "AUTOMATICA",
        status: "ATIVA",
        esportes: {
          create: [
            ...(beachTennis ? [{ esporteId: beachTennis.id }] : []),
            ...(volei ? [{ esporteId: volei.id }] : []),
          ],
        },
      },
    });
  }

  const reservasExistentes = await prisma.reserva.count({
    where: { quadra: { proprietarioId: proprietario.id } },
  });

  if (reservasExistentes === 0) {
    await prisma.reserva.create({
      data: {
        quadraId: quadraSociety.id,
        praticanteId: lucas.id,
        inicio: dataRelativa(2, 18, 0),
        fim: dataRelativa(2, 19, 0),
        valorTotal: 150,
        status: "AGUARDANDO_CONFIRMACAO",
        transacoes: {
          create: {
            gatewayTxId: "PAY-MOCK-1001",
            tipo: "PAGAMENTO",
            valor: 150,
            status: "APROVADO",
            usuarioResponsavelId: lucas.id,
          },
        },
        historicos: {
          create: [
            {
              statusAnterior: null,
              statusNovo: "AGUARDANDO_PAGAMENTO",
              usuarioResponsavelId: lucas.id,
              observacao: "Reserva criada pelo praticante.",
            },
            {
              statusAnterior: "AGUARDANDO_PAGAMENTO",
              statusNovo: "AGUARDANDO_CONFIRMACAO",
              usuarioResponsavelId: lucas.id,
              observacao: "Pagamento aprovado no gateway (quadra com confirmação manual).",
            },
          ],
        },
      },
    });

    await prisma.reserva.create({
      data: {
        quadraId: quadraSociety.id,
        praticanteId: fernanda.id,
        inicio: dataRelativa(3, 20, 0),
        fim: dataRelativa(3, 21, 30),
        valorTotal: 225,
        status: "AGUARDANDO_CONFIRMACAO",
        transacoes: {
          create: {
            gatewayTxId: "PAY-MOCK-1002",
            tipo: "PAGAMENTO",
            valor: 225,
            status: "APROVADO",
            usuarioResponsavelId: fernanda.id,
          },
        },
        historicos: {
          create: [
            {
              statusAnterior: "AGUARDANDO_PAGAMENTO",
              statusNovo: "AGUARDANDO_CONFIRMACAO",
              usuarioResponsavelId: fernanda.id,
              observacao: "Pagamento aprovado aguardando confirmação do proprietário.",
            },
          ],
        },
      },
    });

    await prisma.reserva.create({
      data: {
        quadraId: quadraBeach.id,
        praticanteId: lucas.id,
        inicio: dataRelativa(4, 19, 0),
        fim: dataRelativa(4, 20, 0),
        valorTotal: 120,
        status: "CONFIRMADA",
        transacoes: {
          create: {
            gatewayTxId: "PAY-MOCK-1003",
            tipo: "PAGAMENTO",
            valor: 120,
            status: "APROVADO",
            usuarioResponsavelId: lucas.id,
          },
        },
        historicos: {
          create: [
            {
              statusAnterior: "AGUARDANDO_PAGAMENTO",
              statusNovo: "CONFIRMADA",
              usuarioResponsavelId: lucas.id,
              observacao: "Pagamento aprovado com confirmação automática.",
            },
          ],
        },
      },
    });

    await prisma.reserva.create({
      data: {
        quadraId: quadraSociety.id,
        praticanteId: rafael.id,
        inicio: dataRelativa(5, 17, 0),
        fim: dataRelativa(5, 18, 0),
        valorTotal: 150,
        status: "CONFIRMADA",
        transacoes: {
          create: {
            gatewayTxId: "PAY-MOCK-1004",
            tipo: "PAGAMENTO",
            valor: 150,
            status: "APROVADO",
            usuarioResponsavelId: rafael.id,
          },
        },
        historicos: {
          create: [
            {
              statusAnterior: "AGUARDANDO_CONFIRMACAO",
              statusNovo: "CONFIRMADA",
              usuarioResponsavelId: proprietario.id,
              observacao: "Reserva confirmada pelo proprietário.",
            },
          ],
        },
      },
    });

    await prisma.reserva.create({
      data: {
        quadraId: quadraBeach.id,
        praticanteId: rafael.id,
        inicio: dataRelativa(6, 10, 0),
        fim: dataRelativa(6, 11, 0),
        valorTotal: 120,
        status: "AGUARDANDO_PAGAMENTO",
        historicos: {
          create: [
            {
              statusAnterior: null,
              statusNovo: "AGUARDANDO_PAGAMENTO",
              usuarioResponsavelId: rafael.id,
              observacao: "Horário bloqueado temporariamente aguardando pagamento.",
            },
          ],
        },
      },
    });

    await prisma.reserva.create({
      data: {
        quadraId: quadraBeach.id,
        praticanteId: lucas.id,
        inicio: dataRelativa(-3, 18, 0),
        fim: dataRelativa(-3, 19, 0),
        valorTotal: 120,
        status: "CONCLUIDA",
        transacoes: {
          create: {
            gatewayTxId: "PAY-MOCK-0998",
            tipo: "PAGAMENTO",
            valor: 120,
            status: "APROVADO",
            usuarioResponsavelId: lucas.id,
          },
        },
        historicos: {
          create: [
            {
              statusAnterior: "CONFIRMADA",
              statusNovo: "CONCLUIDA",
              usuarioResponsavelId: null,
              observacao: "Data e horário da reserva transcorridos.",
            },
          ],
        },
      },
    });

    await prisma.reserva.create({
      data: {
        quadraId: quadraSociety.id,
        praticanteId: fernanda.id,
        inicio: dataRelativa(-1, 16, 0),
        fim: dataRelativa(-1, 17, 0),
        valorTotal: 150,
        status: "CANCELADA",
        justificativa: "Manutenção emergencial nos refletores da quadra.",
        transacoes: {
          create: [
            {
              gatewayTxId: "PAY-MOCK-0999",
              tipo: "PAGAMENTO",
              valor: 150,
              status: "APROVADO",
              usuarioResponsavelId: fernanda.id,
            },
            {
              gatewayTxId: "REF-MOCK0999-00001",
              tipo: "REEMBOLSO",
              valor: 150,
              status: "REEMBOLSADO",
              usuarioResponsavelId: proprietario.id,
            },
          ],
        },
        historicos: {
          create: [
            {
              statusAnterior: "CONFIRMADA",
              statusNovo: "CANCELADA",
              usuarioResponsavelId: proprietario.id,
              observacao: "Manutenção emergencial nos refletores da quadra.",
            },
          ],
        },
        notificacoes: {
          create: {
            usuarioId: fernanda.id,
            titulo: "Reserva cancelada pelo proprietário",
            mensagem:
              "Sua reserva na quadra Arena Central — Society 1 foi cancelada pelo proprietário. Motivo: Manutenção emergencial nos refletores da quadra. Reembolso integral de R$ 150,00 solicitado (código REF-MOCK0999-00001).",
            lida: false,
          },
        },
      },
    });
  }

  console.log("Seed de demonstração (usuários, esportes, quadras e reservas) concluído.");
}

main()
  .catch((erro) => {
    console.error("Erro ao executar seed:", erro);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
