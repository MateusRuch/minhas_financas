import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { aportar } from '../../src/domain/aporte';
import { isErroValidacao, type Item } from '../../src/domain/tipos';

// Feature: reimplementacao-spec-atualizada, Property 6: Aporte válido respeita o limite da meta
// **Validates: Requirements 4.1, 4.6**
describe('Property 6: aporte válido respeita o limite da meta', () => {
  // Inteiros evitam ruído de ponto flutuante nas comparações exatas.
  const itemArb = fc
    .record({
      id: fc.integer({ min: 1, max: 1000 }),
      nome: fc.string({ minLength: 1 }),
      valor: fc.integer({ min: 1, max: 100_000 }),
    })
    .chain((base) =>
      fc
        .integer({ min: 0, max: 2 * base.valor })
        .map((valorInvestido): Item => ({ ...base, valorInvestido, comprado: false })),
    );

  it('valorInvestido final = min(inicial + valor, Meta); excedente vai ao saldo e gera EXCEDENTE', () => {
    fc.assert(
      fc.property(
        itemArb,
        fc.integer({ min: 1, max: 300_000 }),
        fc.constantFrom('externa', 'saldoDisponivel' as const),
        fc.integer({ min: 0, max: 500_000 }),
        fc.integer({ min: 1, max: 1000 }),
        (item, valor, origem, saldoExtra, proximoId) => {
          const origemTipada = origem as 'externa' | 'saldoDisponivel';
          // Garante saldo suficiente quando a origem é o saldo.
          const saldoInicial = origemTipada === 'saldoDisponivel' ? valor + saldoExtra : saldoExtra;
          const resultado = aportar(item, valor, origemTipada, saldoInicial, {
            proximoIdMovimentacao: proximoId,
            data: '2024-01-01T00:00:00.000Z',
          });
          expect(isErroValidacao(resultado)).toBe(false);
          if (isErroValidacao(resultado)) return;

          const meta = 2 * item.valor;
          const total = item.valorInvestido + valor;
          const excedente = Math.max(total - meta, 0);
          const debito = origemTipada === 'saldoDisponivel' ? valor : 0;

          expect(resultado.item.valorInvestido).toBe(Math.min(total, meta));
          expect(resultado.item.valorInvestido).toBeLessThanOrEqual(meta);
          expect(resultado.saldoDisponivel).toBe(saldoInicial - debito + excedente);

          const excedentes = resultado.movimentacoes.filter((m) => m.tipo === 'EXCEDENTE');
          if (excedente > 0) {
            expect(excedentes).toHaveLength(1);
            expect(excedentes[0].valor).toBe(excedente);
            expect(excedentes[0].itemOrigemId).toBe(item.id);
            expect(excedentes[0].itemDestinoId).toBeNull();
          } else {
            expect(excedentes).toHaveLength(0);
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  it('não modifica o Item de entrada', () => {
    fc.assert(
      fc.property(itemArb, fc.integer({ min: 1, max: 300_000 }), (item, valor) => {
        const copia = { ...item };
        aportar(item, valor, 'externa', 0);
        expect(item).toEqual(copia);
      }),
      { numRuns: 100 },
    );
  });
});
