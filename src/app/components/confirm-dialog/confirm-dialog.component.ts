import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { DialogModule } from '@openng/optimus-ui/dialog';

/** Diálogo de confirmação reutilizável (Compra e exclusão). */
@Component({
  selector: 'app-confirm-dialog',
  imports: [ButtonModule, DialogModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p-dialog
      [header]="titulo()"
      [modal]="true"
      [closable]="true"
      [style]="{ width: '26rem', maxWidth: '95vw' }"
      [(visible)]="visivel"
    >
      <p class="m-0 text-sm">{{ mensagem() }}</p>
      <ng-template #footer>
        <p-button label="Cancelar" [text]="true" (onClick)="cancelar()" />
        <p-button [label]="rotuloConfirmar()" [severity]="severidade()" (onClick)="confirmar()" />
      </ng-template>
    </p-dialog>
  `,
})
export class ConfirmDialogComponent {
  readonly visivel = model(false);
  readonly titulo = input('Confirmar');
  readonly mensagem = input.required<string>();
  readonly rotuloConfirmar = input('Confirmar');
  readonly severidade = input<'danger' | 'success' | 'secondary' | 'info'>('danger');

  readonly confirmado = output<void>();

  protected confirmar(): void {
    this.visivel.set(false);
    this.confirmado.emit();
  }

  protected cancelar(): void {
    this.visivel.set(false);
  }
}
