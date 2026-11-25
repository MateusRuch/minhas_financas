import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { transferir } from '../../src/domain/transferencia';
import { isErroValidacao, type Item } from '../../src/domain/tipos';

// Feature: reimplementacao-spec-atualizada, Property 9: Transferência conserva o total investido e respeita a meta do destino
// **Validates: Requirements 5.1, 5.5**
describe('Property 9: transferência conserva o total investido e respeita a meta do destino', () => {
  // Inteiros evitam ruído de ponto flutuante nas comparações exatas.
  const itemArb = (id: number) =>
    fc
      .integer({ min: 1, max: 100_000 })
      .chain((valor) =>
        fc
          .integer({ min: 0, max: 2 * valor })
          .map((valorInvestido): Item => ({ id, nome: `item-${id}`, valor, valorInvestido, comprado: false })),
      );

  // origem (id 1) com valorInvestido > 0 e valor de transferência em (0, origem.valorInvestido].
  const cenarioArb = fc
    .tuple(itemArb(1).filter((i) => i.valorInvestido > 0), itemArb(2))
    .chain(([origem, destino]) =>
      fc.tuple(
        fc.constant(origem),
        fc.constant(destino),
        fc.integer({ min: 1, max: origem.valorInvestido }),
        fc.integer({ min: 1, max: 1000 }),
      ),
    );

  it('conserva a soma, limita o destino à Meta e registra a Movimentacao correta', () => {
    fc.assert(
      fc.property(cenarioArb, ([origem, destino, valor, idMov]) => {
        const resultado = transferir(origem, destino, valor, {
          idMovimentacao: idMov,
          data: '2024-01-01T00:00:00.000Z',
        });
        expect(isErroValidacao(resultado)).toBe(false);
        if (isErroValidacao(resultado)) return;

        expect(resultado.origem.valorInvestido + resultado.destino.valorInvestido).toBe(
          origem.valorInvestido + destino.valorInvestido,
        );
        expect(resultado.destino.valorInvestido).toBeLessThanOrEqual(2 * destino.valor);
        expect(resultado.origem.valorInvestido).toBeGreaterThanOrEqual(0);

        const excedente = Math.max(destino.valorInvestido + valor - 2 * destino.valor, 0);
        expect(resultado.movimentacoes).toHaveLength(1);
        const mov = resultado.movimentacoes[0];
        if (excedente > 0) {
          expect(resultado.destino.valorInvestido).toBe(2 * destino.valor);
          expect(mov.tipo).toBe('EXCEDENTE');
          expect(mov.valor).toBe(excedente);
          expect(mov.itemOrigemId).toBe(destino.id);
          expect(mov.itemDestinoId).toBe(origem.id);
        } else {
          expect(mov.tipo).toBe('TRANSFERENCIA');
          expect(mov.valor).toBe(valor);
          expect(mov.itemOrigemId).toBe(origem.id);
          expect(mov.itemDestinoId).toBe(destino.id);
        }
      }),
      { numRuns: 200 },
    );
  });

  it('não modifica os Itens de entrada', () => {
    fc.assert(
      fc.property(cenarioArb, ([origem, destino, valor]) => {
        const o = { ...origem };
        const d = { ...destino };
        transferir(origem, destino, valor);
        expect(origem).toEqual(o);
        expect(destino).toEqual(d);
      }),
      { numRuns: 100 },
    );
  });
});
