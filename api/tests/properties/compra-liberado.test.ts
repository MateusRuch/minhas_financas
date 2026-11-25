import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { comprar } from '../../src/domain/compra-exclusao';
import { isErroValidacao } from '../../src/domain/tipos';
import type { Item } from '../../src/domain/tipos';

// Feature: reimplementacao-spec-atualizada, Property 12: Compra de Item_Liberado muda o estado e registra Movimentacao
// **Validates: Requirements 6.1**
describe('Property 12: compra de Item_Liberado', () => {
  const nomeArb = fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0);
  const nomePtBrArb = fc.oneof(nomeArb, fc.constantFrom('Cafeteira ção', 'Álbum ôníbus', 'Tênis açaí'));

  // Item_Liberado: comprado = false e valorInvestido >= 2 × valor (inclui a fronteira exata)
  const liberadoArb = fc
    .record({
      id: fc.integer({ min: 1, max: 100_000 }),
      nome: nomePtBrArb,
      valor: fc.double({ min: 0.01, max: 1_000_000, noNaN: true }),
      folga: fc.oneof(fc.constant(0), fc.double({ min: 0, max: 1_000_000, noNaN: true })),
    })
    .map(
      ({ id, nome, valor, folga }): Item => ({
        id,
        nome,
        valor,
        valorInvestido: 2 * valor + folga,
        comprado: false,
      }),
    );

  it('comprado = true e Movimentacao COMPRA com origem = Item e destino nulo', () => {
    fc.assert(
      fc.property(
        liberadoArb,
        fc.integer({ min: 1, max: 100_000 }),
        (item, idMov) => {
          const antes = { ...item };
          const data = '2026-01-02T03:04:05.000Z';
          const r = comprar(item, { idMovimentacao: idMov, data });

          expect(isErroValidacao(r)).toBe(false);
          if (isErroValidacao(r)) return;

          expect(r.item.comprado).toBe(true);
          expect(r.item.id).toBe(item.id);
          expect(r.item.nome).toBe(item.nome);
          expect(r.item.valor).toBe(item.valor);
          expect(r.item.valorInvestido).toBe(item.valorInvestido - item.valor);

          expect(r.movimentacao.tipo).toBe('COMPRA');
          expect(r.movimentacao.itemOrigemId).toBe(item.id);
          expect(r.movimentacao.itemDestinoId).toBeNull();
          expect(r.movimentacao.valor).toBe(item.valor);
          expect(r.movimentacao.id).toBe(idMov);
          expect(r.movimentacao.data).toBe(data);

          // entrada não é mutada
          expect(item).toEqual(antes);
        },
      ),
      { numRuns: 100 },
    );
  });
});
