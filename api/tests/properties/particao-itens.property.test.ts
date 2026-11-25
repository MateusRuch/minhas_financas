import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fc from 'fast-check';
import express from 'express';
import type { AddressInfo } from 'net';
import type { Server } from 'http';
import { particionarItens } from '../../src/domain/saldos';
import { criarRouterItens, RepositorioEstado } from '../../src/rotas/itens';
import { criarRouterSaldos } from '../../src/rotas/saldos';
import { EstadoPersistido, Item } from '../../src/domain/tipos';

// Feature: reimplementacao-spec-atualizada, Property 19: Partição de Itens entre /itens e /comprados
// **Validates: Requirements 10.2, 10.3**

// Lista de Itens com ids únicos e flag `comprado` variado.
const itensArb: fc.Arbitrary<Item[]> = fc
  .array(
    fc.record({
      nome: fc.string({ minLength: 1, maxLength: 10 }),
      valor: fc.double({ min: 0.01, max: 100000, noNaN: true }),
      valorInvestido: fc.double({ min: 0, max: 100000, noNaN: true }),
      comprado: fc.boolean(),
    }),
    { maxLength: 20 },
  )
  .map((lista) => lista.map((x, i) => ({ id: i + 1, ...x })));

const ordenar = (lista: Item[]) => [...lista].sort((a, b) => a.id - b.id);

describe('Property 19: partição de Itens entre /itens e /comprados', () => {
  it('domínio: particionarItens separa por `comprado` e reconstitui a lista sem repetição', () => {
    fc.assert(
      fc.property(itensArb, (itens) => {
        const { comprados, naoComprados } = particionarItens(itens);
        expect(naoComprados).toEqual(itens.filter((i) => !i.comprado));
        expect(comprados).toEqual(itens.filter((i) => i.comprado));
        expect(ordenar([...comprados, ...naoComprados])).toEqual(ordenar(itens));
        expect(comprados.length + naoComprados.length).toBe(itens.length);
      }),
      { numRuns: 100 },
    );
  });

  describe('rotas GET /itens e GET /comprados', () => {
    let estado: EstadoPersistido;
    const repositorio: RepositorioEstado = {
      ler: async () => structuredClone(estado),
      salvar: async (novo) => {
        estado = structuredClone(novo);
      },
    };
    let server: Server;
    let base: string;

    beforeAll(async () => {
      const app = express();
      app.use(express.json());
      app.use(criarRouterItens(repositorio));
      app.use(criarRouterSaldos(repositorio));
      await new Promise<void>((resolve) => {
        server = app.listen(0, '127.0.0.1', resolve);
      });
      base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    });

    afterAll(async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    });

    it('as respostas HTTP particionam exatamente a lista original', async () => {
      await fc.assert(
        fc.asyncProperty(itensArb, async (itens) => {
          estado = {
            itens,
            movimentacoes: [],
            saldoDisponivel: 0,
            proximoIdItem: itens.length + 1,
            proximoIdMovimentacao: 1,
          };
          const rItens = await fetch(`${base}/itens`);
          const rComprados = await fetch(`${base}/comprados`);
          expect(rItens.status).toBe(200);
          expect(rComprados.status).toBe(200);
          const naoComprados = (await rItens.json()) as Item[];
          const comprados = ((await rComprados.json()) as { itens: Item[] }).itens;

          expect(naoComprados.every((i) => i.comprado === false)).toBe(true);
          expect(comprados.every((i) => i.comprado === true)).toBe(true);
          expect(naoComprados).toEqual(itens.filter((i) => !i.comprado));
          expect(comprados).toEqual(itens.filter((i) => i.comprado));

          const uniao = [...comprados, ...naoComprados];
          expect(new Set(uniao.map((i) => i.id)).size).toBe(uniao.length);
          expect(ordenar(uniao)).toEqual(ordenar(itens));
        }),
        { numRuns: 100 },
      );
    });
  });
});
