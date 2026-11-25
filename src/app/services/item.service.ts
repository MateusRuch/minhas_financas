import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, forkJoin, map, switchMap, tap, throwError } from 'rxjs';
import { Item } from '../models/item.model';
import { Movimentacao, OrigemAporte } from '../models/movimentacao.model';

export const API_URL = 'http://localhost:3000';

export interface ItemEntrada {
  nome: string;
  valor: number;
}

interface Comprados {
  itens: Item[];
  saldoFinal: number;
}

/** Extrai a mensagem de erro da API (`{ mensagem }`) ou uma mensagem padrão. */
export function mensagemDeErro(erro: unknown): string {
  if (erro instanceof HttpErrorResponse) {
    const mensagem = (erro.error as { mensagem?: unknown } | null)?.mensagem;
    if (typeof mensagem === 'string' && mensagem.length > 0) {
      return mensagem;
    }
    if (erro.status === 0) {
      return 'não foi possível conectar à API';
    }
    if (erro.status === 404) {
      return 'item não encontrado';
    }
  }
  return 'erro inesperado ao acessar a API';
}

@Injectable({ providedIn: 'root' })
export class ItemService {
  private readonly http = inject(HttpClient);

  private readonly _itens = signal<Item[]>([]);
  private readonly _itensComprados = signal<Item[]>([]);
  private readonly _saldoDisponivel = signal(0);
  private readonly _saldoFinal = signal(0);
  private readonly _movimentacoes = signal<Movimentacao[]>([]);
  private readonly _erro = signal<string | null>(null);

  readonly itens = this._itens.asReadonly();
  readonly itensComprados = this._itensComprados.asReadonly();
  readonly saldoDisponivel = this._saldoDisponivel.asReadonly();
  readonly saldoFinal = this._saldoFinal.asReadonly();
  readonly movimentacoes = this._movimentacoes.asReadonly();
  /** Última mensagem de erro retornada pela API, para exibição ao usuário. */
  readonly erro = this._erro.asReadonly();

  limparErro(): void {
    this._erro.set(null);
  }

  /** Carrega os itens não comprados (`GET /itens`). */
  listar(): Observable<Item[]> {
    return this.http.get<Item[]>(`${API_URL}/itens`).pipe(
      tap((itens) => this._itens.set(itens)),
      this.tratarErro(),
    );
  }

  /** Carrega os itens comprados e o Saldo_Final (`GET /comprados`). */
  listarComprados(): Observable<Comprados> {
    return this.http.get<Comprados>(`${API_URL}/comprados`).pipe(
      tap((resposta) => {
        this._itensComprados.set(resposta.itens);
        this._saldoFinal.set(resposta.saldoFinal);
      }),
      this.tratarErro(),
    );
  }

  /** Carrega o Saldo_Disponivel (`GET /saldo-disponivel`). */
  carregarSaldoDisponivel(): Observable<number> {
    return this.http
      .get<{ saldoDisponivel: number }>(`${API_URL}/saldo-disponivel`)
      .pipe(
        map((resposta) => resposta.saldoDisponivel),
        tap((saldo) => this._saldoDisponivel.set(saldo)),
        this.tratarErro(),
      );
  }

  obter(id: number): Observable<Item> {
    return this.http.get<Item>(`${API_URL}/itens/${id}`).pipe(this.tratarErro());
  }

  criar(entrada: ItemEntrada): Observable<Item> {
    return this.http.post<Item>(`${API_URL}/itens`, entrada).pipe(
      switchMap((item) => this.listar().pipe(map(() => item))),
      this.tratarErro(),
    );
  }

  atualizar(id: number, entrada: ItemEntrada): Observable<Item> {
    return this.http.put<Item>(`${API_URL}/itens/${id}`, entrada).pipe(
      switchMap((item) => this.atualizarEstado().pipe(map(() => item))),
      this.tratarErro(),
    );
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/itens/${id}`).pipe(
      switchMap(() => this.atualizarEstado()),
      this.tratarErro(),
    );
  }

  aportar(id: number, valor: number, origem: OrigemAporte): Observable<void> {
    return this.http.post<unknown>(`${API_URL}/itens/${id}/aportes`, { valor, origem }).pipe(
      switchMap(() => this.atualizarEstado()),
      this.tratarErro(),
    );
  }

  transferir(itemOrigemId: number, itemDestinoId: number, valor: number): Observable<void> {
    return this.http
      .post<unknown>(`${API_URL}/transferencias`, { itemOrigemId, itemDestinoId, valor })
      .pipe(
        switchMap(() => this.atualizarEstado()),
        this.tratarErro(),
      );
  }

  comprar(id: number): Observable<void> {
    return this.http.post<unknown>(`${API_URL}/itens/${id}/compra`, {}).pipe(
      switchMap(() => this.atualizarEstado()),
      this.tratarErro(),
    );
  }

  /** Carrega as movimentações, opcionalmente filtradas por Item (`GET /movimentacoes`). */
  listarMovimentacoes(itemId?: number): Observable<Movimentacao[]> {
    let params = new HttpParams();
    if (itemId !== undefined) {
      params = params.set('itemId', itemId);
    }
    return this.http.get<Movimentacao[]>(`${API_URL}/movimentacoes`, { params }).pipe(
      tap((movimentacoes) => this._movimentacoes.set(movimentacoes)),
      this.tratarErro(),
    );
  }

  /** Recarrega itens e saldos após uma operação, mantendo os signals consistentes com a API. */
  private atualizarEstado(): Observable<void> {
    return forkJoin([
      this.listar(),
      this.listarComprados(),
      this.carregarSaldoDisponivel(),
    ]).pipe(map(() => undefined));
  }

  private tratarErro<T>() {
    return catchError<T, Observable<never>>((erro: unknown) => {
      this._erro.set(mensagemDeErro(erro));
      return throwError(() => erro);
    });
  }
}
