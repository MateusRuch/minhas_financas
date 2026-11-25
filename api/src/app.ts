import express, { Express, NextFunction, Request, Response } from 'express';
import { ConfigAuth, criarMiddlewareJwt, criarRouterAuth } from './auth';
import type { ErroApi } from './domain/tipos';
import { criarRouterItens, RepositorioEstado } from './rotas/itens';
import { criarRouterSaldos } from './rotas/saldos';

export interface OpcoesApp {
  repositorio: RepositorioEstado;
  configAuth: ConfigAuth;
  /** Origem permitida pelo CORS (Frontend Angular). */
  origemPermitida?: string;
}

export const ORIGEM_FRONTEND_PADRAO = 'http://localhost:4200';

/** Monta o app Express sem iniciar o servidor (facilita testes de integração). */
export function criarApp({
  repositorio,
  configAuth,
  origemPermitida = ORIGEM_FRONTEND_PADRAO,
}: OpcoesApp): Express {
  const app = express();

  // CORS (inclui preflight) antes de qualquer autenticação.
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.header('Access-Control-Allow-Origin', origemPermitida);
    res.header('Vary', 'Origin');
    res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(express.json());
  app.use('/auth', criarRouterAuth(configAuth));
  app.use(criarMiddlewareJwt(configAuth));
  app.use(criarRouterItens(repositorio));
  app.use(criarRouterSaldos(repositorio));

  // Corpo JSON malformado.
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ mensagem: 'JSON inválido' } satisfies ErroApi);
      return;
    }
    next(err);
  });

  // Handler final: erros inesperados.
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err);
    res.status(500).json({ mensagem: 'erro interno do servidor' } satisfies ErroApi);
  });

  return app;
}
