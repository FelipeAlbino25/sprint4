export interface ResultadoEnvioNotificacao {
  enviado: boolean;
  canal: string;
  simulado: boolean;
}

export interface ServicoNotificacao {
  enviarCanaisExternos(
    usuarioId: number,
    titulo: string,
    mensagem: string,
  ): Promise<ResultadoEnvioNotificacao>;
}

/**
 * Adaptador mockado para abstrair o serviço externo de notificação (e-mail/push).
 * Não dispara envios reais; apenas confirma o encaminhamento simulado.
 */
export class ServicoNotificacaoMock implements ServicoNotificacao {
  async enviarCanaisExternos(
    usuarioId: number,
    titulo: string,
    mensagem: string,
  ): Promise<ResultadoEnvioNotificacao> {
    if (!usuarioId || !titulo.trim() || !mensagem.trim()) {
      return { enviado: false, canal: "MOCK_EXTERNOS", simulado: true };
    }

    return {
      enviado: true,
      canal: "MOCK_EXTERNOS",
      simulado: true,
    };
  }
}
