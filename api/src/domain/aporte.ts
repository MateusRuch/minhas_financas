import {
  erroValidacao,
  type ErroValidacao,
  type Item,
  type Movimentacao,
  type OrigemAporte,
} from './tipos';

export interface OpcoesAporte {
  /** Id da primeira Movimentacao gerada; as seguintes usam ids consecutivos. */
  proximoIdMovimentacao?: number;
  /** Data e hora do registro (ISO 8601). Padrão: agora. */
  data?: string;
}

export interface ResultadoAporte {
  item: Item;
  saldoDisponivel: number;
  movimentacoes: Movimentacao[];
}

/**
 * Aporta `valor` em um Item_Nao_Comprado.
 *
 * - `origem` `saldoDisponivel` debita o valor do Saldo_Disponivel.
 * - O `valorInvestido` é limitado à Meta (2 × valor); o Excedente volta ao
 *   Saldo_Disponivel e gera Movimentacao EXCEDENTE. Em Item_Liberado o valor
 *   integral é Excedente (PEND-3).
 * - Em caso de erro, nenhuma entrada é modificada.
 */
export function aportar(
  item: Item,
  valor: number,
  origem: OrigemAporte,
  saldoDisponivelAtual: number,
  opcoes: OpcoesAporte = {},
): ResultadoAporte | ErroValidacao {
  if (item.comprado) {
    return erroValidacao('item comprado não pode receber aporte');
  }
  if (typeof valor !== 'number' || !Number.isFinite(valor) || valor <= 0) {
    return erroValidacao('o valor do aporte deve ser maior que zero');
  }
  if (origem !== 'externa' && origem !== 'saldoDisponivel') {
    return erroValidacao('origem do aporte inválida');
  }
  if (origem === 'saldoDisponivel' && valor > saldoDisponivelAtual) {
    return erroValidacao('saldo disponível insuficiente para o aporte');
  }

  const meta = 2 * item.valor;
  const total = item.valorInvestido + valor;
  const valorInvestido = Math.min(total, meta);
  const excedente = Math.max(total - meta, 0);

  const data = opcoes.data ?? new Date().toISOString();
  let proximoId = opcoes.proximoIdMovimentacao ?? 1;

  const movimentacoes: Movimentacao[] = [
    {
      id: proximoId++,
      tipo: origem === 'externa' ? 'APORTE_EXTERNO' : 'APORTE_SALDO',
      data,
      valor,
      itemOrigemId: null,
      itemDestinoId: item.id,
    },
  ];

  if (excedente > 0) {
    movimentacoes.push({
      id: proximoId++,
      tipo: 'EXCEDENTE',
      data,
      valor: excedente,
      itemOrigemId: item.id,
      itemDestinoId: null,
    });
  }

  const debito = origem === 'saldoDisponivel' ? valor : 0;

  return {
    item: { ...item, valorInvestido },
    saldoDisponivel: saldoDisponivelAtual - debito + excedente,
    movimentacoes,
  };
}
