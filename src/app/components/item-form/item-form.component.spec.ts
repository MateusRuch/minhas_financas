import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Item } from '../../models/item.model';
import { ItemService } from '../../services/item.service';
import { ItemFormComponent } from './item-form.component';

function criar(id: string | null, itemExistente?: Item) {
  const servico = {
    criar: vi.fn(() => of({ id: 1, nome: 'x', valor: 1, valorInvestido: 0, comprado: false })),
    atualizar: vi.fn(() => of({ id: 1, nome: 'x', valor: 1, valorInvestido: 0, comprado: false })),
    obter: vi.fn(() => of(itemExistente as Item)),
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: ItemService, useValue: servico },
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { paramMap: convertToParamMap(id === null ? {} : { id }) } },
      },
    ],
  });
  const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  const fixture = TestBed.createComponent(ItemFormComponent);
  fixture.detectChanges();
  return { fixture, servico, navigate, comp: fixture.componentInstance };
}

describe('ItemFormComponent', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('não envia com nome vazio', async () => {
    const { comp, servico, fixture } = criar(null);
    comp.modelo.set({ nome: '   ', valor: 10 });
    await comp.salvar();
    fixture.detectChanges();
    expect(servico.criar).not.toHaveBeenCalled();
    expect(comp.formulario.nome().invalid()).toBe(true);
  });

  it.each([0, -5])('não envia com valor %s', async (valor) => {
    const { comp, servico } = criar(null);
    comp.modelo.set({ nome: 'Notebook', valor });
    await comp.salvar();
    expect(servico.criar).not.toHaveBeenCalled();
    expect(comp.formulario.valor().invalid()).toBe(true);
  });

  it('cria o item com nome aparado e navega para /itens', async () => {
    const { comp, servico, navigate } = criar(null);
    comp.modelo.set({ nome: '  Notebook ', valor: 1500 });
    await comp.salvar();
    expect(servico.criar).toHaveBeenCalledWith({ nome: 'Notebook', valor: 1500 });
    expect(navigate).toHaveBeenCalledWith(['/itens']);
  });

  it('em edição carrega o item e chama atualizar', async () => {
    const { comp, servico } = criar('3', {
      id: 3,
      nome: 'Moto',
      valor: 100,
      valorInvestido: 10,
      comprado: false,
    });
    expect(comp.modelo()).toEqual({ nome: 'Moto', valor: 100 });
    comp.modelo.set({ nome: 'Moto', valor: 200 });
    await comp.salvar();
    expect(servico.atualizar).toHaveBeenCalledWith(3, { nome: 'Moto', valor: 200 });
  });

  it('item comprado exibe o aviso, desabilita o envio e não chama a API', async () => {
    const { comp, servico, fixture } = criar('4', {
      id: 4,
      nome: 'Carro',
      valor: 100,
      valorInvestido: 100,
      comprado: true,
    });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'item comprado está bloqueado para edição',
    );
    expect(comp.bloqueado()).toBe(true);
    await comp.salvar();
    expect(servico.atualizar).not.toHaveBeenCalled();
  });
});
