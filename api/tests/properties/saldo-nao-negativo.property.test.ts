import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { aportar } from '../../src/domain/aporte';
import { comprar, excluir } from '../../src/domain/compra-exclusao';
import { alterarItem, criarItem } from '../../src/domain/item';
import { transferir } from '../../src/domain/transferencia';
import { isErroValidacao, Item } from '../../src/domain/tipos';

// Feature: reimplementacao-spec-atualizada, Property 17: Saldo_Disponivel nunca é negativo
// **Validates: Requirements 8.2, 8.3, 8.4**

type Operacao =
  | { tipo: 'criar'; nome: string; valor: number }
  | { tipo: 'alterar'; idx: number; nome: string; valor: number }
  | { tipo: 'aportar'; idx: number; valor: number; origem: 'externa' | 'saldoDisponivel' }
  | { tipo: 'transferir'; idx: number; idx2: number; valor: number }
  | { tipo: 'comprar'; idx: number }
  | { tipo: 'excluir'; idx: number };

// Valores inclusive inválidos (<= 0) e maiores que o saldo, para exercitar rejeições.
const valorArb = fc.double({ min: -10, max: 5000, noNaN: true });
const idxArb = fc.nat(20);
const nomeArb = fc.string({ maxLength: 8 });

const operacaoArb: fc.Arbitrary<Operacao> = fc.oneof(
  fc.record({ tipo: fc.constant('criar' as const), nome: nomeArb, valor: valorArb }),
  fc.record({ tipo: fc.constant('alterar' as const), idx: idxArb, nome: nomeArb, valor: valorArb }),
  fc.record({
    tipo: fc.constant('aportar' as const),
    idx: idxArb,
    valor: valorArb,
    origem: fc.constantFrom('externa' as const, 'saldoDisponivel' as const),
  }),
  fc.record({ tipo: fc.constant('transferir' as const), idx: idxArb, idx2: idxArb, valor: valorArb }),
  fc.record({ tipo: fc.constant('comprar' as const), idx: idxArb }),
  fc.record({ tipo: fc.constant('excluir' as const), idx: idxArb }),
);

describe('Property 17: Saldo_Disponivel nunca é negativo', () => {
  it('após cada operação de uma sequência aleatória o saldo permanece >= 0', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0, max: 5000, noNaN: true }),
        fc.array(operacaoArb, { minLength: 1, maxLength: 60 }),
        (saldoInicial, operacoes) => {
          let saldo = saldoInicial;
          let itens: Item[] = [];
          let proximoId = 1;
          const data = new Date(0).toISOString();

          for (const op of operacoes) {
            const pick = (i: number): Item | undefined =>
              itens.length === 0 ? undefined : itens[i % itens.length];

            switch (op.tipo) {
              case 'criar': {
                const r = criarItem(proximoId, op.nome, op.valor);
                if (!isErroValidacao(r)) {
                  itens.push(r);
                  proximoId++;
                }
                break;
              }
              case 'alterar': {
                const item = pick(op.idx);
                if (!item) break;
                const r = alterarItem(item, op.nome, op.valor, { id: 1, data });
                if (!isErroValidacao(r)) {
                  itens = itens.map((i) => (i.id === item.id ? r.item : i));
                  saldo += r.excedente;
                }
                break;
              }
              case 'aportar': {
                const item = pick(op.idx);
                if (!item) break;
                const r = aportar(item, op.valor, op.origem, saldo, { data });
                if (!isErroValidacao(r)) {
                  itens = itens.map((i) => (i.id === item.id ? r.item : i));
                  saldo = r.saldoDisponivel;
                }
                break;
              }
              case 'transferir': {
                const a = pick(op.idx);
                const b = pick(op.idx2);
                if (!a || !b) break;
                const r = transferir(a, b, op.valor, { data });
                if (!isErroValidacao(r)) {
                  itens = itens.map((i) =>
                    i.id === r.origem.id ? r.origem : i.id === r.destino.id ? r.destino : i,
                  );
                }
                break;
              }
              case 'comprar': {
                const item = pick(op.idx);
                if (!item) break;
                const r = comprar(item, { data });
                if (!isErroValidacao(r)) {
                  itens = itens.map((i) => (i.id === item.id ? r.item : i));
                }
                break;
              }
              case 'excluir': {
                const item = pick(op.idx);
                if (!item) break;
                const r = excluir(item, saldo, { data });
                if (!isErroValidacao(r)) {
                  itens = itens.filter((i) => i.id !== item.id);
                  saldo = r.saldoDisponivel;
                }
                break;
              }
            }

            expect(saldo).toBeGreaterThanOrEqual(0);
          }
        },
      ),
      { numRuns: 200 },
    );
  });

  it('aporte inválido por saldo insuficiente não altera o saldo (exemplo)', () => {
    const item: Item = { id: 1, nome: 'x', valor: 100, valorInvestido: 0, comprado: false };
    const r = aportar(item, 50, 'saldoDisponivel', 10);
    expect(isErroValidacao(r)).toBe(true);
  });
});
