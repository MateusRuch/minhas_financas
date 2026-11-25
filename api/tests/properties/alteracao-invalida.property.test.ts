import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { alterarItem } from '../../src/domain/item';
import { isErroValidacao, Item } from '../../src/domain/tipos';

// Feature: reimplementacao-spec-atualizada, Property 5: Alteração inválida ou em item comprado não modifica o Item
// **Validates: Requirements 3.3, 3.4**

const contexto = { id: 99, data: '2024-01-01T00:00:00.000Z' };

const itemArb = (comprado: boolean): fc.Arbitrary<Item> =>
  fc.record({
    id: fc.integer({ min: 1, max: 1000 }),
    nome: fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
    valor: fc.double({ min: 0.01, max: 100000, noNaN: true }),
    valorInvestido: fc.double({ min: 0, max: 200000, noNaN: true }),
    comprado: fc.constant(comprado),
  });

const valorInvalidoArb = fc.oneof(
  fc.double({ max: 0, noNaN: true }),
  fc.constant(0),
  fc.constant(-0),
  fc.constant(Number.NaN),
);

describe('Property 5: alteração inválida ou em item comprado não modifica o Item', () => {
  it('valor <= 0 em item não comprado é rejeitado e o item permanece idêntico', () => {
    fc.assert(
      fc.property(itemArb(false), fc.string(), valorInvalidoArb, (item, nome, valor) => {
        const antes = structuredClone(item);
        const resultado = alterarItem(item, nome, valor, contexto);
        expect(isErroValidacao(resultado)).toBe(true);
        expect(item).toEqual(antes);
      }),
      { numRuns: 100 },
    );
  });

  it('qualquer alteração em item comprado é rejeitada e o item permanece idêntico', () => {
    fc.assert(
      fc.property(itemArb(true), fc.string(), fc.double({ noNaN: false }), (item, nome, valor) => {
        const antes = structuredClone(item);
        const resultado = alterarItem(item, nome, valor, contexto);
        expect(isErroValidacao(resultado)).toBe(true);
        expect(item).toEqual(antes);
      }),
      { numRuns: 100 },
    );
  });
});
