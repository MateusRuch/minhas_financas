import bcrypt from 'bcrypt';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { criarApp } from '../../src/app';
import type { ConfigAuth } from '../../src/auth';
import { RepositorioJson } from '../../src/repositorio/repositorio-json';

/**
 * Testes de integração do contrato HTTP (Requirements 10.1, 10.5, 10.6, 11.3).
 * Usa um RepositorioJson em diretório temporário; nunca toca em api/data nem no .env.
 */

const USUARIO = 'admin';
const SENHA = 'senha-de-teste';

let dir: string;
let app: ReturnType<typeof criarApp>;
let auth: { Authorization: string };

async function criarItem(nome: string, valor: number): Promise<{ id: number }> {
  const res = await request(app).post('/itens').set(auth).send({ nome, valor });
  expect(res.status).toBe(201);
  return res.body;
}

async function estado() {
  const [itens, comprados, saldo, movs] = await Promise.all([
    request(app).get('/itens').set(auth),
    request(app).get('/comprados').set(auth),
    request(app).get('/saldo-disponivel').set(auth),
    request(app).get('/movimentacoes').set(auth),
  ]);
  return {
    itens: itens.body,
    comprados: comprados.body,
    saldo: saldo.body,
    movs: movs.body,
  };
}

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'contrato-http-'));
  const configAuth: ConfigAuth = {
    usuario: USUARIO,
    senhaHash: await bcrypt.hash(SENHA, 4),
    jwtSecret: 'segredo-de-teste',
    expiracao: '1h',
  };
  app = criarApp({
    repositorio: new RepositorioJson(join(dir, 'db.json')),
    configAuth,
  });
  const login = await request(app).post('/auth/login').send({ usuario: USUARIO, senha: SENHA });
  expect(login.status).toBe(200);
  auth = { Authorization: `Bearer ${login.body.token}` };
});

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('401 sem token', () => {
  const rotas: Array<[string, string]> = [
    ['get', '/itens'],
    ['post', '/itens'],
    ['get', '/itens/1'],
    ['put', '/itens/1'],
    ['delete', '/itens/1'],
    ['post', '/itens/1/aportes'],
    ['post', '/itens/1/compra'],
    ['post', '/transferencias'],
    ['get', '/comprados'],
    ['get', '/saldo-disponivel'],
    ['get', '/movimentacoes'],
  ];

  it.each(rotas)('%s %s responde 401 com { mensagem }', async (metodo, caminho) => {
    const res = await (request(app) as any)[metodo](caminho).send({});
    expect(res.status).toBe(401);
    expect(typeof res.body.mensagem).toBe('string');
  });

  it('token inválido responde 401', async () => {
    const res = await request(app).get('/itens').set('Authorization', 'Bearer invalido');
    expect(res.status).toBe(401);
  });

  it('login com credenciais erradas responde 401 sem token', async () => {
    const res = await request(app).post('/auth/login').send({ usuario: USUARIO, senha: 'errada' });
    expect(res.status).toBe(401);
    expect(res.body.token).toBeUndefined();
  });
});

describe('POST /itens e consultas', () => {
  it('cria item (201) e responde 400 para valor inválido ou nome vazio sem alterar o estado', async () => {
    const antes = await estado();
    const ok = await request(app).post('/itens').set(auth).send({ nome: 'Notebook', valor: 100 });
    expect(ok.status).toBe(201);
    expect(ok.body).toMatchObject({ nome: 'Notebook', valor: 100, valorInvestido: 0, comprado: false });

    const depoisOk = await estado();
    expect(depoisOk.itens).toHaveLength(antes.itens.length + 1);

    for (const corpo of [{ nome: 'X', valor: 0 }, { nome: 'X', valor: -5 }, { nome: '', valor: 10 }, {}]) {
      const res = await request(app).post('/itens').set(auth).send(corpo);
      expect(res.status).toBe(400);
      expect(typeof res.body.mensagem).toBe('string');
    }
    expect((await estado()).itens).toEqual(depoisOk.itens);
  });

  it('GET /itens/:id retorna 200 e 404 para id inexistente', async () => {
    const { id } = await criarItem('Mouse', 20);
    const ok = await request(app).get(`/itens/${id}`).set(auth);
    expect(ok.status).toBe(200);
    expect(ok.body.id).toBe(id);

    const nao = await request(app).get('/itens/999999').set(auth);
    expect(nao.status).toBe(404);
    expect(typeof nao.body.mensagem).toBe('string');
  });

  it('GET /movimentacoes?itemId inválido responde 400', async () => {
    const res = await request(app).get('/movimentacoes?itemId=abc').set(auth);
    expect(res.status).toBe(400);
  });
});

