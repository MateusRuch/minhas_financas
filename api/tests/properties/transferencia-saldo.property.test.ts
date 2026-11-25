import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fc from 'fast-check';
import express from 'express';
import type { AddressInfo } from 'net';
import type { Server } from 'http';
import { transferir } from '../../src/domain/transferencia';
import { criarRouterItens, RepositorioEstado } from '../../src/rotas/itens';
import { EstadoPersistido, Item, isErroValidacao } from '../../src/domain/tipos';

// Feature: reimplementacao-spec-atualizada, Property 11: Transferência nunca altera o Saldo_Disponivel
// **Validates: Requirements 5.6**

const itemArb = (id: number): fc.Arbitrary<Item> =>
  fc.record({
    id: fc.constant(id),
    nome: fc.constant(`item-${id}`),
    valor: fc.double({ min: 0.01, max: 100000, noNaN: true }),
    valorInvestido: fc.double({ min: 0, max: 200000, noNaN: true }),
    comprado: fc.boolean(),
  });

const saldoArb = fc.double({ min: 0, max: 1_000_000, noNaN: true });

// Valores variados: válidos, inválidos (<= 0) e acima do valorInvestido.
const valorArb = fc.oneof(
  fc.double({ min: 0.01, max: 300000, noNaN: true }),
  fc.double({ max: 0, noNaN: true }),
);

describe('Property 11: transferência nunca altera o Saldo_Disponivel', () => {
  // Nível do domínio: `transferir` não recebe nem devolve Saldo_Disponivel,
  // e resultados de sucesso ou erro não carregam nenhum campo de saldo.
  it('domínio: resultado (sucesso ou erro) não expõe nem altera saldo', () => {
    fc.assert(
      fc.property(itemArb(1), itemArb(2), valorArb, (origem, destino, valor) => {
        const resultado = transferir(origem, destino, valor);
        expect(Object.keys(resultado)).not.toContain('saldoDisponivel');
        if (!isErroValidacao(resultado)) {
          expect(Object.keys(resultado).sort()).toEqual(['destino', 'movimentacoes', 'origem']);
        }
      }),
      { numRuns: 100 },
    );
  });

  // Nível da rota: o Saldo_Disponivel persistido é o único lugar onde o saldo
  // existe, então é ali que se verifica o requisito 5.6, em sucesso e em rejeição.
  describe('rota POST /transferencias', () => {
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
      await new Promise<void>((resolve) => {
        server = app.listen(0, '127.0.0.1', resolve);
      });
      base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    });

    afterAll(async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    });

    it('saldo persistido é idêntico antes e depois, com sucesso ou erro', async () => {
      let sucessos = 0;
      let rejeicoes = 0;
      await fc.assert(
        fc.asyncProperty(
          itemArb(1),
          itemArb(2),
          saldoArb,
          fc.oneof(valorArb, fc.double({ min: 0, max: 1, noNaN: true })),
          fc.boolean(),
          async (origem0, destino0, saldo, fracao, favoravel) => {
            // Metade dos casos: Itens não comprados e valor dentro do investido (sucesso);
            // demais: cenário livre (inclui rejeições).
            const origem = favoravel
              ? { ...origem0, comprado: false, valorInvestido: Math.max(origem0.valorInvestido, 1) }
              : origem0;
            const destino = favoravel ? { ...destino0, comprado: false } : destino0;
            const valor = favoravel
              ? Math.max(0.01, Math.min(Math.abs(fracao), 1) * origem.valorInvestido)
              : fracao;
            estado = {
              itens: [origem, destino],
              movimentacoes: [],
              saldoDisponivel: saldo,
              proximoIdItem: 3,
              proximoIdMovimentacao: 1,
            };
            const resposta = await fetch(`${base}/transferencias`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ itemOrigemId: 1, itemDestinoId: 2, valor }),
            });
            if (resposta.status === 200) sucessos++;
            else {
              expect(resposta.status).toBe(400);
              rejeicoes++;
            }
            expect(estado.saldoDisponivel).toBe(saldo);
          },
        ),
        { numRuns: 100 },
      );
      // Garante que os dois ramos (sucesso e rejeição) foram exercitados.
      expect(sucessos).toBeGreaterThan(0);
      expect(rejeicoes).toBeGreaterThan(0);
    });
  });
});
