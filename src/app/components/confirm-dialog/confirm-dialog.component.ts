import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { DialogModule } from '@openng/optimus-ui/dialog';

/** Diálogo de confirmação reutilizável (Compra e exclusão). */
@Component({
  selector: 'app-confirm-dialog',
  imports: [ButtonModule, DialogModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './confirm-dialog.component.html',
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
