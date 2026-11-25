import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { API_URL, AuthService } from './auth.service';

const CHAVE = 'minhas_financas_token';

function configurar(): AuthService {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
  });
  return TestBed.inject(AuthService);
}

describe('AuthService', () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    sessionStorage.clear();
  });

  it('inicia sem sessão quando não há token armazenado', () => {
    const auth = configurar();
    expect(auth.token()).toBeNull();
    expect(auth.autenticado()).toBe(false);
  });

  it('restaura a sessão a partir do sessionStorage', () => {
    sessionStorage.setItem(CHAVE, 'abc');
    const auth = configurar();
    expect(auth.token()).toBe('abc');
    expect(auth.autenticado()).toBe(true);
  });

  it('login faz POST /auth/login e guarda o token na sessão', () => {
    const auth = configurar();
    const http = TestBed.inject(HttpTestingController);
    let resposta: unknown;
    auth.login({ usuario: 'u', senha: 's' }).subscribe((r) => (resposta = r));

    const req = http.expectOne(`${API_URL}/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ usuario: 'u', senha: 's' });
    req.flush({ token: 'jwt-123' });

    expect(resposta).toEqual({ token: 'jwt-123' });
    expect(auth.token()).toBe('jwt-123');
    expect(auth.autenticado()).toBe(true);
    expect(sessionStorage.getItem(CHAVE)).toBe('jwt-123');
  });

  it('login com credenciais inválidas (401) não cria sessão', () => {
    const auth = configurar();
    const http = TestBed.inject(HttpTestingController);
    let status = 0;
    auth.login({ usuario: 'u', senha: 'x' }).subscribe({ error: (e) => (status = e.status) });

    http.expectOne(`${API_URL}/auth/login`).flush({ mensagem: 'inválido' }, { status: 401, statusText: 'Unauthorized' });

    expect(status).toBe(401);
    expect(auth.autenticado()).toBe(false);
    expect(sessionStorage.getItem(CHAVE)).toBeNull();
  });

  it('logout limpa o signal e o sessionStorage', () => {
    sessionStorage.setItem(CHAVE, 'abc');
    const auth = configurar();
    auth.logout();
    expect(auth.token()).toBeNull();
    expect(auth.autenticado()).toBe(false);
    expect(sessionStorage.getItem(CHAVE)).toBeNull();
  });

  it('sair encerra a sessão e navega para /login', () => {
    sessionStorage.setItem(CHAVE, 'abc');
    const auth = configurar();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    auth.sair();
    expect(auth.autenticado()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });
});
