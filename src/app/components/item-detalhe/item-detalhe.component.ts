import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ButtonModule } from '@openng/optimus-ui/button';
import { CardModule } from '@openng/optimus-ui/card';
import { DialogModule } from '@openng/optimus-ui/dialog';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { MessageModule } from '@openng/optimus-ui/message';
import { TableModule } from '@openng/optimus-ui/table';
import { TagModule } from '@openng/optimus-ui/tag';
import { firstValueFrom } from 'rxjs';
import { Item } from '../../models/item.model';
import { Movimentacao, OrigemAporte, TipoMovimentacao } from '../../models/movimentacao.model';
import { ItemService, mensagemDeErro } from '../../services/item.service';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';

const ROTULOS_TIPO: Record<TipoMovimentacao, string> = {
  APORTE_EXTERNO: 'Aporte externo',
  APORTE_SALDO: 'Aporte do saldo disponível',
  TRANSFERENCIA: 'Transferência',
  COMPRA: 'Compra',
  EXCLUSAO: 'Exclusão',
  EXCEDENTE: 'Excedente',
};

/** Detalhe do Item (`/itens/:id`): dados, histórico e operações. */
@Component({
  selector: 'app-item-detalhe',
  imports: [
    CurrencyPipe,
    DatePipe,
    RouterLink,
    ButtonModule,
    CardModule,
    DialogModule,
    InputTextModule,
    MessageModule,
    TableModule,
    TagModule,
    ConfirmDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './item-detalhe.component.html',
})
export class ItemDetalheComponent {
  private readonly itemService = inject(ItemService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  private readonly idParam = this.route.snapshot.paramMap.get('id');
  protected readonly itemId =
    this.idParam !== null && /^\d+$/.test(this.idParam) ? Number(this.idParam) : null;

  protected readonly carregando = signal(true);
  protected readonly item = signal<Item | null>(null);
  protected readonly movimentacoes = signal<Movimentacao[]>([]);
  protected readonly erroCarga = signal<string | null>(null);
  protected readonly erroOperacao = signal<string | null>(null);
  protected readonly processando = signal(false);

  protected readonly aporteVisivel = signal(false);
  protected readonly transferenciaVisivel = signal(false);
  protected readonly compraVisivel = signal(false);
  protected readonly exclusaoVisivel = signal(false);

  protected readonly valorAporte = signal('');
  protected readonly origemAporte = signal<OrigemAporte>('externa');
  protected readonly valorTransferencia = signal('');
  protected readonly destinoTransferencia = signal<number | null>(null);

  protected readonly saldoDisponivel = this.itemService.saldoDisponivel;

  protected readonly meta = computed(() => (this.item() ? 2 * this.item()!.valor : 0));
  protected readonly liberado = computed(() => {
    const item = this.item();
    return item !== null && !item.comprado && item.valorInvestido >= 2 * item.valor;
  });
  protected readonly comprado = computed(() => this.item()?.comprado === true);
  /** Possíveis destinos de Transferência: outros Itens_Nao_Comprado. */
  protected readonly destinos = computed(() =>
    this.itemService.itens().filter((outro) => outro.id !== this.itemId),
  );

  constructor() {
    void this.carregar();
  }

  private async carregar(): Promise<void> {
    if (this.itemId === null) {
      this.erroCarga.set('item não encontrado');
      this.carregando.set(false);
      return;
    }
    try {
      const [item] = await Promise.all([
        firstValueFrom(this.itemService.obter(this.itemId)),
        firstValueFrom(this.itemService.carregarSaldoDisponivel()),
        firstValueFrom(this.itemService.listar()),
      ]);
      this.item.set(item);
      await this.carregarMovimentacoes();
    } catch (erro) {
      this.item.set(null);
      this.erroCarga.set(mensagemDeErro(erro));
    } finally {
      this.carregando.set(false);
    }
  }

  private async carregarMovimentacoes(): Promise<void> {
    if (this.itemId === null) {
      return;
    }
    this.movimentacoes.set(await firstValueFrom(this.itemService.listarMovimentacoes(this.itemId)));
  }

  /** Recarrega Item, saldo e histórico após uma operação. */
  private async recarregar(): Promise<void> {
    if (this.itemId === null) {
      return;
    }
    this.item.set(await firstValueFrom(this.itemService.obter(this.itemId)));
    await this.carregarMovimentacoes();
  }

  protected rotuloTipo(tipo: TipoMovimentacao): string {
    return ROTULOS_TIPO[tipo];
  }

  protected rotuloItem(id: number | null): string {
    return id === null ? '—' : `Item #${id}`;
  }

  protected rotuloOrigem(mov: Movimentacao): string {
    if (mov.tipo === 'APORTE_EXTERNO') {
      return 'Externa';
    }
    if (mov.tipo === 'APORTE_SALDO') {
      return 'Saldo disponível';
    }
    return this.rotuloItem(mov.itemOrigemId);
  }

  protected rotuloDestino(mov: Movimentacao): string {
    if (mov.itemDestinoId === null) {
      return mov.tipo === 'EXCLUSAO' || mov.tipo === 'EXCEDENTE' ? 'Saldo disponível' : '—';
    }
    return this.rotuloItem(mov.itemDestinoId);
  }

  protected abrirAporte(): void {
    this.erroOperacao.set(null);
    this.valorAporte.set('');
    this.origemAporte.set('externa');
    this.aporteVisivel.set(true);
  }

  protected abrirTransferencia(): void {
    this.erroOperacao.set(null);
    this.valorTransferencia.set('');
    this.destinoTransferencia.set(null);
    this.transferenciaVisivel.set(true);
  }

  protected abrirCompra(): void {
    this.erroOperacao.set(null);
    this.compraVisivel.set(true);
  }

  protected abrirExclusao(): void {
    this.erroOperacao.set(null);
    this.exclusaoVisivel.set(true);
  }

  protected lerValor(texto: string): number {
    return Number(texto.replace(',', '.'));
  }

  protected aporteInvalido(): boolean {
    const valor = this.lerValor(this.valorAporte());
    if (!Number.isFinite(valor) || valor <= 0) {
      return true;
    }
    return this.origemAporte() === 'saldoDisponivel' && valor > this.saldoDisponivel();
  }

  protected transferenciaInvalida(): boolean {
    const valor = this.lerValor(this.valorTransferencia());
    const item = this.item();
    return (
      this.destinoTransferencia() === null ||
      item === null ||
      !Number.isFinite(valor) ||
      valor <= 0 ||
      valor > item.valorInvestido
    );
  }

  protected async aportar(): Promise<void> {
    if (this.itemId === null || this.aporteInvalido()) {
      return;
    }
    await this.executar(this.aporteVisivel, async () => {
      await firstValueFrom(
        this.itemService.aportar(this.itemId!, this.lerValor(this.valorAporte()), this.origemAporte()),
      );
      await this.recarregar();
    });
  }

  protected async transferir(): Promise<void> {
    const destino = this.destinoTransferencia();
    if (this.itemId === null || destino === null || this.transferenciaInvalida()) {
      return;
    }
    await this.executar(this.transferenciaVisivel, async () => {
      await firstValueFrom(
        this.itemService.transferir(this.itemId!, destino, this.lerValor(this.valorTransferencia())),
      );
      await this.recarregar();
    });
  }

  protected async comprar(): Promise<void> {
    if (this.itemId === null) {
      return;
    }
    await this.executar(null, async () => {
      await firstValueFrom(this.itemService.comprar(this.itemId!));
      await this.router.navigate(['/comprados']);
    });
  }

  protected async excluir(): Promise<void> {
    if (this.itemId === null) {
      return;
    }
    await this.executar(null, async () => {
      await firstValueFrom(this.itemService.excluir(this.itemId!));
      await this.router.navigate(['/itens']);
    });
  }

  /** Executa uma operação, fecha o diálogo em sucesso e exibe o erro da API em falha. */
  private async executar(
    dialogo: { set(valor: boolean): void } | null,
    operacao: () => Promise<void>,
  ): Promise<void> {
    this.erroOperacao.set(null);
    this.processando.set(true);
    try {
      await operacao();
      dialogo?.set(false);
    } catch (erro) {
      this.erroOperacao.set(mensagemDeErro(erro));
    } finally {
      this.processando.set(false);
    }
  }

  protected valorDoEvento(evento: Event): string {
    return evento.target instanceof HTMLInputElement || evento.target instanceof HTMLSelectElement
      ? evento.target.value
      : '';
  }

  protected escolherDestino(evento: Event): void {
    const valor = this.valorDoEvento(evento);
    this.destinoTransferencia.set(valor === '' ? null : Number(valor));
  }

  protected escolherOrigem(evento: Event): void {
    this.origemAporte.set(this.valorDoEvento(evento) === 'saldoDisponivel' ? 'saldoDisponivel' : 'externa');
  }
}
