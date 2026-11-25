import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { aportar } from '../../src/domain/aporte';
import { isErroValidacao, type Item } from '../../src/domain/tipos';

// Feature: reimplementacao-spec-atualizada, Property 7: Aporte registra a Movimentacao correspondente à origem
// **Validates: Requirements 4.3, 4.4**
describe('Property 7: Aporte registra a Movimentacao correspondente à origem', () => {
  // Valores inteiros evitam ruído de ponto flutuante nas comparações exatas.
  const itemArb = fc
    .record({
      id: fc.integer({ min: 1, max: 1000 }),
      nome: fc.string({ minLength: 1 }),
      valor: fc.integer({ min: 1, max: 100_000 }),
    })
    .chain(({ id, nome, valor }) =>
      fc
        .integer({ min: 0, max: 2 * valor })
        .map((valorInvestido): Item => ({ id, nome, valor, valorInvestido, comprado: false })),
    );
  const valorAporteArb = fc.integer({ min: 1, max: 300_000 });
  const saldoArb = fc.integer({ min: 0, max: 500_000 });
  const idMovArb = fc.integer({ min: 1, max: 10_000 });

  it('origem externa gera APORTE_EXTERNO (origem nula, destino = item) e não debita o saldo', () => {
    fc.assert(
      fc.property(itemArb, valorAporteArb, saldoArb, idMovArb, (item, valor, saldo, idMov) => {
        const r = aportar(item, valor, 'externa', saldo, { proximoIdMovimentacao: idMov });
        expect(isErroValidacao(r)).toBe(false);
        if (isErroValidacao(r)) return;
        const mov = r.movimentacoes[0];
        expect(mov.tipo).toBe('APORTE_EXTERNO');
        expect(mov.valor).toBe(valor);
        expect(mov.itemOrigemId).toBeNull();
        expect(mov.itemDestinoId).toBe(item.id);
        expect(r.movimentacoes.filter((m) => m.tipo === 'APORTE_EXTERNO')).toHaveLength(1);
        const excedente = Math.max(item.valorInvestido + valor - 2 * item.valor, 0);
        expect(r.saldoDisponivel).toBe(saldo + excedente);
      }),
      { numRuns: 100 },
    );
  });

  it('origem saldoDisponivel gera APORTE_SALDO e reduz o saldo exatamente pelo valor (mais o excedente devolvido)', () => {
    fc.assert(
      fc.property(
        itemArb,
        valorAporteArb,
        fc.integer({ min: 0, max: 500_000 }),
        idMovArb,
        (item, valor, extra, idMov) => {
          const saldo = valor + extra; // garante saldo suficiente
          const r = aportar(item, valor, 'saldoDisponivel', saldo, { proximoIdMovimentacao: idMov });
          expect(isErroValidacao(r)).toBe(false);
          if (isErroValidacao(r)) return;
          const mov = r.movimentacoes[0];
          expect(mov.tipo).toBe('APORTE_SALDO');
          expect(mov.valor).toBe(valor);
          expect(mov.itemOrigemId).toBeNull();
          expect(mov.itemDestinoId).toBe(item.id);
          const excedente = Math.max(item.valorInvestido + valor - 2 * item.valor, 0);
          // Saldo reduzido exatamente pelo valor; o excedente é devolvido separadamente (Property 6).
          expect(r.saldoDisponivel).toBe(saldo - valor + excedente);
        },
      ),
      { numRuns: 100 },
    );
  });
});
