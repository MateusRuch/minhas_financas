import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Item } from '../../models/item.model';
import { ItemService } from '../../services/item.service';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';
import { ItemDetalheComponent } from './item-detalhe.component';

registerLocaleData(localePt, 'pt-BR');

async function criar(item: Item) {
  const servico = {
    itens: signal<Item[]>([]),
    saldoDisponivel: signal(0),
    obter: vi.fn(() => of(item)),
    carregarSaldoDisponivel: vi.fn(() => of(0)),
    listar: vi.fn(() => of([])),
    listarMovimentacoes: vi.fn(() => of([])),
    comprar: vi.fn(() => of(undefined)),
    excluir: vi.fn(() => of(undefined)),
    aportar: vi.fn(() => of(undefined)),
    transferir: vi.fn(() => of(undefined)),
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: ItemService, useValue: servico },
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { paramMap: convertToParamMap({ id: String(item.id) }) } },
      },
    ],
  });
  const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  const fixture = TestBed.createComponent(ItemDetalheComponent);
  await fixture.whenStable();
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const botao = (rotulo: string) =>
    Array.from(el.querySelectorAll('p-button')).find(
      (b) => b.getAttribute('label') === rotulo,
    ) as HTMLElement | undefined;
  return { fixture, servico, navigate, el, botao };
}

const emAndamento: Item = { id: 1, nome: 'Notebook', valor: 100, valorInvestido: 50, comprado: false };
const liberado: Item = { id: 2, nome: 'Celular', valor: 100, valorInvestido: 200, comprado: false };
const comprado: Item = { id: 3, nome: 'Carro', valor: 100, valorInvestido: 0, comprado: true };

function botaoInterno(host: HTMLElement | undefined): HTMLButtonElement | null {
  return host?.querySelector('button') ?? null;
}

describe('ItemDetalheComponent', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('item em andamento: status "em andamento" e Comprar desabilitado', async () => {
    const { el, botao } = await criar(emAndamento);
    expect(el.textContent).toContain('em andamento');
    expect(botaoInterno(botao('Comprar'))?.disabled).toBe(true);
    expect(botao('Aportar')).toBeDefined();
  });

  it('item liberado: status "liberado" e Comprar habilitado', async () => {
    const { el, botao } = await criar(liberado);
    expect(el.textContent).toContain('liberado');
    expect(botaoInterno(botao('Comprar'))?.disabled).toBe(false);
  });

  it('item comprado: oculta Editar, Aportar, Transferir, Comprar e Excluir', async () => {
    const { el, botao } = await criar(comprado);
    expect(el.textContent).toContain('comprado');
    for (const rotulo of ['Editar', 'Aportar', 'Transferir', 'Comprar', 'Excluir']) {
      expect(botao(rotulo)).toBeUndefined();
    }
  });

  it('Comprar só chama a API depois da confirmação', async () => {
    const { fixture, servico, navigate, botao } = await criar(liberado);
    botaoInterno(botao('Comprar'))!.click();
    fixture.detectChanges();
    expect(servico.comprar).not.toHaveBeenCalled();

    const dialogos = fixture.debugElement
      .queryAll((d) => d.componentInstance instanceof ConfirmDialogComponent)
      .map((d) => d.componentInstance as ConfirmDialogComponent);
    const compra = dialogos.find((d) => d.titulo() === 'Confirmar compra')!;
    expect(compra.visivel()).toBe(true);

    (compra as any).confirmar();
    await fixture.whenStable();
    expect(servico.comprar).toHaveBeenCalledWith(2);
    expect(navigate).toHaveBeenCalledWith(['/comprados']);
  });

  it('Excluir só chama a API depois da confirmação; cancelar não exclui', async () => {
    const { fixture, servico, navigate, botao } = await criar(emAndamento);
    botaoInterno(botao('Excluir'))!.click();
    fixture.detectChanges();
    expect(servico.excluir).not.toHaveBeenCalled();

    const dialogo = fixture.debugElement
      .queryAll((d) => d.componentInstance instanceof ConfirmDialogComponent)
      .map((d) => d.componentInstance as ConfirmDialogComponent)
      .find((d) => d.titulo() === 'Confirmar exclusão')!;
    expect(dialogo.visivel()).toBe(true);

    (dialogo as any).cancelar();
    await fixture.whenStable();
    expect(servico.excluir).not.toHaveBeenCalled();

    botaoInterno(botao('Excluir'))!.click();
    fixture.detectChanges();
    (dialogo as any).confirmar();
    await fixture.whenStable();
    expect(servico.excluir).toHaveBeenCalledWith(1);
    expect(navigate).toHaveBeenCalledWith(['/itens']);
  });
});
