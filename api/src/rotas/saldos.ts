import { NextFunction, Request, RequestHandler, Response, Router } from 'express';
import {
  calcularSaldoFinal,
  filtrarMovimentacoesPorItem,
  particionarItens,
} from '../domain/saldos';
import type { ErroApi } from '../domain/tipos';
import type { RepositorioEstado } from './itens';

function encaminharErros(handler: (req: Request, res: Response) => Promise<void>): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res).catch(next);
  };
}

/**
 * Rotas de consulta: `/comprados`, `/saldo-disponivel` e `/movimentacoes`
 * (filtro opcional `?itemId=`). Montar na raiz do app.
 */
export function criarRouterSaldos(repositorio: RepositorioEstado): Router {
  const router = Router();

  router.get(
    '/comprados',
    encaminharErros(async (_req, res) => {
      const estado = await repositorio.ler();
      const { comprados } = particionarItens(estado.itens);
      res.status(200).json({ itens: comprados, saldoFinal: calcularSaldoFinal(estado.itens) });
    }),
  );

  router.get(
    '/saldo-disponivel',
    encaminharErros(async (_req, res) => {
      const estado = await repositorio.ler();
      res.status(200).json({ saldoDisponivel: estado.saldoDisponivel });
    }),
  );

  router.get(
    '/movimentacoes',
    encaminharErros(async (req, res) => {
      const bruto = req.query['itemId'];
      if (bruto === undefined) {
        const estado = await repositorio.ler();
        res.status(200).json(estado.movimentacoes);
        return;
      }
      if (typeof bruto !== 'string' || !/^\d+$/.test(bruto) || Number(bruto) <= 0) {
        res.status(400).json({ mensagem: 'itemId inválido' } satisfies ErroApi);
        return;
      }
      const estado = await repositorio.ler();
      res.status(200).json(filtrarMovimentacoesPorItem(estado.movimentacoes, Number(bruto)));
    }),
  );

  return router;
}
