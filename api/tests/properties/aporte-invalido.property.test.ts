import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { aportar } from '../../src/domain/aporte';
import { isErroValidacao, Item } from '../../src/domain/tipos';

// Feature: reimplementacao-spec-atualizada, Property 8: Aporte inválido não altera Item nem Saldo_Disponivel
// **Validates: Requirements 4.2, 4.5, 4.7**

const itemArb = (comprado: boolean): fc.Arbitrary<Item> =>
  fc.record({
    id: fc.integer({ min: 1, max: 1000 }),
    nome: fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
    valor: fc.double({ min: 0.01, max: 100000, noNaN: true }),
    valorInvestido: fc.double({ min: 0, max: 200000, noNaN: true }),
    comprado: fc.constant(comprado),
  });

const saldoArb = fc.double({ min: 0, max: 1_000_000, noNaN: true });
const origemArb = fc.constantFrom('externa' as const, 'saldoDisponivel' as const);

const valorNaoPositivoArb = fc.oneof(
  fc.double({ max: 0, noNaN: true }),
  fc.constant(0),
  fc.constant(-0),
  fc.constant(Number.NaN),
);

describe('Property 8: aporte inválido não altera Item nem Saldo_Disponivel', () => {
  it('valor <= 0 é rejeitado e Item e saldo permanecem inalterados', () => {
    fc.assert(
      fc.property(itemArb(false), valorNaoPositivoArb, origemArb, saldoArb, (item, valor, origem, saldo) => {
        const itemAntes = structuredClone(item);
        const resultado = aportar(item, valor, origem, saldo);
        expect(isErroValidacao(resultado)).toBe(true);
        expect(item).toEqual(itemAntes);
      }),
      { numRuns: 100 },
    );
  });

  it('origem saldoDisponivel com valor > saldo é rejeitada e nada é alterado', () => {
    fc.assert(
      fc.property(
        itemArb(false),
        saldoArb,
        fc.double({ min: 0.01, max: 1_000_000, noNaN: true }),
        (item, saldo, extra) => {
          const valor = saldo + extra;
          fc.pre(valor > saldo);
          const itemAntes = structuredClone(item);
          const resultado = aportar(item, valor, 'saldoDisponivel', saldo);
          expect(isErroValidacao(resultado)).toBe(true);
          expect(item).toEqual(itemAntes);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('aporte em Item_Comprado é rejeitado e Item e saldo permanecem inalterados', () => {
    fc.assert(
      fc.property(
        itemArb(true),
        fc.double({ min: 0.01, max: 100000, noNaN: true }),
        origemArb,
        saldoArb,
        (item, valor, origem, saldo) => {
          const itemAntes = structuredClone(item);
          const resultado = aportar(item, valor, origem, saldo);
          expect(isErroValidacao(resultado)).toBe(true);
          expect(item).toEqual(itemAntes);
        },
      ),
      { numRuns: 100 },
    );
  });
});
