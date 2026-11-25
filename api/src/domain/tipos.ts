export interface Item {
  id: number;
  nome: string;
  valor: number;
  valorInvestido: number;
  comprado: boolean;
}

export type TipoMovimentacao =
  | 'APORTE_EXTERNO'
  | 'APORTE_SALDO'
  | 'TRANSFERENCIA'
  | 'COMPRA'
  | 'EXCLUSAO'
  | 'EXCEDENTE';

export interface Movimentacao {
  id: number;
  tipo: TipoMovimentacao;
  /** ISO 8601 com data e hora (PEND-5), ex.: 2026-11-25T14:32:10.000Z */
  data: string;
  valor: number;
  itemOrigemId: number | null;
  itemDestinoId: number | null;
}

export type OrigemAporte = 'externa' | 'saldoDisponivel';

export interface EstadoPersistido {
  itens: Item[];
  movimentacoes: Movimentacao[];
  saldoDisponivel: number;
  proximoIdItem: number;
  proximoIdMovimentacao: number;
}

/** Resultado de uma operação de domínio rejeitada por regra de negócio. */
export interface ErroValidacao {
  erro: true;
  mensagem: string;
}

/** Corpo de resposta da API em caso de erro. */
export interface ErroApi {
  mensagem: string;
}

export function erroValidacao(mensagem: string): ErroValidacao {
  return { erro: true, mensagem };
}

export function isErroValidacao(valor: unknown): valor is ErroValidacao {
  return (
    typeof valor === 'object' &&
    valor !== null &&
    (valor as { erro?: unknown }).erro === true &&
    typeof (valor as { mensagem?: unknown }).mensagem === 'string'
  );
}
