import { Routes } from '@angular/router';
import { ItemDetalheComponent } from './components/item-detalhe/item-detalhe.component';
import { ItemFormComponent } from './components/item-form/item-form.component';
import { ItensCompradosComponent } from './components/itens-comprados/itens-comprados.component';
import { ItensListaComponent } from './components/itens-lista/itens-lista.component';
import { SaldoDisponivelComponent } from './components/saldo-disponivel/saldo-disponivel.component';
import { LoginComponent } from './login/login.component';
import { authGuard } from './services/auth.guard';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: '', pathMatch: 'full', redirectTo: 'itens' },
  { path: 'itens', component: ItensListaComponent, canActivate: [authGuard] },
  { path: 'itens/novo', component: ItemFormComponent, canActivate: [authGuard] },
  // Edição: declarada antes de `itens/:id`.
  { path: 'itens/:id/editar', component: ItemFormComponent, canActivate: [authGuard] },
  { path: 'itens/:id', component: ItemDetalheComponent, canActivate: [authGuard] },
  { path: 'comprados', component: ItensCompradosComponent, canActivate: [authGuard] },
  { path: 'saldo-disponivel', component: SaldoDisponivelComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: 'itens' },
];
