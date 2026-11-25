import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { calcularSaldoFinal } from '../../src/domain/saldos';
import type { Item } from '../../src/domain/tipos';

// Feature: reimplementacao-spec-atualizada, Property 16: Saldo_Final é a soma dos valores dos Itens_Comprado
// **Validates: Requirements 8.1**

const itemArb: fc.Arbitrary<Item> = fc.record({
  id: fc.integer({ min: 1, max: 1000 }),
  nome: fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
  valor: fc.integer({ min: 1, max: 10_000_000 }).map((centavos) => centavos / 100),
  valorInvestido: fc.double({ min: 0, max: 200000, noNaN: true }),
  comprado: fc.boolean(),
});

describe('Property 16: Saldo_Final é a soma dos valores dos Itens_Comprado', () => {
  it('é igual à soma do valor dos Itens com comprado = true, ignorando os demais e o valorInvestido', () => {
    fc.assert(
      fc.property(fc.array(itemArb, { maxLength: 30 }), (itens) => {
        const copia = structuredClone(itens);
        // Soma em centavos inteiros para a referência ser exata.
        const esperadoCentavos = itens
          .filter((i) => i.comprado)
          .reduce((s, i) => s + Math.round(i.valor * 100), 0);

        const saldo = calcularSaldoFinal(itens);

        expect(Math.abs(saldo - esperadoCentavos / 100)).toBeLessThan(1e-6);
        expect(itens).toEqual(copia);
      }),
      { numRuns: 100 },
    );
  });

  it('lista vazia ou sem Itens_Comprado resulta em 0', () => {
    expect(calcularSaldoFinal([])).toBe(0);
    fc.assert(
      fc.property(fc.array(itemArb, { maxLength: 20 }), (itens) => {
        const naoComprados = itens.map((i) => ({ ...i, comprado: false }));
        expect(calcularSaldoFinal(naoComprados)).toBe(0);
      }),
      { numRuns: 100 },
    );
  });
});
