// Feature: reimplementacao-spec-atualizada, Property 4: Alteração de valor recalcula meta e limita o excedente ao Saldo_Disponivel
// **Validates: Requirements 3.1, 3.2**
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { alterarItem, calcularMeta, criarItem } from '../../src/domain/item';
import { isErroValidacao } from '../../src/domain/tipos';

const valorArb = fc.integer({ min: 1, max: 100000 });
const nomeArb = fc.string({ minLength: 1, maxLength: 20 }).filter((s) => s.trim().length > 0);

describe('Property 4: alteração de valor', () => {
  it('recalcula a meta, limita o valorInvestido e devolve o excedente', () => {
    fc.assert(
      fc.property(
        nomeArb,
        valorArb,
        fc.integer({ min: 0, max: 400000 }),
        nomeArb,
        valorArb,
        fc.integer({ min: 1, max: 1000 }),
        (nome, valor, investidoBruto, novoNome, novoValor, idMov) => {
          const criado = criarItem(1, nome, valor);
          if (isErroValidacao(criado)) throw new Error('criação inválida');
          const investido = Math.min(investidoBruto, calcularMeta(valor));
          const item = { ...criado, valorInvestido: investido };
          const data = '2024-01-01T00:00:00.000Z';

          const r = alterarItem(item, novoNome, novoValor, { id: idMov, data });
          if (isErroValidacao(r)) throw new Error('alteração deveria ser válida');

          const novaMeta = calcularMeta(novoValor);
          const excedenteEsperado = Math.max(0, investido - novaMeta);

          expect(calcularMeta(r.item.valor)).toBe(2 * novoValor);
          expect(r.item.valor).toBe(novoValor);
          expect(r.excedente).toBe(excedenteEsperado);
          expect(r.item.valorInvestido).toBe(Math.min(investido, novaMeta));
          expect(r.item.valorInvestido).toBeLessThanOrEqual(novaMeta);
          expect(r.item.comprado).toBe(false);

          if (excedenteEsperado > 0) {
            expect(r.item.valorInvestido).toBe(novaMeta);
            expect(r.movimentacaoExcedente).toMatchObject({
              id: idMov,
              tipo: 'EXCEDENTE',
              valor: excedenteEsperado,
              itemOrigemId: item.id,
              itemDestinoId: null,
            });
          } else {
            expect(r.movimentacaoExcedente).toBeUndefined();
          }
        },
      ),
      { numRuns: 100 },
    );
  });
});
