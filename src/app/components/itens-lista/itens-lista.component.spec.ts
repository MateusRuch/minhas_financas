import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Item } from '../../models/item.model';
import { ItemService } from '../../services/item.service';
import { ItensListaComponent } from './itens-lista.component';

registerLocaleData(localePt, 'pt-BR');

function criar(itens: Item[]) {
  const listar = vi.fn(() => of(itens));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      {
        provide: ItemService,
        useValue: {
          itens: signal(itens),
          erro: signal<string | null>(null),
          limparErro: vi.fn(),
          listar,
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(ItensListaComponent);
  fixture.detectChanges();
  return { fixture, listar, el: fixture.nativeElement as HTMLElement };
}

describe('ItensListaComponent', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('exibe "em andamento" abaixo da meta e "liberado" na meta ou acima', () => {
    const { el, listar } = criar([
      { id: 1, nome: 'Notebook', valor: 100, valorInvestido: 199.99, comprado: false },
      { id: 2, nome: 'Celular', valor: 100, valorInvestido: 200, comprado: false },
      { id: 3, nome: 'Fone', valor: 50, valorInvestido: 0, comprado: false },
    ]);
    expect(listar).toHaveBeenCalled();
    const linhas = Array.from(el.querySelectorAll('tbody tr'));
    expect(linhas).toHaveLength(3);
    expect(linhas[0].textContent).toContain('em andamento');
    expect(linhas[0].textContent).not.toContain('liberado');
    expect(linhas[1].textContent).toContain('liberado');
    expect(linhas[2].textContent).toContain('em andamento');
  });

  it('exibe nome, valor investido e meta (2 × valor) em reais pt-BR', () => {
    const { el } = criar([
      { id: 1, nome: 'Notebook', valor: 1500, valorInvestido: 250.5, comprado: false },
    ]);
    const texto = el.querySelector('tbody tr')?.textContent ?? '';
    expect(texto).toContain('Notebook');
    expect(texto).toContain('R$');
    expect(texto).toContain('250,50');
    expect(texto).toContain('3.000,00');
  });

  it('tem links para /itens/novo e /itens/:id', () => {
    const { el } = criar([{ id: 7, nome: 'Moto', valor: 10, valorInvestido: 0, comprado: false }]);
    const hrefs = Array.from(el.querySelectorAll('[href]')).map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/itens/7');
    expect(el.innerHTML).toContain('/itens/novo');
  });

  it('exibe mensagem quando não há itens', () => {
    const { el } = criar([]);
    expect(el.textContent).toContain('Nenhum item cadastrado.');
  });
});
