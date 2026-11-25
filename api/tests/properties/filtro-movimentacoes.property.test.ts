import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { filtrarMovimentacoesPorItem } from '../../src/domain/saldos';
import type { Movimentacao, TipoMovimentacao } from '../../src/domain/tipos';

// Feature: reimplementacao-spec-atualizada, Property 18: Filtro de Movimentacoes por Item retorna apenas as movimentações do Item
// **Validates: Requirements 9.3**
describe('Property 18: filtro de Movimentacoes por Item', () => {
  const tipos: TipoMovimentacao[] = [
    'APORTE_EXTERNO',
    'APORTE_SALDO',
    'TRANSFERENCIA',
    'COMPRA',
    'EXCLUSAO',
    'EXCEDENTE',
  ];
  const idItemArb = fc.option(fc.integer({ min: 1, max: 6 }), { nil: null });

  const movimentacaoArb = (id: number): fc.Arbitrary<Movimentacao> =>
    fc.record({
      id: fc.constant(id),
      tipo: fc.constantFrom(...tipos),
      data: fc.constant('2026-01-01T00:00:00.000Z'),
      valor: fc.double({ min: 0.01, max: 1_000_000, noNaN: true }),
      itemOrigemId: idItemArb,
      itemDestinoId: idItemArb,
    });

  const listaArb = fc
    .integer({ min: 0, max: 30 })
    .chain((n) => fc.tuple(...Array.from({ length: n }, (_, i) => movimentacaoArb(i + 1))));

  it('retorna exatamente as Movimentacoes com itemId como origem ou destino, na ordem original', () => {
    fc.assert(
      fc.property(listaArb, fc.integer({ min: 1, max: 8 }), (lista, itemId) => {
        const resultado = filtrarMovimentacoesPorItem(lista, itemId);
        const esperado = lista.filter((m) => m.itemOrigemId === itemId || m.itemDestinoId === itemId);
        expect(resultado).toEqual(esperado);
        for (const m of resultado) {
          expect(m.itemOrigemId === itemId || m.itemDestinoId === itemId).toBe(true);
        }
        const ids = new Set(resultado.map((m) => m.id));
        for (const m of lista) {
          if (!ids.has(m.id)) {
            expect(m.itemOrigemId !== itemId && m.itemDestinoId !== itemId).toBe(true);
          }
        }
      }),
      { numRuns: 100 },
    );
  });
});
