import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ButtonModule } from '@openng/optimus-ui/button';
import { CardModule } from '@openng/optimus-ui/card';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [ButtonModule, CardModule, InputTextModule],
  templateUrl: './login.component.html',
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly usuario = signal('');
  readonly senha = signal('');
  readonly enviando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly tentou = signal(false);

  readonly valido = computed(() => this.usuario().trim() !== '' && this.senha() !== '');

  entrar(): void {
    this.tentou.set(true);
    this.erro.set(null);
    if (!this.valido() || this.enviando()) return;

    this.enviando.set(true);
    this.auth.login({ usuario: this.usuario().trim(), senha: this.senha() }).subscribe({
      next: () => {
        this.enviando.set(false);
        void this.router.navigate(['/itens']);
      },
      error: (e: unknown) => {
        this.enviando.set(false);
        this.erro.set(mensagemDeErro(e));
      },
    });
  }

  atualizar(campo: 'usuario' | 'senha', evento: Event): void {
    if (evento.target instanceof HTMLInputElement) {
      this[campo].set(evento.target.value);
    }
  }
}

function mensagemDeErro(e: unknown): string {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 401) return 'Usuário ou senha inválidos.';
    if (e.status === 0) return 'Não foi possível conectar à API.';
    const msg = (e.error as { mensagem?: unknown } | null)?.mensagem;
    if (typeof msg === 'string' && msg) return msg;
  }
  return 'Não foi possível entrar. Tente novamente.';
}
