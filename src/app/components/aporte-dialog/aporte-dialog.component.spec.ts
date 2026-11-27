import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AporteDialogComponent } from './aporte-dialog.component';

registerLocaleData(localePt, 'pt-BR');

describe('AporteDialogComponent', () => {
  beforeEach(() => TestBed.resetTestingModule());

  async function criar(saldoDisponivel = 100) {
    const fixture = TestBed.createComponent(AporteDialogComponent);
    fixture.componentRef.setInput('saldoDisponivel', saldoDisponivel);
    fixture.detectChanges();
    const emitido = vi.fn();
    fixture.componentInstance.aportar.subscribe(emitido);
    const comp = fixture.componentInstance as any;
    comp.visivel.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    return { fixture, emitido, comp };
  }

  it('valor vazio, zero ou negativo deixa o formulário inválido e não emite', async () => {
    const { comp, emitido } = await criar();
    for (const valor of ['', '0', '-5']) {
      comp.valor.set(valor);
      expect(comp.invalido()).toBe(true);
      comp.enviar();
    }
    expect(emitido).not.toHaveBeenCalled();
  });

  it('origem saldo disponível com valor acima do saldo fica inválido', async () => {
    const { comp } = await criar(50);
    comp.origem.set('saldoDisponivel');
    comp.valor.set('60');
    expect(comp.invalido()).toBe(true);
    comp.valor.set('50');
    expect(comp.invalido()).toBe(false);
  });

  it('valor válido emite { valor, origem } e aceita vírgula decimal', async () => {
    const { comp, emitido } = await criar();
    comp.valor.set('10,50');
    comp.enviar();
    expect(emitido).toHaveBeenCalledWith({ valor: 10.5, origem: 'externa' });
  });

  it('não emite enquanto processando', async () => {
    const { fixture, comp, emitido } = await criar();
    fixture.componentRef.setInput('processando', true);
    comp.valor.set('10');
    comp.enviar();
    expect(emitido).not.toHaveBeenCalled();
  });

  it('cancelar fecha sem emitir', async () => {
    const { comp, emitido } = await criar();
    comp.valor.set('10');
    comp.cancelar();
    expect(comp.visivel()).toBe(false);
    expect(emitido).not.toHaveBeenCalled();
  });

  it('limpa os campos ao abrir de novo', async () => {
    const { fixture, comp } = await criar();
    comp.valor.set('10');
    comp.origem.set('saldoDisponivel');
    comp.visivel.set(false);
    fixture.detectChanges();
    comp.visivel.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(comp.valor()).toBe('');
    expect(comp.origem()).toBe('externa');
  });

  it('mostra o erro recebido por input', async () => {
    const { fixture } = await criar();
    fixture.componentRef.setInput('erro', 'saldo disponível insuficiente para o aporte');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.body.textContent).toContain('saldo disponível insuficiente para o aporte');
  });
});
