import { promises as fs } from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { RepositorioJson, estadoInicial } from '../../src/repositorio/repositorio-json';
import { EstadoPersistido } from '../../src/domain/tipos';

// Valida: Requisito 10.8 (persistência sobrevive ao reinício do processo)
describe('RepositorioJson', () => {
  let dir: string;
  let caminho: string;

  beforeEach(async () => {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), 'repo-json-'));
    caminho = path.join(dir, 'sub', 'db.json');
  });

  afterEach(async () => {
    await fs.rm(dir, { recursive: true, force: true });
  });

  it('cria o arquivo com o estado inicial quando ele não existe', async () => {
    const repo = new RepositorioJson(caminho);
    const estado = await repo.ler();

    expect(estado).toEqual(estadoInicial());
    expect(estado).toEqual({
      itens: [],
      movimentacoes: [],
      saldoDisponivel: 0,
      proximoIdItem: 1,
      proximoIdMovimentacao: 1,
    });
    const emDisco = JSON.parse(await fs.readFile(caminho, 'utf-8'));
    expect(emDisco).toEqual(estadoInicial());
  });

  it('o estado salvo sobrevive a uma nova instância (reinício)', async () => {
    const estado: EstadoPersistido = {
      ...estadoInicial(),
      saldoDisponivel: 150.5,
      proximoIdItem: 2,
    };
    await new RepositorioJson(caminho).salvar(estado);

    const lido = await new RepositorioJson(caminho).ler();
    expect(lido).toEqual(estado);
  });

  it('não deixa arquivos temporários após salvar', async () => {
    const repo = new RepositorioJson(caminho);
    await repo.salvar({ ...estadoInicial(), saldoDisponivel: 10 });
    const arquivos = await fs.readdir(path.dirname(caminho));
    expect(arquivos).toEqual(['db.json']);
  });

  it('serializa gravações concorrentes e mantém a última', async () => {
    const repo = new RepositorioJson(caminho);
    await Promise.all(
      [1, 2, 3, 4, 5].map((n) => repo.salvar({ ...estadoInicial(), saldoDisponivel: n })),
    );
    const lido = await new RepositorioJson(caminho).ler();
    expect(lido.saldoDisponivel).toBe(5);
  });
});