describe('PUT /itens/:id', () => {
  it('altera item (200), 400 para valor inválido e 404 para id inexistente', async () => {
    const { id } = await criarItem('Teclado', 50);
    const ok = await request(app).put(`/itens/${id}`).set(auth).send({ nome: 'Teclado Mec', valor: 80 });
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ id, nome: 'Teclado Mec', valor: 80 });

    const ruim = await request(app).put(`/itens/${id}`).set(auth).send({ nome: 'Teclado Mec', valor: 0 });
    expect(ruim.status).toBe(400);
    const atual = await request(app).get(`/itens/${id}`).set(auth);
    expect(atual.body.valor).toBe(80);

    const nao = await request(app).put('/itens/999999').set(auth).send({ nome: 'x', valor: 1 });
    expect(nao.status).toBe(404);
  });
});

describe('POST /itens/:id/aportes', () => {
  it('aporte externo (200), 400 por valor inválido/saldo insuficiente sem alterar estado, 404', async () => {
    const { id } = await criarItem('Aporte', 100);
    const ok = await request(app).post(`/itens/${id}/aportes`).set(auth).send({ valor: 30, origem: 'externa' });
    expect(ok.status).toBe(200);
    expect(ok.body.item.valorInvestido).toBe(30);

    const antes = await estado();
    const invalido = await request(app).post(`/itens/${id}/aportes`).set(auth).send({ valor: -1, origem: 'externa' });
    expect(invalido.status).toBe(400);
    const semSaldo = await request(app)
      .post(`/itens/${id}/aportes`)
      .set(auth)
      .send({ valor: 1e9, origem: 'saldoDisponivel' });
    expect(semSaldo.status).toBe(400);
    expect(typeof semSaldo.body.mensagem).toBe('string');
    expect(await estado()).toEqual(antes);
    expect((await request(app).get(`/itens/${id}`).set(auth)).body.valorInvestido).toBe(30);

    const nao = await request(app).post('/itens/999999/aportes').set(auth).send({ valor: 1, origem: 'externa' });
    expect(nao.status).toBe(404);
  });
});

describe('POST /transferencias', () => {
  it('transfere (200), 400 por valor acima do investido ou mesma origem/destino, 404', async () => {
    const a = await criarItem('Origem', 100);
    const b = await criarItem('Destino', 100);
    await request(app).post(`/itens/${a.id}/aportes`).set(auth).send({ valor: 40, origem: 'externa' });

    const ok = await request(app)
      .post('/transferencias')
      .set(auth)
      .send({ itemOrigemId: a.id, itemDestinoId: b.id, valor: 25 });
    expect(ok.status).toBe(200);
    expect(ok.body.origem.valorInvestido).toBe(15);
    expect(ok.body.destino.valorInvestido).toBe(25);

    const antes = await estado();
    const acima = await request(app)
      .post('/transferencias')
      .set(auth)
      .send({ itemOrigemId: a.id, itemDestinoId: b.id, valor: 16 });
    expect(acima.status).toBe(400);
    const mesma = await request(app)
      .post('/transferencias')
      .set(auth)
      .send({ itemOrigemId: a.id, itemDestinoId: a.id, valor: 1 });
    expect(mesma.status).toBe(400);
    expect(await estado()).toEqual(antes);

    const nao = await request(app)
      .post('/transferencias')
      .set(auth)
      .send({ itemOrigemId: a.id, itemDestinoId: 999999, valor: 1 });
    expect(nao.status).toBe(404);
  });
});

