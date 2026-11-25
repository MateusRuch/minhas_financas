import {
  ErroValidacao,
  Item,
  Movimentacao,
  erroValidacao,
} from './tipos';

/** Opções para gerar a Movimentacao; a rota atribui o id definitivo e a data. */
export interface OpcoesMovimentacao {
  idMovimentacao?: number;
  /** ISO 8601 com data e hora (PEND-5). */
  data?: string;
}

function isLiberado(item: Item): boolean {
  return !item.comprado && item.valorInvestido >= 2 * item.valor;
}

/**
 * Compra de um Item_Liberado (Req. 6.1 a 6.3, 6.6).
 * PEND-2: valorInvestido final = valorInvestido - valor.
 * Nenhuma operação do domínio volta `comprado` para false.
 */
export function comprar(
  item: Item,
  opcoes: OpcoesMovimentacao = {},
): { item: Item; movimentacao: Movimentacao } | ErroValidacao {
  if (item.comprado) {
    return erroValidacao('item comprado não pode ser comprado novamente');
  }
  if (!isLiberado(item)) {
    return erroValidacao('item não está liberado para compra');
  }

  const itemComprado: Item = {
    ...item,
    comprado: true,
    valorInvestido: item.valorInvestido - item.valor,
  };
  const movimentacao: Movimentacao = {
    id: opcoes.idMovimentacao ?? 0,
    tipo: 'COMPRA',
    data: opcoes.data ?? new Date().toISOString(),
    valor: item.valor,
    itemOrigemId: item.id,
    itemDestinoId: null,
  };
  return { item: itemComprado, movimentacao };
}

/**
 * Exclusão de um Item_Nao_Comprado (Req. 7.1 a 7.3).
 * O valorInvestido volta ao Saldo_Disponivel. O chamador remove o Item da lista.
 */
export function excluir(
  item: Item,
  saldoDisponivelAtual: number,
  opcoes: OpcoesMovimentacao = {},
): { saldoDisponivel: number; movimentacao: Movimentacao } | ErroValidacao {
  if (item.comprado) {
    return erroValidacao('item comprado não pode ser excluído');
  }

  const movimentacao: Movimentacao = {
    id: opcoes.idMovimentacao ?? 0,
    tipo: 'EXCLUSAO',
    data: opcoes.data ?? new Date().toISOString(),
    valor: item.valorInvestido,
    itemOrigemId: item.id,
    itemDestinoId: null,
  };
  return {
    saldoDisponivel: saldoDisponivelAtual + item.valorInvestido,
    movimentacao,
  };
}
