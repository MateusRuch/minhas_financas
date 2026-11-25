import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

const CHAVE = 'minhas_financas_token';

function configurar() {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClient(withInterceptors([authInterceptor])),
      provideHttpClientTesting(),
    ],
  });
  return {
    http: TestBed.inject(HttpClient),
    ctrl: TestBed.inject(HttpTestingController),
    auth: TestBed.inject(AuthService),
    navigate: vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true),
  };
}

describe('authInterceptor', () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    sessionStorage.clear();
  });

  it('adiciona Authorization: Bearer com sessão ativa', () => {
    sessionStorage.setItem(CHAVE, 'tok');
    const { http, ctrl } = configurar();
    http.get('/itens').subscribe();
    const req = ctrl.expectOne('/itens');
    expect(req.request.headers.get('Authorization')).toBe('Bearer tok');
    req.flush([]);
  });

  it('não adiciona Authorization sem sessão', () => {
    const { http, ctrl } = configurar();
    http.get('/itens').subscribe();
    const req = ctrl.expectOne('/itens');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush([]);
  });

  it('401 com sessão ativa encerra a sessão e navega para /login', () => {
    sessionStorage.setItem(CHAVE, 'tok');
    const { http, ctrl, auth, navigate } = configurar();
    let status = 0;
    http.get('/itens').subscribe({ error: (e) => (status = e.status) });
    ctrl.expectOne('/itens').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(status).toBe(401);
    expect(auth.autenticado()).toBe(false);
    expect(sessionStorage.getItem(CHAVE)).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });

  it('401 sem token enviado (falha de login) não navega', () => {
    const { http, ctrl, navigate } = configurar();
    let status = 0;
    http.post('/auth/login', {}).subscribe({ error: (e) => (status = e.status) });
    ctrl.expectOne('/auth/login').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(status).toBe(401);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('outros erros (500) não encerram a sessão', () => {
    sessionStorage.setItem(CHAVE, 'tok');
    const { http, ctrl, auth, navigate } = configurar();
    http.get('/itens').subscribe({ error: () => undefined });
    ctrl.expectOne('/itens').flush(null, { status: 500, statusText: 'Server Error' });

    expect(auth.autenticado()).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  });
});
