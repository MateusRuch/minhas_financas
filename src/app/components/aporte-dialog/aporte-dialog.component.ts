import { CurrencyPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { DialogModule } from '@openng/optimus-ui/dialog';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { MessageModule } from '@openng/optimus-ui/message';
import { OrigemAporte } from '../../models/movimentacao.model';

export interface PedidoAporte {
  valor: number;
  origem: OrigemAporte;
}

/** Converte o texto digitado em número, aceitando vírgula decimal. */
export function lerValor(texto: string): number {
  return texto.trim() === '' ? NaN : Number(texto.replace(',', '.'));
}

/** Diálogo de Aporte. Valida os campos e emite o pedido; quem chama a API é o pai. */
@Component({
  selector: 'app-aporte-dialog',
  imports: [CurrencyPipe, ButtonModule, DialogModule, InputTextModule, MessageModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p-dialog
      header="Aportar"
      [modal]="true"
      [style]="{ width: '26rem', maxWidth: '95vw' }"
      [(visible)]="visivel"
    >
      <form class="flex flex-col gap-4" novalidate (submit)="$event.preventDefault(); enviar()">
        <label class="flex flex-col gap-2 text-sm font-medium">
          <span>Valor (R$)</span>
          <input
            pInputText
            type="number"
            step="0.01"
            min="0"
            [value]="valor()"
            (input)="valor.set(textoDoEvento($event))"
          />
        </label>
        <label class="flex flex-col gap-2 text-sm font-medium">
          <span>Origem do dinheiro</span>
          <select
            class="rounded border border-gray-300 px-3 py-2 font-normal"
            [value]="origem()"
            (change)="escolherOrigem($event)"
          >
            <option value="externa">Externa</option>
            <option value="saldoDisponivel">
              Saldo disponível ({{ saldoDisponivel() | currency: 'BRL' : 'symbol' : '1.2-2' : 'pt-BR' }})
            </option>
          </select>
        </label>
        @if (erro()) {
          <p-message severity="error">{{ erro() }}</p-message>
        }
        <div class="flex justify-end gap-2">
          <p-button label="Cancelar" [text]="true" (onClick)="cancelar()" />
          <p-button type="submit" label="Aportar" [disabled]="invalido() || processando()" />
        </div>
      </form>
    </p-dialog>
  `,
})
export class AporteDialogComponent {
  /** Abre e fecha o diálogo; ligado ao pai com `[(visivel)]`. */
  readonly visivel = model(false);
  readonly saldoDisponivel = input.required<number>();
  readonly processando = input(false);
  readonly erro = input<string | null>(null);

  /** Pedido validado, com o valor já convertido para número. */
  readonly aportar = output<PedidoAporte>();

  protected readonly valor = signal('');
  protected readonly origem = signal<OrigemAporte>('externa');

  protected readonly invalido = computed(() => {
    const valor = lerValor(this.valor());
    if (!Number.isFinite(valor) || valor <= 0) {
      return true;
    }
    return this.origem() === 'saldoDisponivel' && valor > this.saldoDisponivel();
  });

  constructor() {
    // Campos limpos a cada abertura.
    effect(() => {
      if (this.visivel()) {
        this.valor.set('');
        this.origem.set('externa');
      }
    });
  }

  protected enviar(): void {
    if (this.invalido() || this.processando()) {
      return;
    }
    this.aportar.emit({ valor: lerValor(this.valor()), origem: this.origem() });
  }

  protected cancelar(): void {
    this.visivel.set(false);
  }

  protected escolherOrigem(evento: Event): void {
    this.origem.set(this.textoDoEvento(evento) === 'saldoDisponivel' ? 'saldoDisponivel' : 'externa');
  }

  protected textoDoEvento(evento: Event): string {
    return evento.target instanceof HTMLInputElement || evento.target instanceof HTMLSelectElement
      ? evento.target.value
      : '';
  }
}
