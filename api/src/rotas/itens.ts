import { NextFunction, Request, RequestHandler, Response, Router } from 'express';
import { aportar } from '../domain/aporte';
import { comprar, excluir } from '../domain/compra-exclusao';
import { alterarItem, criarItem } from '../domain/item';
import { particionarItens } from '../domain/saldos';
import { transferir } from '../domain/transferencia';
import { ErroApi, EstadoPersistido, Item, isErroValidacao } from '../domain/tipos';
import type { RepositorioJson } from '../repositorio/repositorio-json';

/** Parte do repositório usada pelas rotas (facilita testes com outra implementação). */
export type RepositorioEstado = Pick<RepositorioJson, 'ler' | 'salvar'>;

const ITEM_NAO_ENCONTRADO: ErroApi = { mensagem: 'item não encontrado' };

/** Converte o parâmetro de rota em id; retorna null quando não é um inteiro positivo. */
function parseId(valor: unknown): number | null {
  if (typeof valor === 'number') {
    return Number.isInteger(valor) && valor > 0 ? valor : null;
  }
  if (typeof valor !== 'string' || !/^\d+$/.test(valor)) {
    return null;
  }
  const id = Number(valor);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function corpoComoObjeto(req: Request): Record<string, unknown> {
  const corpo: unknown = req.body;
  return typeof corpo === 'object' && corpo !== null ? (corpo as Record<string, unknown>) : {};
}

function encaminharErros(
  handler: (req: Request, res: Response) => Promise<void>,
): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res).catch(next);
  };
}

function localizar(estado: EstadoPersistido, id: number | null): Item | undefined {
  return id === null ? undefined : estado.itens.find((i) => i.id === id);
}

function substituir(itens: Item[], atualizados: Item[]): Item[] {
  return itens.map((i) => atualizados.find((a) => a.id === i.id) ?? i);
}

/**
 * Cria o router com as rotas de itens, aportes, transferências e compra.
 * Montar na raiz do app (os caminhos já incluem `/itens` e `/transferencias`).
 * O estado só é salvo quando o domínio retorna sucesso.
 */
