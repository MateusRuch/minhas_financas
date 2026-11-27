import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Item } from '../../models/item.model';
import { TransferenciaDialogComponent } from './transferencia-dialog.component';

registerLocaleData(localePt, 'pt-BR');

const destinos: Item[] = [
  { id: 2, nome: 'Celular', valor: 100, valorInvestido: 0, comprado: false },
  { id: 3, nome: 'Bicicleta', valor: 50, valorInvestido: 10, comprado: false },
];

describe('TransferenciaDialogComponent', () => {
  beforeEach(() => TestBed.resetTestingModule());

  async function criar(valorMaximo = 80) {
    const fixture = TestBed.createComponent(TransferenciaDialogComponent);
    fixture.componentRef.setInput('destinos', destinos);
    fixture.componentRef.setInput('valorMaximo', valorMaximo);
    fixture.detectChanges();
    const emitido = vi.fn();
    fixture.componentInstance.transferir.subscribe(emitido);
    const comp = fixture.componentInstance as any;
    comp.visivel.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    return { fixture, emitido, comp };
  }

  it('sem destino escolhido fica inválido e não emite', async () => {
    const { comp, emitido } = await criar();
    comp.valor.set('10');
    expect(comp.invalido()).toBe(true);
    comp.enviar();
    expect(emitido).not.toHaveBeenCalled();
  });

  it('valor acima do máximo ou não positivo fica inválido', async () => {
    const { comp } = await criar(80);
    comp.destinoId.set(2);
    for (const valor of ['81', '0', '-1', '']) {
      comp.valor.set(valor);
      expect(comp.invalido()).toBe(true);
    }
    comp.valor.set('80');
    expect(comp.invalido()).toBe(false);
  });

  it('dados válidos emitem { destinoId, valor }', async () => {
    const { comp, emitido } = await criar();
    comp.destinoId.set(3);
    comp.valor.set('25,5');
    comp.enviar();
    expect(emitido).toHaveBeenCalledWith({ destinoId: 3, valor: 25.5 });
  });

  it('cancelar fecha sem emitir', async () => {
    const { comp, emitido } = await criar();
    comp.destinoId.set(2);
    comp.valor.set('10');
    comp.cancelar();
    expect(comp.visivel()).toBe(false);
    expect(emitido).not.toHaveBeenCalled();
  });

  it('mostra os destinos recebidos por input como opções', async () => {
    await criar();
    const opcoes = Array.from(document.body.querySelectorAll('option')).map((o) => o.textContent?.trim());
    expect(opcoes).toContain('Celular');
    expect(opcoes).toContain('Bicicleta');
  });
});
