import type { Item, Movimentacao } from './tipos';

/** Saldo_Final: soma do `valor` de todos os Itens com `comprado = true`. */
export function calcularSaldoFinal(itens: readonly Item[]): number {
  return itens.reduce((soma, item) => (item.comprado ? soma + item.valor : soma), 0);
}

/**
 * Retorna as Movimentacoes em que o Item aparece como origem ou destino,
 * preservando a ordem original.
 */
export function filtrarMovimentacoesPorItem(
  movimentacoes: readonly Movimentacao[],
  itemId: number,
): Movimentacao[] {
  return movimentacoes.filter((m) => m.itemOrigemId === itemId || m.itemDestinoId === itemId);
}

/** Separa os Itens entre comprados e não comprados, sem repetição. */
export function particionarItens(itens: readonly Item[]): {
  comprados: Item[];
  naoComprados: Item[];
} {
  const comprados: Item[] = [];
  const naoComprados: Item[] = [];
  for (const item of itens) {
    (item.comprado ? comprados : naoComprados).push(item);
  }
  return { comprados, naoComprados };
}