describe('POST /itens/:id/compra, /comprados, /saldo-disponivel e DELETE', () => {
  it('fluxo completo: compra só se liberado, item sai de /itens e entra em /comprados', async () => {
    const { id } = await criarItem('Celular', 100);

    const cedo = await request(app).post(`/itens/${id}/compra`).set(auth).send();
    expect(cedo.status).toBe(400);
    expect((await request(app).get(`/itens/${id}`).set(auth)).body.comprado).toBe(false);

    // Meta = 200; aporte de 250 gera excedente de 50 no Saldo_Disponivel.
    const saldoAntes = (await request(app).get('/saldo-disponivel').set(auth)).body.saldoDisponivel;
    const ap = await request(app).post(`/itens/${id}/aportes`).set(auth).send({ valor: 250, origem: 'externa' });
    expect(ap.status).toBe(200);
    expect(ap.body.item.valorInvestido).toBe(200);
    expect(ap.body.saldoDisponivel).toBe(saldoAntes + 50);

    const compra = await request(app).post(`/itens/${id}/compra`).set(auth).send();
    expect(compra.status).toBe(200);
    expect(compra.body.item.comprado).toBe(true);
    expect(compra.body.movimentacao.tipo).toBe('COMPRA');

    const lista = await request(app).get('/itens').set(auth);
    expect(lista.body.some((i: { id: number }) => i.id === id)).toBe(false);

    const comprados = await request(app).get('/comprados').set(auth);
    expect(comprados.status).toBe(200);
    expect(comprados.body.itens.some((i: { id: number }) => i.id === id)).toBe(true);
    const soma = comprados.body.itens.reduce((s: number, i: { valor: number }) => s + i.valor, 0);
    expect(comprados.body.saldoFinal).toBe(soma);

    const movs = await request(app).get(`/movimentacoes?itemId=${id}`).set(auth);
    expect(movs.status).toBe(200);
    expect(movs.body.length).toBeGreaterThan(0);

    // Item comprado: bloqueado para edição, exclusão e novo aporte.
    const edit = await request(app).put(`/itens/${id}`).set(auth).send({ nome: 'x', valor: 10 });
    expect(edit.status).toBe(400);
    const del = await request(app).delete(`/itens/${id}`).set(auth);
    expect(del.status).toBe(400);
    const apc = await request(app).post(`/itens/${id}/aportes`).set(auth).send({ valor: 1, origem: 'externa' });
    expect(apc.status).toBe(400);
  });

  it('compra com id inexistente responde 404', async () => {
    const res = await request(app).post('/itens/999999/compra').set(auth).send();
    expect(res.status).toBe(404);
  });

  it('DELETE devolve o investido ao Saldo_Disponivel (204) e depois responde 404', async () => {
    const { id } = await criarItem('Descartável', 100);
    await request(app).post(`/itens/${id}/aportes`).set(auth).send({ valor: 60, origem: 'externa' });
    const antes = (await request(app).get('/saldo-disponivel').set(auth)).body.saldoDisponivel;

    const del = await request(app).delete(`/itens/${id}`).set(auth);
    expect(del.status).toBe(204);
    const depois = await request(app).get('/saldo-disponivel').set(auth);
    expect(depois.status).toBe(200);
    expect(depois.body.saldoDisponivel).toBe(antes + 60);

    expect((await request(app).get(`/itens/${id}`).set(auth)).status).toBe(404);
    expect((await request(app).delete(`/itens/${id}`).set(auth)).status).toBe(404);
  });
});

describe('erros do app', () => {
  it('JSON malformado responde 400 com { mensagem }', async () => {
    const res = await request(app)
      .post('/itens')
      .set(auth)
      .set('Content-Type', 'application/json')
      .send('{ nome: ');
    expect(res.status).toBe(400);
    expect(typeof res.body.mensagem).toBe('string');
  });

  it('erro inesperado do repositório responde 500 com { mensagem }', async () => {
    const quebrado = criarApp({
      repositorio: {
        ler: async () => {
          throw new Error('falha simulada');
        },
        salvar: async () => undefined,
      },
      configAuth: {
        usuario: USUARIO,
        senhaHash: await bcrypt.hash(SENHA, 4),
        jwtSecret: 'outro-segredo',
        expiracao: '1h',
      },
    });
    const login = await request(quebrado).post('/auth/login').send({ usuario: USUARIO, senha: SENHA });
    const res = await request(quebrado)
      .get('/itens')
      .set('Authorization', `Bearer ${login.body.token}`);
    expect(res.status).toBe(500);
    expect(typeof res.body.mensagem).toBe('string');
  });
});
