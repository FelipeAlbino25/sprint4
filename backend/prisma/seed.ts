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
];

async function main() {
  for (const usuario of usuariosDemo) {
    await prisma.usuario.upsert({
      where: { nomeUsuario: usuario.nomeUsuario },
      update: {},
      create: usuario,
    });
  }
  console.log("Seed de usuários de demonstração concluído.");
}

main()
  .catch((erro) => {
    console.error("Erro ao executar seed:", erro);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

