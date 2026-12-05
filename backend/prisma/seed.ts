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

const esportesDemo = ["Tênis", "Padel", "Futebol Society", "Basquete", "Vôlei de Praia"];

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
    regrasUso: "Uso obrigatório de tênis adequado. Proibido consumo de alimentos na quadra.",
    esportes: ["Tênis", "Padel"],
    fotos: ["/courts/tennis-1.jpg", "/courts/padel-1.jpg"],
  },
  {
    nome: "Arena Central — Quadra 2",
    endereco: "Rua das Palmeiras, 120",
    bairro: "Centro",
    cidade: "São Paulo",
    precoHora: 120,
    regrasUso: "Chegue com 10 minutos de antecedência. Cancelamento gratuito até 24h antes.",
    esportes: ["Tênis"],
    fotos: ["/courts/tennis-2.jpg"],
  },
  {
    nome: "Quadra do Parque",
    endereco: "Av. do Parque, 45",
    bairro: "Vila Mariana",
    cidade: "São Paulo",
    precoHora: 80,
    regrasUso: "Chuteira society obrigatória. Não é permitido uso de travas de alumínio.",
    esportes: ["Futebol Society", "Basquete"],
    fotos: ["/courts/futsal-1.jpg", "/courts/basketball-1.jpg"],
  },
  {
    nome: "Sunset Padel Club",
    endereco: "Rua à Beira-Mar, 300",
    bairro: "Copacabana",
    cidade: "Rio de Janeiro",
    precoHora: 150,
    regrasUso: "Raquete disponível para aluguel na recepção. Reserva mínima de 1 hora.",
    esportes: ["Padel"],
    fotos: ["/courts/padel-2.jpg", "/courts/padel-3.jpg"],
  },
  {
    nome: "Arena Rio Norte",
    endereco: "Rua dos Ipês, 88",
    bairro: "Tijuca",
    cidade: "Rio de Janeiro",
    precoHora: 90,
    regrasUso: "Eventos com mais de 10 pessoas precisam de agendamento prévio.",
    esportes: ["Vôlei de Praia"],
    fotos: ["/courts/volleyball-1.jpg"],
  },
  {
    nome: "Mineirão Sport Hall",
    endereco: "Rua Savassi, 210",
    bairro: "Savassi",
    cidade: "Belo Horizonte",
    precoHora: 110,
    regrasUso: "Uso de calçado de sola não marcante. Bebida apenas na área externa.",
    esportes: ["Basquete", "Vôlei de Praia"],
    fotos: ["/courts/basketball-2.jpg"],
  },
  {
    nome: "Curitiba Beach Courts",
    endereco: "Rua do Batel, 510",
    bairro: "Batel",
    cidade: "Curitiba",
    precoHora: 70,
    regrasUso: "Area descoberta; em caso de chuva a reserva pode ser remarcada.",
    esportes: ["Vôlei de Praia"],
    fotos: ["/courts/volleyball-2.jpg"],
  },
  {
    nome: "Porto Alegre Tênis Center",
    endereco: "Rua Moinhos, 77",
    bairro: "Moinhos de Vento",
    cidade: "Porto Alegre",
    precoHora: 130,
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

  const proprietario = await prisma.usuario.findUnique({
    where: { nomeUsuario: "proprietario" },
  });
  if (!proprietario) throw new Error("Usuário proprietário do seed não encontrado");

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
          modoConfirmacao: "AUTOMATICA",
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
          data: demo.fotos.map((url) => ({ quadraId: quadra!.id, ...fotoDemo(url) })),
        });
      }
      console.log(`Fotos atualizadas: ${demo.nome}`);
    }
    quadrasCriadas.set(demo.nome, quadra.id);
  }

  const amanha = new Date();
  amanha.setDate(amanha.getDate() + 1);
  const reservasDemo = [
    { quadra: "Arena Central — Quadra 1", horaInicio: 9, horaFim: 11 },
    { quadra: "Arena Central — Quadra 2", horaInicio: 9, horaFim: 10 },
    { quadra: "Sunset Padel Club", horaInicio: 10, horaFim: 12 },
  ];
  for (const demo of reservasDemo) {
    const quadraId = quadrasCriadas.get(demo.quadra);
    if (!quadraId) continue;
    const existe = await prisma.reserva.count({ where: { quadraId } });
    if (existe) continue;
    const inicio = new Date(amanha);
    inicio.setHours(demo.horaInicio, 0, 0, 0);
    const fim = new Date(amanha);
    fim.setHours(demo.horaFim, 0, 0, 0);
    await prisma.reserva.create({
      data: { quadraId, inicio, fim, status: "CONFIRMADA" },
    });
    console.log(`Reserva criada: ${demo.quadra} (${demo.horaInicio}h–${demo.horaFim}h)`);
  }

  const [lucas, fernanda, rafael] = await Promise.all([
    prisma.usuario.findUnique({ where: { nomeUsuario: "praticante" } }),
    prisma.usuario.findUnique({ where: { nomeUsuario: "fernanda_prat" } }),
    prisma.usuario.findUnique({ where: { nomeUsuario: "rafael_prat" } }),
  ]);
  if (!lucas || !fernanda || !rafael) {
    throw new Error("Usuários praticantes do seed não encontrados.");
  }

  const reservasGestaoDemo = [
    {
      quadra: "Arena Central — Quadra 1",
      praticanteId: lucas.id,
      dia: 2,
      horaInicio: 18,
      horaFim: 19,
      valorTotal: 100,
      status: "AGUARDANDO_CONFIRMACAO",
    },
    {
      quadra: "Arena Central — Quadra 2",
      praticanteId: fernanda.id,
      dia: 3,
      horaInicio: 20,
      horaFim: 21,
      valorTotal: 120,
      status: "CONFIRMADA",
    },
    {
      quadra: "Sunset Padel Club",
      praticanteId: rafael.id,
      dia: 4,
      horaInicio: 17,
      horaFim: 18,
      valorTotal: 150,
      status: "AGUARDANDO_PAGAMENTO",
    },
    {
      quadra: "Quadra do Parque",
      praticanteId: fernanda.id,
      dia: -2,
      horaInicio: 16,
      horaFim: 17,
      valorTotal: 80,
      status: "CANCELADA",
    },
  ];

  for (const [index, demo] of reservasGestaoDemo.entries()) {
    const quadraId = quadrasCriadas.get(demo.quadra);
    if (!quadraId) continue;
    const inicio = dataRelativa(demo.dia, demo.horaInicio);
    const existe = await prisma.reserva.findFirst({
      where: { quadraId, praticanteId: demo.praticanteId, inicio },
    });
    if (existe) continue;

    await prisma.reserva.create({
      data: {
        quadraId,
        praticanteId: demo.praticanteId,
        inicio,
        fim: dataRelativa(demo.dia, demo.horaFim),
        valorTotal: demo.valorTotal,
        status: demo.status,
        ...(demo.status === "CANCELADA"
          ? { justificativa: "Reserva cancelada para demonstração." }
          : {}),
        historicos: {
          create: {
            statusAnterior:
              demo.status === "AGUARDANDO_PAGAMENTO" ? null : "AGUARDANDO_PAGAMENTO",
            statusNovo: demo.status,
            usuarioResponsavelId: demo.praticanteId,
            observacao: "Reserva criada para demonstração.",
          },
        },
        ...(demo.status !== "AGUARDANDO_PAGAMENTO"
          ? {
              transacoes: {
                create: [
                  {
                    gatewayTxId: `PAY-SEED-${index + 1}`,
                    tipo: "PAGAMENTO",
                    valor: demo.valorTotal,
                    status: "APROVADO",
                    usuarioResponsavelId: demo.praticanteId,
                  },
                  ...(demo.status === "CANCELADA"
                    ? [
                        {
                          gatewayTxId: `REF-SEED-${index + 1}`,
                          tipo: "REEMBOLSO",
                          valor: demo.valorTotal,
                          status: "REEMBOLSADO",
                          usuarioResponsavelId: demo.praticanteId,
                        },
                      ]
                    : []),
                ],
              },
            }
          : {}),
        ...(demo.status === "CANCELADA"
          ? {
              notificacoes: {
                create: {
                  usuarioId: demo.praticanteId,
                  titulo: "Reserva cancelada",
                  mensagem: "A reserva foi cancelada e o reembolso foi solicitado.",
                },
              },
            }
          : {}),
      },
    });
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
