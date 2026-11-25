import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { CardModule } from '@openng/optimus-ui/card';
import { TableModule } from '@openng/optimus-ui/table';
import { ItemService } from '../../services/item.service';

@Component({
  selector: 'app-itens-comprados',
  imports: [CurrencyPipe, CardModule, TableModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './itens-comprados.component.html',
})
export class ItensCompradosComponent implements OnInit {
  protected readonly itemService = inject(ItemService);

  protected readonly itens = this.itemService.itensComprados;
  protected readonly saldoFinal = this.itemService.saldoFinal;
  protected readonly erro = this.itemService.erro;

  ngOnInit(): void {
    this.itemService.limparErro();
    this.itemService.listarComprados().subscribe({ error: () => undefined });
  }
}
