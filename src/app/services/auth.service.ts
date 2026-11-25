import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

export const API_URL = 'http://localhost:3000';
const CHAVE_TOKEN = 'minhas_financas_token';

export interface Credenciais {
  usuario: string;
  senha: string;
}

export interface LoginResposta {
  token: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly _token = signal<string | null>(lerToken());

  /** Token JWT da sessão atual, ou nulo sem sessão. */
  readonly token = this._token.asReadonly();
  /** Verdadeiro quando existe sessão ativa. */
  readonly autenticado = computed(() => this._token() !== null);

  login(credenciais: Credenciais): Observable<LoginResposta> {
    return this.http.post<LoginResposta>(`${API_URL}/auth/login`, credenciais).pipe(
      tap((resposta) => {
        gravarToken(resposta.token);
        this._token.set(resposta.token);
      }),
    );
  }

  logout(): void {
    gravarToken(null);
    this._token.set(null);
  }

  /** Encerra a sessão e navega para /login. */
  sair(): void {
    this.logout();
    void this.router.navigate(['/login']);
  }
}

function lerToken(): string | null {
  try {
    return globalThis.sessionStorage?.getItem(CHAVE_TOKEN) ?? null;
  } catch {
    return null;
  }
}

function gravarToken(token: string | null): void {
  try {
    if (token === null) {
      globalThis.sessionStorage?.removeItem(CHAVE_TOKEN);
    } else {
      globalThis.sessionStorage?.setItem(CHAVE_TOKEN, token);
    }
  } catch {
    // sessionStorage indisponível: a sessão vive apenas no signal.
  }
}
