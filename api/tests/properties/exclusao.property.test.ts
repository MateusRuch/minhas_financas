import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { excluir } from '../../src/domain/compra-exclusao';
import { isErroValidacao, Item } from '../../src/domain/tipos';

// Feature: reimplementacao-spec-atualizada, Property 14: Exclusão de Item_Nao_Comprado devolve o valor investido ao Saldo_Disponivel
// **Validates: Requirements 7.1, 7.2**

const itemNaoCompradoArb: fc.Arbitrary<Item> = fc.record({
  id: fc.integer({ min: 1, max: 1000 }),
  nome: fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
  valor: fc.double({ min: 0.01, max: 100000, noNaN: true }),
  valorInvestido: fc.double({ min: 0, max: 200000, noNaN: true }),
  comprado: fc.constant(false),
});

const saldoArb = fc.double({ min: 0, max: 1_000_000, noNaN: true });

describe('Property 14: exclusão de Item_Nao_Comprado devolve o valor investido ao Saldo_Disponivel', () => {
  it('saldo final = saldo inicial + valorInvestido e Movimentacao EXCLUSAO com origem no Item e destino nulo', () => {
    fc.assert(
      fc.property(
        itemNaoCompradoArb,
        saldoArb,
        fc.integer({ min: 1, max: 100000 }),
        (item, saldo, idMov) => {
          const itemAntes = structuredClone(item);
          const data = new Date(0).toISOString();
          const resultado = excluir(item, saldo, { idMovimentacao: idMov, data });

          expect(isErroValidacao(resultado)).toBe(false);
          if (isErroValidacao(resultado)) return;

          expect(resultado.saldoDisponivel).toBe(saldo + item.valorInvestido);
          expect(resultado.movimentacao.tipo).toBe('EXCLUSAO');
          expect(resultado.movimentacao.valor).toBe(item.valorInvestido);
          expect(resultado.movimentacao.itemOrigemId).toBe(item.id);
          expect(resultado.movimentacao.itemDestinoId).toBeNull();
          // O domínio não muta o Item; a rota o remove da lista.
          expect(item).toEqual(itemAntes);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('Item_Liberado (valorInvestido >= 2 × valor) também devolve o valor investido', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.01, max: 100000, noNaN: true }),
        saldoArb,
        (valor, saldo) => {
          const item: Item = { id: 1, nome: 'x', valor, valorInvestido: 2 * valor, comprado: false };
          const resultado = excluir(item, saldo);
          expect(isErroValidacao(resultado)).toBe(false);
          if (isErroValidacao(resultado)) return;
          expect(resultado.saldoDisponivel).toBe(saldo + 2 * valor);
          expect(resultado.movimentacao.tipo).toBe('EXCLUSAO');
        },
      ),
      { numRuns: 100 },
    );
  });
});