export function criarRouterItens(repositorio: RepositorioEstado): Router {
  const router = Router();

  router.get(
    '/itens',
    encaminharErros(async (_req, res) => {
      const estado = await repositorio.ler();
      res.status(200).json(particionarItens(estado.itens).naoComprados);
    }),
  );

  router.get(
    '/itens/:id',
    encaminharErros(async (req, res) => {
      const estado = await repositorio.ler();
      const item = localizar(estado, parseId(req.params.id));
      if (!item) {
        res.status(404).json(ITEM_NAO_ENCONTRADO);
        return;
      }
      res.status(200).json(item);
    }),
  );

  router.post(
    '/itens',
    encaminharErros(async (req, res) => {
      const { nome, valor } = corpoComoObjeto(req);
      const estado = await repositorio.ler();
      const resultado = criarItem(estado.proximoIdItem, nome as string, valor as number);
      if (isErroValidacao(resultado)) {
        res.status(400).json({ mensagem: resultado.mensagem } satisfies ErroApi);
        return;
      }
      await repositorio.salvar({
        ...estado,
        itens: [...estado.itens, resultado],
        proximoIdItem: estado.proximoIdItem + 1,
      });
      res.status(201).json(resultado);
    }),
  );

  router.put(
    '/itens/:id',
    encaminharErros(async (req, res) => {
      const estado = await repositorio.ler();
      const item = localizar(estado, parseId(req.params.id));
      if (!item) {
        res.status(404).json(ITEM_NAO_ENCONTRADO);
        return;
      }
      const { nome, valor } = corpoComoObjeto(req);
      const resultado = alterarItem(item, nome as string, valor as number, {
        id: estado.proximoIdMovimentacao,
        data: new Date().toISOString(),
      });
      if (isErroValidacao(resultado)) {
        res.status(400).json({ mensagem: resultado.mensagem } satisfies ErroApi);
        return;
      }
      const movimentacoes = resultado.movimentacaoExcedente
        ? [...estado.movimentacoes, resultado.movimentacaoExcedente]
        : estado.movimentacoes;
      await repositorio.salvar({
        ...estado,
        itens: substituir(estado.itens, [resultado.item]),
        movimentacoes,
        saldoDisponivel: estado.saldoDisponivel + resultado.excedente,
        proximoIdMovimentacao:
          estado.proximoIdMovimentacao + (resultado.movimentacaoExcedente ? 1 : 0),
      });
      res.status(200).json(resultado.item);
    }),
  );

  router.delete(
    '/itens/:id',
    encaminharErros(async (req, res) => {
      const estado = await repositorio.ler();
      const item = localizar(estado, parseId(req.params.id));
      if (!item) {
        res.status(404).json(ITEM_NAO_ENCONTRADO);
        return;
      }
      const resultado = excluir(item, estado.saldoDisponivel, {
        idMovimentacao: estado.proximoIdMovimentacao,
        data: new Date().toISOString(),
      });
      if (isErroValidacao(resultado)) {
        res.status(400).json({ mensagem: resultado.mensagem } satisfies ErroApi);
        return;
      }
      await repositorio.salvar({
        ...estado,
        itens: estado.itens.filter((i) => i.id !== item.id),
        movimentacoes: [...estado.movimentacoes, resultado.movimentacao],
        saldoDisponivel: resultado.saldoDisponivel,
        proximoIdMovimentacao: estado.proximoIdMovimentacao + 1,
      });
      res.status(204).send();
    }),
  );

  router.post(
    '/itens/:id/aportes',
    encaminharErros(async (req, res) => {
      const estado = await repositorio.ler();
      const item = localizar(estado, parseId(req.params.id));
      if (!item) {
        res.status(404).json(ITEM_NAO_ENCONTRADO);
        return;
      }
      const { valor, origem } = corpoComoObjeto(req);
      const resultado = aportar(
        item,
        valor as number,
        origem as 'externa' | 'saldoDisponivel',
        estado.saldoDisponivel,
        {
          proximoIdMovimentacao: estado.proximoIdMovimentacao,
          data: new Date().toISOString(),
        },
      );
      if (isErroValidacao(resultado)) {
        res.status(400).json({ mensagem: resultado.mensagem } satisfies ErroApi);
        return;
      }
      await repositorio.salvar({
        ...estado,
        itens: substituir(estado.itens, [resultado.item]),
        movimentacoes: [...estado.movimentacoes, ...resultado.movimentacoes],
        saldoDisponivel: resultado.saldoDisponivel,
        proximoIdMovimentacao: estado.proximoIdMovimentacao + resultado.movimentacoes.length,
      });
      res.status(200).json({
        item: resultado.item,
        saldoDisponivel: resultado.saldoDisponivel,
        movimentacoes: resultado.movimentacoes,
      });
    }),
  );

  router.post(
    '/itens/:id/compra',
    encaminharErros(async (req, res) => {
      const estado = await repositorio.ler();
      const item = localizar(estado, parseId(req.params.id));
      if (!item) {
        res.status(404).json(ITEM_NAO_ENCONTRADO);
        return;
      }
      const resultado = comprar(item, {
        idMovimentacao: estado.proximoIdMovimentacao,
        data: new Date().toISOString(),
      });
      if (isErroValidacao(resultado)) {
        res.status(400).json({ mensagem: resultado.mensagem } satisfies ErroApi);
        return;
      }
      await repositorio.salvar({
        ...estado,
        itens: substituir(estado.itens, [resultado.item]),
        movimentacoes: [...estado.movimentacoes, resultado.movimentacao],
        proximoIdMovimentacao: estado.proximoIdMovimentacao + 1,
      });
      res.status(200).json({ item: resultado.item, movimentacao: resultado.movimentacao });
    }),
  );

  router.post(
    '/transferencias',
    encaminharErros(async (req, res) => {
      const { itemOrigemId, itemDestinoId, valor } = corpoComoObjeto(req);
      const idOrigem = parseId(itemOrigemId);
      const idDestino = parseId(itemDestinoId);
      if (idOrigem === null || idDestino === null) {
        res
          .status(400)
          .json({ mensagem: 'itemOrigemId e itemDestinoId são obrigatórios' } satisfies ErroApi);
        return;
      }
      const estado = await repositorio.ler();
      const origem = localizar(estado, idOrigem);
      const destino = localizar(estado, idDestino);
      if (!origem || !destino) {
        res.status(404).json(ITEM_NAO_ENCONTRADO);
        return;
      }
      const resultado = transferir(origem, destino, valor as number, {
        idMovimentacao: estado.proximoIdMovimentacao,
        data: new Date().toISOString(),
      });
      if (isErroValidacao(resultado)) {
        res.status(400).json({ mensagem: resultado.mensagem } satisfies ErroApi);
        return;
      }
      await repositorio.salvar({
        ...estado,
        itens: substituir(estado.itens, [resultado.origem, resultado.destino]),
        movimentacoes: [...estado.movimentacoes, ...resultado.movimentacoes],
        proximoIdMovimentacao: estado.proximoIdMovimentacao + resultado.movimentacoes.length,
      });
      res.status(200).json({
        origem: resultado.origem,
        destino: resultado.destino,
        movimentacoes: resultado.movimentacoes,
      });
    }),
  );

  return router;
}
