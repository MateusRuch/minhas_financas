import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { excluir } from '../../src/domain/compra-exclusao';
import { isErroValidacao, Item } from '../../src/domain/tipos';

// Feature: reimplementacao-spec-atualizada, Property 15: Exclusão de Item_Comprado não altera Item nem Saldo_Disponivel
// **Validates: Requirements 7.3**

const itemCompradoArb: fc.Arbitrary<Item> = fc.record({
  id: fc.integer({ min: 1, max: 1000 }),
  nome: fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
  valor: fc.double({ min: 0.01, max: 100000, noNaN: true }),
  valorInvestido: fc.double({ min: 0, max: 200000, noNaN: true }),
  comprado: fc.constant(true),
});

const saldoArb = fc.double({ min: 0, max: 1_000_000, noNaN: true });

describe('Property 15: exclusão de Item_Comprado é rejeitada', () => {
  it('rejeita com mensagem esperada e mantém Item e Saldo_Disponivel inalterados', () => {
    fc.assert(
      fc.property(itemCompradoArb, saldoArb, (item, saldo) => {
        const itemAntes = structuredClone(item);
        const saldoAntes = saldo;

        const resultado = excluir(item, saldo);

        expect(isErroValidacao(resultado)).toBe(true);
        if (isErroValidacao(resultado)) {
          expect(resultado.mensagem).toBe('item comprado não pode ser excluído');
        }
        expect(item).toEqual(itemAntes);
        expect(saldo).toBe(saldoAntes);
      }),
      { numRuns: 100 },
    );
  });
});
