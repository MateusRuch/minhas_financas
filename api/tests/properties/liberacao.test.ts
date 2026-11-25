import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { calcularMeta, isLiberado } from '../../src/domain/item';
import type { Item } from '../../src/domain/tipos';

// Feature: reimplementacao-spec-atualizada, Property 3: Liberação é equivalente à condição de meta
// **Validates: Requirements 2.1, 2.2, 2.3, 2.4**
describe('Property 3: liberação equivale à condição de meta', () => {
  const valorArb = fc.double({ min: 0.01, max: 1_000_000, noNaN: true });

  it('isLiberado(item) <=> valorInvestido >= 2 × valor (comprado = false)', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 1000 }),
        fc.string({ minLength: 1 }),
        valorArb,
        fc.double({ min: 0, max: 3_000_000, noNaN: true }),
        (id, nome, valor, valorInvestido) => {
          const item: Item = { id, nome, valor, valorInvestido, comprado: false };
          expect(isLiberado(item)).toBe(valorInvestido >= 2 * valor);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('cobre a fronteira: valorInvestido exatamente igual à Meta é liberado', () => {
    fc.assert(
      fc.property(valorArb, (valor) => {
        const meta = calcularMeta(valor);
        const base = { id: 1, nome: 'x', valor, comprado: false };
        expect(isLiberado({ ...base, valorInvestido: meta })).toBe(true);
        expect(isLiberado({ ...base, valorInvestido: Math.max(0, meta - Math.max(meta * 1e-9, 1e-9)) })).toBe(
          Math.max(0, meta - Math.max(meta * 1e-9, 1e-9)) >= meta,
        );
      }),
      { numRuns: 100 },
    );
  });
});
