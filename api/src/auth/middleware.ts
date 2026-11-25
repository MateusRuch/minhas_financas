import type { NextFunction, Request, RequestHandler, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { ErroApi } from '../domain/tipos';
import type { ConfigAuth } from './config';

/** Caminho público (sem token). */
const ROTA_LOGIN = '/auth/login';

/**
 * Exige `Authorization: Bearer <token>` válido em toda rota, exceto `/auth/login`.
 * Deve ser registrado no app antes das demais rotas.
 */
export function criarMiddlewareJwt(config: ConfigAuth): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    // Preflight CORS não carrega credenciais.
    if (req.method === 'OPTIONS' || req.path === ROTA_LOGIN) {
      next();
      return;
    }

    const negado: ErroApi = { mensagem: 'não autenticado' };
    const cabecalho = req.headers.authorization;
    const [esquema, token] = cabecalho?.split(' ') ?? [];

    if (esquema !== 'Bearer' || !token) {
      res.status(401).json(negado);
      return;
    }

    try {
      jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
      next();
    } catch {
      res.status(401).json(negado);
    }
  };
}
