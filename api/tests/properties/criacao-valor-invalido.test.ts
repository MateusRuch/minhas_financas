import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { criarItem } from '../../src/domain/item';
import { isErroValidacao } from '../../src/domain/tipos';

// Feature: reimplementacao-spec-atualizada, Property 2: Criação com valor inválido é rejeitada
describe('Property 2: Criação com valor inválido é rejeitada', () => {
  /**
   * **Validates: Requirements 1.3**
   */
  it('rejeita qualquer valor <= 0 com erro de validação e não cria Item', () => {
    const nomeValido = fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0);
    const valorInvalido = fc.oneof(
      fc.double({ max: 0, noNaN: true }),
      fc.integer({ max: 0 }),
      fc.constant(0),
      fc.constant(-0),
    );

    fc.assert(
      fc.property(fc.integer({ min: 1 }), nomeValido, valorInvalido, (id, nome, valor) => {
        const resultado = criarItem(id, nome, valor);
        expect(isErroValidacao(resultado)).toBe(true);
        expect(resultado).not.toHaveProperty('valorInvestido');
      }),
      { numRuns: 100 },
    );
  });
});
