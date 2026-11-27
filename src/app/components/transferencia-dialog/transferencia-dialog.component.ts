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
import { Item } from '../../models/item.model';
import { lerValor } from '../aporte-dialog/aporte-dialog.component';

export interface PedidoTransferencia {
  destinoId: number;
  valor: number;
}

/** Diálogo de Transferência. Valida os campos e emite o pedido; quem chama a API é o pai. */
@Component({
  selector: 'app-transferencia-dialog',
  imports: [CurrencyPipe, ButtonModule, DialogModule, InputTextModule, MessageModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p-dialog
      header="Transferir"
      [modal]="true"
      [style]="{ width: '26rem', maxWidth: '95vw' }"
      [(visible)]="visivel"
    >
      <form class="flex flex-col gap-4" novalidate (submit)="$event.preventDefault(); enviar()">
        <label class="flex flex-col gap-2 text-sm font-medium">
          <span>Item de destino</span>
          <select
            class="rounded border border-gray-300 px-3 py-2 font-normal"
            [value]="destinoId() ?? ''"
            (change)="escolherDestino($event)"
          >
            <option value="">Selecione...</option>
            @for (destino of destinos(); track destino.id) {
              <option [value]="destino.id">{{ destino.nome }}</option>
            }
          </select>
        </label>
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
          <small class="text-xs font-normal text-gray-600">
            Máximo: {{ valorMaximo() | currency: 'BRL' : 'symbol' : '1.2-2' : 'pt-BR' }}
          </small>
        </label>
        @if (erro()) {
          <p-message severity="error">{{ erro() }}</p-message>
        }
        <div class="flex justify-end gap-2">
          <p-button label="Cancelar" [text]="true" (onClick)="cancelar()" />
          <p-button type="submit" label="Transferir" [disabled]="invalido() || processando()" />
        </div>
      </form>
    </p-dialog>
  `,
})
export class TransferenciaDialogComponent {
  /** Abre e fecha o diálogo; ligado ao pai com `[(visivel)]`. */
  readonly visivel = model(false);
  /** Itens que podem receber a transferência (outros itens não comprados). */
  readonly destinos = input.required<Item[]>();
  /** `valorInvestido` do item de origem. */
  readonly valorMaximo = input.required<number>();
  readonly processando = input(false);
  readonly erro = input<string | null>(null);

  /** Pedido validado, com o valor já convertido para número. */
  readonly transferir = output<PedidoTransferencia>();

  protected readonly destinoId = signal<number | null>(null);
  protected readonly valor = signal('');

  protected readonly invalido = computed(() => {
    const valor = lerValor(this.valor());
    return (
      this.destinoId() === null ||
      !Number.isFinite(valor) ||
      valor <= 0 ||
      valor > this.valorMaximo()
    );
  });

  constructor() {
    // Campos limpos a cada abertura.
    effect(() => {
      if (this.visivel()) {
        this.destinoId.set(null);
        this.valor.set('');
      }
    });
  }

  protected enviar(): void {
    const destinoId = this.destinoId();
    if (destinoId === null || this.invalido() || this.processando()) {
      return;
    }
    this.transferir.emit({ destinoId, valor: lerValor(this.valor()) });
  }

  protected cancelar(): void {
    this.visivel.set(false);
  }

  protected escolherDestino(evento: Event): void {
    const texto = this.textoDoEvento(evento);
    this.destinoId.set(texto === '' ? null : Number(texto));
  }

  protected textoDoEvento(evento: Event): string {
    return evento.target instanceof HTMLInputElement || evento.target instanceof HTMLSelectElement
      ? evento.target.value
      : '';
  }
}
