import { promises as fs } from 'fs';
import * as path from 'path';
import { EstadoPersistido } from '../domain/tipos';

export const CAMINHO_DB_PADRAO = 'data/db.json';

export function estadoInicial(): EstadoPersistido {
  return {
    itens: [],
    movimentacoes: [],
    saldoDisponivel: 0,
    proximoIdItem: 1,
    proximoIdMovimentacao: 1,
  };
}

/**
 * Repositório que persiste o EstadoPersistido em um arquivo JSON.
 *
 * Uso esperado nas rotas: `ler()` -> função de domínio -> `salvar()` somente
 * quando o domínio retornar sucesso (operações rejeitadas nunca chamam `salvar`).
 * Cada chamada lê o arquivo do disco, então uma nova instância enxerga o estado
 * gravado por instâncias anteriores (reinício do processo).
 */
export class RepositorioJson {
  private readonly caminho: string;
  /** Serializa leituras/gravações para evitar corrida entre requisições. */
  private fila: Promise<unknown> = Promise.resolve();

  constructor(caminho: string = process.env.DB_PATH ?? CAMINHO_DB_PADRAO) {
    this.caminho = path.resolve(caminho);
  }

  /** Lê o estado; cria o arquivo com o estado inicial se ele não existir. */
  ler(): Promise<EstadoPersistido> {
    return this.enfileirar(() => this.lerSemFila());
  }

  /** Grava o estado de forma atômica (arquivo temporário + renomeação). */
  salvar(estado: EstadoPersistido): Promise<void> {
    return this.enfileirar(() => this.gravar(estado));
  }

  private enfileirar<T>(tarefa: () => Promise<T>): Promise<T> {
    const resultado = this.fila.then(tarefa, tarefa);
    this.fila = resultado.catch(() => undefined);
    return resultado;
  }

  private async lerSemFila(): Promise<EstadoPersistido> {
    let conteudo: string;
    try {
      conteudo = await fs.readFile(this.caminho, 'utf-8');
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') {
        const inicial = estadoInicial();
        await this.gravar(inicial);
        return inicial;
      }
      throw e;
    }
    return JSON.parse(conteudo) as EstadoPersistido;
  }

  private async gravar(estado: EstadoPersistido): Promise<void> {
    await fs.mkdir(path.dirname(this.caminho), { recursive: true });
    const temporario = `${this.caminho}.${process.pid}.${Date.now()}.tmp`;
    try {
      await fs.writeFile(temporario, JSON.stringify(estado, null, 2), 'utf-8');
      await fs.rename(temporario, this.caminho);
    } catch (e) {
      await fs.rm(temporario, { force: true });
      throw e;
    }
  }
}
