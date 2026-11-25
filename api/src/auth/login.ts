import bcrypt from 'bcrypt';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import type { ErroApi } from '../domain/tipos';
import type { ConfigAuth } from './config';

/** Router com `POST /login` (montar em `/auth`). Responde `{ token }` ou 401 `{ mensagem }`. */
export function criarRouterAuth(config: ConfigAuth): Router {
  const router = Router();

  router.post('/login', async (req, res) => {
    const corpo = (req.body ?? {}) as { usuario?: unknown; senha?: unknown };
    const { usuario, senha } = corpo;

    const invalido: ErroApi = { mensagem: 'usuário ou senha inválidos' };

    if (typeof usuario !== 'string' || typeof senha !== 'string') {
      res.status(401).json(invalido);
      return;
    }

    // Sempre compara a senha, para não revelar por tempo se o usuário existe.
    const senhaOk = await bcrypt.compare(senha, config.senhaHash);
    if (usuario !== config.usuario || !senhaOk) {
      res.status(401).json(invalido);
      return;
    }

    const token = jwt.sign({ sub: config.usuario }, config.jwtSecret, {
      expiresIn: config.expiracao as jwt.SignOptions['expiresIn'],
    });
    res.status(200).json({ token });
  });

  return router;
}
