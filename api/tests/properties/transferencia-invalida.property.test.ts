import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { transferir } from '../../src/domain/transferencia';
import { isErroValidacao, Item } from '../../src/domain/tipos';

// Feature: reimplementacao-spec-atualizada, Property 10: Transferência inválida não altera nenhum dos dois Itens
// **Validates: Requirements 5.2, 5.3, 5.4**

const itemArb = (comprado: boolean, id?: number): fc.Arbitrary<Item> =>
  fc.record({
    id: id === undefined ? fc.integer({ min: 1, max: 1000 }) : fc.constant(id),
    nome: fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0),
    valor: fc.double({ min: 0.01, max: 100000, noNaN: true }),
    valorInvestido: fc.double({ min: 0, max: 200000, noNaN: true }),
    comprado: fc.constant(comprado),
  });

// Par com ids distintos.
const parArb = (compradoOrigem: boolean, compradoDestino: boolean): fc.Arbitrary<[Item, Item]> =>
  fc
    .tuple(itemArb(compradoOrigem), itemArb(compradoDestino))
    .filter(([a, b]) => a.id !== b.id);

const valorPositivoArb = fc.double({ min: 0.01, max: 300000, noNaN: true });

const valorInvalidoArb = fc.oneof(
  fc.double({ max: 0, noNaN: true }),
  fc.constant(0),
  fc.constant(-0),
  fc.constant(Number.NaN),
  fc.constant(Number.POSITIVE_INFINITY),
  fc.constant(Number.NEGATIVE_INFINITY),
);

function verificaRejeicao(origem: Item, destino: Item, valor: number): void {
  const origemAntes = structuredClone(origem);
  const destinoAntes = structuredClone(destino);
  const resultado = transferir(origem, destino, valor);
  expect(isErroValidacao(resultado)).toBe(true);
  expect(origem).toEqual(origemAntes);
  expect(destino).toEqual(destinoAntes);
}

describe('Property 10: transferência inválida não altera nenhum dos dois Itens', () => {
  it('mesmo item como origem e destino é rejeitado', () => {
    fc.assert(
      fc.property(
        itemArb(false),
        fc.string({ minLength: 1 }),
        valorPositivoArb,
        (origem, nome, valor) => {
          const destino: Item = { ...origem, nome };
          verificaRejeicao(origem, destino, valor);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('valor <= 0 (ou não finito) é rejeitado', () => {
    fc.assert(
      fc.property(parArb(false, false), valorInvalidoArb, ([origem, destino], valor) => {
        verificaRejeicao(origem, destino, valor);
      }),
      { numRuns: 100 },
    );
  });

  it('origem ou destino comprado é rejeitado', () => {
    fc.assert(
      fc.property(
        parArb(false, false),
        fc.constantFrom<[boolean, boolean]>([true, false], [false, true], [true, true]),
        valorPositivoArb,
        ([a, b], [compradoOrigem, compradoDestino], valor) => {
          verificaRejeicao(
            { ...a, comprado: compradoOrigem },
            { ...b, comprado: compradoDestino },
            valor,
          );
        },
      ),
      { numRuns: 100 },
    );
  });

  it('valor maior que o valorInvestido da origem é rejeitado', () => {
    fc.assert(
      fc.property(
        parArb(false, false),
        fc.double({ min: 0.01, max: 1000, noNaN: true }),
        ([origem, destino], extra) => {
          const valor = origem.valorInvestido + extra;
          fc.pre(valor > origem.valorInvestido);
          verificaRejeicao(origem, destino, valor);
        },
      ),
      { numRuns: 100 },
    );
  });
});
