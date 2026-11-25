import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { calcularMeta, criarItem } from '../../src/domain/item';
import { isErroValidacao } from '../../src/domain/tipos';

// Feature: reimplementacao-spec-atualizada, Property 1: Criação de item inicializa estado e calcula meta
describe('Property 1: Criação de item inicializa estado e calcula meta', () => {
  // nome com ao menos um caractere não-espaço, possivelmente cercado de espaços
  const nomeArb = fc
    .tuple(
      fc.stringMatching(/^[ \t]{0,3}$/),
      fc.string({ minLength: 1, maxLength: 30 }).filter((s) => s.trim().length > 0),
      fc.stringMatching(/^[ \t]{0,3}$/),
    )
    .map(([a, b, c]) => a + b + c);
  const valorArb = fc.double({ min: 0.01, max: 1e9, noNaN: true });

  /**
   * **Validates: Requirements 1.2, 1.4**
   */
  it('inicializa valorInvestido=0, comprado=false e meta = 2 × valor', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 1_000_000 }), nomeArb, valorArb, (id, nome, valor) => {
        const resultado = criarItem(id, nome, valor);
        expect(isErroValidacao(resultado)).toBe(false);
        if (isErroValidacao(resultado)) return;
        expect(resultado.id).toBe(id);
        expect(resultado.nome).toBe(nome.trim());
        expect(resultado.valor).toBe(valor);
        expect(resultado.valorInvestido).toBe(0);
        expect(resultado.comprado).toBe(false);
        expect(calcularMeta(resultado.valor)).toBe(2 * valor);
      }),
      { numRuns: 100 },
    );
  });
});
