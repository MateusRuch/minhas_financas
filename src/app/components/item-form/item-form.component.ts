import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { disabled, form, FormField, min, required, submit, validate } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ButtonModule } from '@openng/optimus-ui/button';
import { CardModule } from '@openng/optimus-ui/card';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { MessageModule } from '@openng/optimus-ui/message';
import { firstValueFrom } from 'rxjs';
import { Item } from '../../models/item.model';
import { ItemService, mensagemDeErro } from '../../services/item.service';

interface ItemFormModel {
  nome: string;
  valor: number;
}

/** Formulário de criação (`/itens/novo`) e edição de Item, com Signal Forms. */
@Component({
  selector: 'app-item-form',
  imports: [FormField, RouterLink, ButtonModule, CardModule, InputTextModule, MessageModule],
  templateUrl: './item-form.component.html',
})
export class ItemFormComponent {
  private readonly itemService = inject(ItemService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  private readonly idParam = this.route.snapshot.paramMap.get('id');
  /** `id` do Item em edição; `null` na criação (`/itens/novo`). */
  readonly itemId = this.idParam !== null && /^\d+$/.test(this.idParam) ? Number(this.idParam) : null;
  readonly editando = this.itemId !== null;

  readonly carregando = signal(this.editando);
  readonly item = signal<Item | null>(null);
  readonly erroApi = signal<string | null>(null);
  /** Item comprado não pode ser editado (Requisito 3.4). */
  readonly bloqueado = computed(() => this.item()?.comprado === true);

  readonly modelo = signal<ItemFormModel>({ nome: '', valor: 0 });

  readonly formulario = form(this.modelo, (caminho) => {
    required(caminho.nome, { message: 'Informe o nome do item.' });
    validate(caminho.nome, ({ value }) =>
      value().trim().length > 0 ? null : { kind: 'required', message: 'Informe o nome do item.' },
    );
    min(caminho.valor, 0.01, { message: 'O valor deve ser maior que zero.' });
    validate(caminho.valor, ({ value }) =>
      Number.isFinite(value()) ? null : { kind: 'number', message: 'Informe um valor numérico.' },
    );
    disabled(caminho, () => this.bloqueado());
  });

  constructor() {
    if (this.itemId !== null) {
      this.itemService
        .obter(this.itemId)
        .pipe(takeUntilDestroyed())
        .subscribe({
          next: (item) => {
            this.item.set(item);
            this.modelo.set({ nome: item.nome, valor: item.valor });
            this.carregando.set(false);
          },
          error: (erro: unknown) => {
            this.erroApi.set(mensagemDeErro(erro));
            this.carregando.set(false);
          },
        });
    }
  }

  async salvar(): Promise<void> {
    if (this.bloqueado()) {
      return;
    }
    this.erroApi.set(null);
    await submit(this.formulario, async () => {
      const { nome, valor } = this.modelo();
      const entrada = { nome: nome.trim(), valor };
      try {
        await firstValueFrom(
          this.itemId === null
            ? this.itemService.criar(entrada)
            : this.itemService.atualizar(this.itemId, entrada),
        );
        await this.router.navigate(['/itens']);
      } catch (erro) {
        this.erroApi.set(mensagemDeErro(erro));
      }
    });
  }
}
