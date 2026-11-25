import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { CardModule } from '@openng/optimus-ui/card';
import { ItemService } from '../../services/item.service';

@Component({
  selector: 'app-saldo-disponivel',
  imports: [CurrencyPipe, CardModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './saldo-disponivel.component.html',
})
export class SaldoDisponivelComponent implements OnInit {
  protected readonly itemService = inject(ItemService);

  protected readonly saldoDisponivel = this.itemService.saldoDisponivel;
  protected readonly erro = this.itemService.erro;

  ngOnInit(): void {
    this.itemService.limparErro();
    this.itemService.carregarSaldoDisponivel().subscribe({ error: () => undefined });
  }
}
