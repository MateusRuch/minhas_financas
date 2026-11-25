import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token();

  const requisicao = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(requisicao).pipe(
    catchError((erro: unknown) => {
      // 401 em requisição autenticada encerra a sessão (Requisito 11.5).
      // Falha no próprio login (sem token enviado) é tratada pelo chamador.
      if (erro instanceof HttpErrorResponse && erro.status === 401 && token) {
        auth.sair();
      }
      return throwError(() => erro);
    }),
  );
};
