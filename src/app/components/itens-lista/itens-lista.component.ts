import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from '@openng/optimus-ui/button';
import { CardModule } from '@openng/optimus-ui/card';
import { TableModule } from '@openng/optimus-ui/table';
import { TagModule } from '@openng/optimus-ui/tag';
import { Item } from '../../models/item.model';
import { ItemService } from '../../services/item.service';

@Component({
  selector: 'app-itens-lista',
  imports: [CurrencyPipe, RouterLink, ButtonModule, CardModule, TableModule, TagModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './itens-lista.component.html',
})
export class ItensListaComponent implements OnInit {
  protected readonly itemService = inject(ItemService);

  protected readonly itens = this.itemService.itens;
  protected readonly erro = this.itemService.erro;

  ngOnInit(): void {
    this.itemService.limparErro();
    this.itemService.listar().subscribe({ error: () => undefined });
  }

  /** Meta do Item: `2 × valor`. */
  protected meta(item: Item): number {
    return 2 * item.valor;
  }

  /** Item_Liberado: não comprado e `valorInvestido >= 2 × valor`. */
  protected liberado(item: Item): boolean {
    return !item.comprado && item.valorInvestido >= this.meta(item);
  }
}
