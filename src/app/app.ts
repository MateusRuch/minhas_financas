import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { CardModule } from '@openng/optimus-ui/card';
import { DatePickerModule } from '@openng/optimus-ui/datepicker';
import { DialogModule } from '@openng/optimus-ui/dialog';
import { InputNumberModule } from '@openng/optimus-ui/inputnumber';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { SelectButtonModule } from '@openng/optimus-ui/selectbutton';
import { TableModule } from '@openng/optimus-ui/table';
import { TagModule } from '@openng/optimus-ui/tag';
import { ToggleSwitchModule } from '@openng/optimus-ui/toggleswitch';
import { ToolbarModule } from '@openng/optimus-ui/toolbar';
import { TipoTransacao, Transacao } from './models/transacao.model';

@Component({
  imports: [
    CurrencyPipe,
    DatePipe,
    ReactiveFormsModule,
    ButtonModule,
    CardModule,
    DatePickerModule,
    DialogModule,
    InputNumberModule,
    InputTextModule,
    SelectButtonModule,
    TableModule,
    TagModule,
    ToggleSwitchModule,
    ToolbarModule,
  ],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly fb = inject(FormBuilder);

  readonly transacoes = signal<Transacao[]>([
    {
      id: 1,
      descricao: 'Salário',
      categoria: 'Renda',
      data: new Date(2026, 9, 5),
      valor: 5200,
      tipo: 'receita',
      efetivada: true,
    },
    {
      id: 2,
      descricao: 'Aluguel',
      categoria: 'Moradia',
      data: new Date(2026, 9, 8),
      valor: 1650,
      tipo: 'despesa',
      efetivada: true,
    },  
    {
      id: 3,
      descricao: 'Mercado',
      categoria: 'Alimentação',
      data: new Date(2026, 9, 12),
      valor: 486.75,
      tipo: 'despesa',
      efetivada: true,
    },
    {
      id: 4,
      descricao: 'Freelance',
      categoria: 'Renda extra',
      data: new Date(2026, 9, 20),
      valor: 900,
      tipo: 'receita',
      efetivada: false,
    },
  ]);

  private proximoId = 5;

  readonly dialogFormVisible = signal(false);
  readonly dialogDetailsVisible = signal(false);
  readonly dialogRemoveVisible = signal(false);
  readonly transacaoSelected = signal<Transacao | null>(null);
  readonly editMode = signal(false);
  readonly filterText = signal('');
  readonly tiposTransacao: { label: string; value: TipoTransacao }[] = [
    { label: 'Despesa', value: 'despesa' },
    { label: 'Receita', value: 'receita' },
  ];
  private readonly idTransacaoEdit = signal<number | null>(null);

  readonly formTransacao = this.fb.nonNullable.group({
    descricao: ['', [Validators.required, Validators.minLength(3)]],
    categoria: ['', [Validators.required, Validators.minLength(3)]],
    data: [new Date(), Validators.required],
    valor: [0, [Validators.required, Validators.min(0.01)]],
    tipo: ['despesa' as TipoTransacao, Validators.required],
    efetivada: [true],
  });

  readonly transacoesFiltradas = computed(() => {
    const termo = this.filterText().trim().toLocaleLowerCase('pt-BR');
    if (!termo) return this.transacoes();

    return this.transacoes().filter(({ descricao, categoria, tipo }) =>
      `${descricao} ${categoria} ${tipo}`.toLocaleLowerCase('pt-BR').includes(termo),
    );
  });

  readonly totais = computed(() => {
    const transacoes = this.transacoes();
    const receitas = transacoes
      .filter(({ tipo }) => tipo === 'receita')
      .reduce((total, { valor }) => total + valor, 0);
    const despesas = transacoes
      .filter(({ tipo }) => tipo === 'despesa')
      .reduce((total, { valor }) => total + valor, 0);

    return { receitas, despesas, saldo: receitas - despesas };
  });

  setFilterText(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.filterText.set(event.target.value);
    }
  }

  formOpen(): void {
    this.editMode.set(false);
    this.idTransacaoEdit.set(null);
    this.formTransacao.reset({
      descricao: '',
      categoria: '',
      data: new Date(),
      valor: 0,
      tipo: 'despesa',
      efetivada: true,
    });
    this.dialogFormVisible.set(true);
  }

  formOpenEdit(transacao: Transacao): void {
    this.editMode.set(true);
    this.idTransacaoEdit.set(transacao.id);
    this.formTransacao.reset({
      descricao: transacao.descricao,
      categoria: transacao.categoria,
      data: transacao.data,
      valor: transacao.valor,
      tipo: transacao.tipo,
      efetivada: transacao.efetivada,
    });
    this.dialogFormVisible.set(true);
  }

  formSave(): void {
    if (this.formTransacao.invalid) {
      this.formTransacao.markAllAsTouched();
      return;
    }

    const formValue = this.formTransacao.getRawValue();
    const id = this.idTransacaoEdit();

    if (this.editMode() && id !== null) {
      this.transacoes.update((transacoes) =>
        transacoes.map((transacao) => (transacao.id === id ? { ...formValue, id } : transacao)),
      );
    } else {
      this.transacoes.update((transacoes) => [
        ...transacoes,
        { ...formValue, id: this.proximoId++ },
      ]);
    }

    this.dialogFormVisible.set(false);
  }

  detailsOpen(transacao: Transacao): void {
    this.transacaoSelected.set(transacao);
    this.dialogDetailsVisible.set(true);
  }

  removeOpen(transacao: Transacao): void {
    this.transacaoSelected.set(transacao);
    this.dialogRemoveVisible.set(true);
  }

  remove(transacao: Transacao): void {
    this.transacoes.update((transacoes) => transacoes.filter(({ id }) => id !== transacao.id));
    this.dialogRemoveVisible.set(false);
    this.transacaoSelected.set(null);
  }
}
