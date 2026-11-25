import bcrypt from 'bcrypt';
import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  carregarConfigAuth,
  criarMiddlewareJwt,
  criarRouterAuth,
  type ConfigAuth,
} from '../../src/auth';

const USUARIO = 'admin';
const SENHA = 'senha-de-teste';
const SEGREDO = 'segredo-de-teste';

let config: ConfigAuth;

function criarApp(cfg: ConfigAuth) {
  const app = express();
  app.use(express.json());
  app.use(criarMiddlewareJwt(cfg));
  app.use('/auth', criarRouterAuth(cfg));
  app.get('/protegida', (_req, res) => {
    res.status(200).json({ ok: true });
  });
  return app;
}

beforeAll(async () => {
  config = {
    usuario: USUARIO,
    senhaHash: await bcrypt.hash(SENHA, 4),
    jwtSecret: SEGREDO,
    expiracao: '1h',
  };
});

describe('carregarConfigAuth', () => {
  it('lê as variáveis e usa 8h como expiração padrão', () => {
    const cfg = carregarConfigAuth({
      AUTH_USUARIO: 'u',
      AUTH_SENHA_HASH: 'h',
      JWT_SECRET: 's',
    });
    expect(cfg).toEqual({ usuario: 'u', senhaHash: 'h', jwtSecret: 's', expiracao: '8h' });
  });

  it('respeita JWT_EXPIRACAO quando informada', () => {
    const cfg = carregarConfigAuth({
      AUTH_USUARIO: 'u',
      AUTH_SENHA_HASH: 'h',
      JWT_SECRET: 's',
      JWT_EXPIRACAO: '2h',
    });
    expect(cfg.expiracao).toBe('2h');
  });

  it('falha listando as variáveis obrigatórias ausentes', () => {
    expect(() => carregarConfigAuth({ AUTH_USUARIO: 'u' })).toThrow(
      /AUTH_SENHA_HASH, JWT_SECRET/,
    );
  });
});

describe('POST /auth/login', () => {
  it('retorna 200 com token JWT válido para credenciais corretas', async () => {
    const res = await request(criarApp(config))
      .post('/auth/login')
      .send({ usuario: USUARIO, senha: SENHA });

    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe('string');
    const payload = jwt.verify(res.body.token, SEGREDO, { algorithms: ['HS256'] });
    expect((payload as jwt.JwtPayload).sub).toBe(USUARIO);
  });

  it.each([
    ['senha errada', { usuario: USUARIO, senha: 'outra' }],
    ['usuário errado', { usuario: 'outro', senha: SENHA }],
    ['corpo vazio', {}],
    ['campos não string', { usuario: 1, senha: 2 }],
  ])('retorna 401 sem token para %s', async (_nome, corpo) => {
    const res = await request(criarApp(config)).post('/auth/login').send(corpo);

    expect(res.status).toBe(401);
    expect(res.body.token).toBeUndefined();
    expect(typeof res.body.mensagem).toBe('string');
  });
});

describe('middleware JWT', () => {
  it('retorna 401 em rota protegida sem token', async () => {
    const res = await request(criarApp(config)).get('/protegida');
    expect(res.status).toBe(401);
    expect(res.body.mensagem).toBeDefined();
  });

  it('retorna 401 com token malformado', async () => {
    const res = await request(criarApp(config))
      .get('/protegida')
      .set('Authorization', 'Bearer nao-e-um-jwt');
    expect(res.status).toBe(401);
  });

  it('retorna 401 com esquema diferente de Bearer', async () => {
    const token = jwt.sign({ sub: USUARIO }, SEGREDO);
    const res = await request(criarApp(config))
      .get('/protegida')
      .set('Authorization', `Basic ${token}`);
    expect(res.status).toBe(401);
  });

  it('retorna 401 com token assinado por outro segredo', async () => {
    const token = jwt.sign({ sub: USUARIO }, 'outro-segredo');
    const res = await request(criarApp(config))
      .get('/protegida')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });

  it('retorna 401 com token expirado', async () => {
    const token = jwt.sign({ sub: USUARIO }, SEGREDO, { expiresIn: -10 });
    const res = await request(criarApp(config))
      .get('/protegida')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });

  it('retorna 401 com token de algoritmo diferente de HS256', async () => {
    const token = jwt.sign({ sub: USUARIO }, SEGREDO, { algorithm: 'HS512' });
    const res = await request(criarApp(config))
      .get('/protegida')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });

  it('libera a rota protegida com o token emitido pelo login', async () => {
    const app = criarApp(config);
    const login = await request(app)
      .post('/auth/login')
      .send({ usuario: USUARIO, senha: SENHA });

    const res = await request(app)
      .get('/protegida')
      .set('Authorization', `Bearer ${login.body.token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it('não exige token em OPTIONS (preflight)', async () => {
    const res = await request(criarApp(config)).options('/protegida');
    expect(res.status).not.toBe(401);
  });
});
