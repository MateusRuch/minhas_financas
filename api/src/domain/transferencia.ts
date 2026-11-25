import {
  ErroValidacao,
  Item,
  Movimentacao,
  erroValidacao,
} from './tipos';

export interface OpcoesTransferencia {
  /** Id a atribuir à Movimentacao gerada (default 1). */
  idMovimentacao?: number;
  /** Data e hora ISO 8601 da Movimentacao (default: agora). */
  data?: string;
}

export interface ResultadoTransferencia {
  origem: Item;
  destino: Item;
  movimentacoes: Movimentacao[];
}

/**
 * Transfere `valor` do valorInvestido de `origem` para `destino`.
 *
 * - Exige 0 < valor <= origem.valorInvestido (PEND-1).
 * - Limita o destino à sua Meta (2 × valor); o Excedente volta à origem e gera
 *   uma Movimentacao EXCEDENTE (origem = destino da Transferencia,
 *   destino = origem da Transferencia). Sem Excedente, gera TRANSFERENCIA.
 * - Nunca altera o Saldo_Disponivel e não modifica os objetos recebidos.
 */
export function transferir(
  origem: Item,
  destino: Item,
  valor: number,
  opcoes: OpcoesTransferencia = {},
): ResultadoTransferencia | ErroValidacao {
  if (origem.id === destino.id) {
    return erroValidacao('item de origem e destino devem ser diferentes');
  }
  if (typeof valor !== 'number' || !Number.isFinite(valor) || valor <= 0) {
    return erroValidacao('valor da transferência deve ser maior que zero');
  }
  if (origem.comprado || destino.comprado) {
    return erroValidacao('item comprado não pode participar de transferência');
  }
  if (valor > origem.valorInvestido) {
    return erroValidacao(
      'valor da transferência excede o valor investido do item de origem',
    );
  }

  const meta = 2 * destino.valor;
  const total = destino.valorInvestido + valor;
  const excedente = total > meta ? total - meta : 0;

  const novoDestino: Item = { ...destino, valorInvestido: total - excedente };
  const novaOrigem: Item = {
    ...origem,
    valorInvestido: origem.valorInvestido - valor + excedente,
  };

  const id = opcoes.idMovimentacao ?? 1;
  const data = opcoes.data ?? new Date().toISOString();

  const movimentacao: Movimentacao =
    excedente > 0
      ? {
          id,
          tipo: 'EXCEDENTE',
          data,
          valor: excedente,
          itemOrigemId: destino.id,
          itemDestinoId: origem.id,
        }
      : {
          id,
          tipo: 'TRANSFERENCIA',
          data,
          valor,
          itemOrigemId: origem.id,
          itemDestinoId: destino.id,
        };

  return { origem: novaOrigem, destino: novoDestino, movimentacoes: [movimentacao] };
}
