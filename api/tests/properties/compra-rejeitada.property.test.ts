import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { comprar } from '../../src/domain/compra-exclusao';
import { isErroValidacao, Item } from '../../src/domain/tipos';

// Feature: reimplementacao-spec-atualizada, Property 13: Compra fora das condições não altera o Item
// **Validates: Requirements 6.2, 6.3**

const baseArb = {
  id: fc.integer({ min: 1, max: 1000 }),
  nome: fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
  valor: fc.double({ min: 0.01, max: 100000, noNaN: true }),
};

// Item em andamento: não comprado e valorInvestido < 2 × valor.
const emAndamentoArb: fc.Arbitrary<Item> = fc
  .record({
    ...baseArb,
    valorInvestido: fc.double({ min: 0, max: 200000, noNaN: true }),
    comprado: fc.constant(false),
  })
  .filter((i) => i.valorInvestido < 2 * i.valor);

// Item já comprado, com qualquer valorInvestido (inclusive acima de 2 × valor).
const compradoArb: fc.Arbitrary<Item> = fc.record({
  ...baseArb,
  valorInvestido: fc.double({ min: 0, max: 400000, noNaN: true }),
  comprado: fc.constant(true),
});

function verificaRejeicao(item: Item): void {
  const antes = structuredClone(item);
  const resultado = comprar(item);
  expect(isErroValidacao(resultado)).toBe(true);
  expect(item).toEqual(antes);
}

describe('Property 13: Compra fora das condições não altera o Item', () => {
  it('rejeita Item em andamento (valorInvestido < 2 × valor) sem alterá-lo', () => {
    fc.assert(fc.property(emAndamentoArb, verificaRejeicao), { numRuns: 100 });
  });

  it('rejeita Item já comprado sem alterá-lo', () => {
    fc.assert(fc.property(compradoArb, verificaRejeicao), { numRuns: 100 });
  });

  it('rejeita no limite: valorInvestido logo abaixo de 2 × valor', () => {
    const item: Item = { id: 1, nome: 'x', valor: 100, valorInvestido: 199.99, comprado: false };
    verificaRejeicao(item);
  });
});
