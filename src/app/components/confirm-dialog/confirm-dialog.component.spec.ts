import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfirmDialogComponent } from './confirm-dialog.component';

describe('ConfirmDialogComponent', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function criar() {
    const fixture = TestBed.createComponent(ConfirmDialogComponent);
    fixture.componentRef.setInput('mensagem', 'Tem certeza?');
    fixture.detectChanges();
    const emitido = vi.fn();
    fixture.componentInstance.confirmado.subscribe(emitido);
    return { fixture, emitido, comp: fixture.componentInstance as any };
  }

  it('confirmar fecha o diálogo e emite confirmado', () => {
    const { comp, emitido } = criar();
    comp.visivel.set(true);
    comp.confirmar();
    expect(comp.visivel()).toBe(false);
    expect(emitido).toHaveBeenCalledTimes(1);
  });

  it('cancelar fecha o diálogo sem emitir confirmado', () => {
    const { comp, emitido } = criar();
    comp.visivel.set(true);
    comp.cancelar();
    expect(comp.visivel()).toBe(false);
    expect(emitido).not.toHaveBeenCalled();
  });
});
