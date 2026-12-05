export interface ResultadoReembolso {
  aprovado: boolean;
  codigoReembolso: string;
  valorReembolsado: number;
  simulado: boolean;
  mensagem: string;
}

export interface GatewayPagamento {
  solicitarReembolsoIntegral(
    gatewayTxId: string,
    valor: number,
  ): Promise<ResultadoReembolso>;
}

/**
 * Adaptador mockado para abstrair o gateway de pagamento no contexto acadêmico.
 * Não realiza chamadas a APIs externas; apenas simula a solicitação de reembolso integral.
 */
export class GatewayPagamentoMock implements GatewayPagamento {
  async solicitarReembolsoIntegral(
    gatewayTxId: string,
    valor: number,
  ): Promise<ResultadoReembolso> {
    if (!gatewayTxId.trim() || valor < 0) {
      return {
        aprovado: false,
        codigoReembolso: "",
        valorReembolsado: 0,
        simulado: true,
        mensagem: "Dados inválidos para solicitação de reembolso no gateway.",
      };
    }

    const sufixo = gatewayTxId.replace(/[^A-Za-z0-9]/g, "").slice(-8) || "MOCK";
    return {
      aprovado: true,
      codigoReembolso: `REF-${sufixo}-${Date.now().toString().slice(-5)}`,
      valorReembolsado: valor,
      simulado: true,
      mensagem: `Reembolso integral de R$ ${valor.toFixed(2).replace(".", ",")} registrado (gateway simulado).`,
    };
  }
}
