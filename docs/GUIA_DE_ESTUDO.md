# Guia de estudo: como o Minhas Finanças funciona

Este guia explica o código do projeto para estudo. Ele segue o caminho de cada operação, da tela até o arquivo de dados e de volta. Os caminhos de arquivo são relativos à pasta `minhas_financas`.

## 1. Mapa rápido

| O que você precisa saber mostrar | Onde está | Seção |
|---|---|---|
| Angular 22, OptimusUI 2 e Tailwind 4 | `package.json`, `src/app/app.config.ts`, `src/styles.css` | [3](#3-tecnologias-e-estilos) |
| Os componentes da aplicação | `src/app/components/`, `src/app/login/`, `src/app/app.ts` | [4](#4-componentes) |
| Comunicação entre componentes com signals | `item-detalhe.component.html` com `aporte-dialog`, `transferencia-dialog` e `confirm-dialog` | [5](#5-signals-e-comunicação-entre-componentes) |
| Os services | `src/app/services/item.service.ts`, `auth.service.ts` | [6](#6-services) |
| Signal Forms no cadastro e na edição | `src/app/components/item-form/` | [7](#7-signal-forms) |
| As rotas | `src/app/app.routes.ts` | [8](#8-rotas) |
| Comunicação com a API via HttpClient | `app.config.ts`, `item.service.ts`, `auth.interceptor.ts` | [9](#9-httpclient-e-interceptor) |
| Login, proteção de rotas e da API | `login/`, `auth.guard.ts`, `api/src/auth/` | [10](#10-login-e-proteção) |
| Listar, detalhar, incluir, alterar e remover | componentes + `ItemService` + `api/src/rotas/itens.ts` | [11](#11-operações-do-modelo) |
| Regra de negócio | `api/src/domain/` | [12](#12-regra-de-negócio) |

## 2. Visão geral da arquitetura

O projeto tem duas partes que rodam separadas:

- **Frontend Angular** (`src/app`), em `http://localhost:4200`. Mostra as telas e guarda o estado em signals.
- **API Express** (`api/src`), em `http://localhost:3000`. Aplica as regras de negócio e grava os dados em `api/data/db.json`.

```mermaid
graph LR
  T[Template do componente] --> C[Componente]
  C --> S[ItemService / AuthService]
  S -->|HttpClient + authInterceptor| A[API Express]
  A --> M[Middleware JWT]
  M --> R[Rotas: itens.ts, saldos.ts]
  R --> D[Domínio: funções puras]
  R --> P[RepositorioJson]
  P --> F[(api/data/db.json)]
```

Cada camada da API tem um papel só:

- **Rotas** (`api/src/rotas`): recebem a requisição, leem o estado no repositório, chamam o domínio e gravam o resultado.
- **Domínio** (`api/src/domain`): calcula as regras. Não acessa HTTP nem arquivo.
- **Repositório** (`api/src/repositorio/repositorio-json.ts`): lê e grava o `db.json`.

**Ordem de leitura sugerida:**
1. `src/app/models/item.model.ts` e `movimentacao.model.ts`
2. `src/app/app.config.ts` e `src/app/app.routes.ts`
3. `src/app/services/auth.service.ts`, `auth.interceptor.ts`, `auth.guard.ts`
4. `src/app/services/item.service.ts`
5. `src/app/components/itens-lista/` e `item-form/`
6. `src/app/components/item-detalhe/`, depois `confirm-dialog/`, `aporte-dialog/` e `transferencia-dialog/`
7. `api/src/app.ts`, `api/src/auth/`, `api/src/rotas/itens.ts`
8. `api/src/domain/` (comece por `tipos.ts` e `item.ts`)

## 3. Tecnologias e estilos

- **Versões** (`package.json`): `@angular/core ^22.2.0`, `@openng/optimus-ui ^2.0.2`, `tailwindcss ^4.1.12`.
- **Tema do OptimusUI** (`src/app/app.config.ts`): `provideOptimus` com o preset `Aura`. O CSS do OptimusUI fica numa camada chamada `optimus`.
- **Tailwind** (`.postcssrc.json` e `src/styles.css`): o plugin `@tailwindcss/postcss` processa o CSS. O `styles.css` define a ordem das camadas:

```css
@layer theme, base, optimus, components, utilities;
@import 'tailwindcss';
```

Essa ordem faz o reset do Tailwind (`base`) ficar abaixo do OptimusUI e os utilitários (`utilities`) ficarem acima. Por isso uma classe Tailwind consegue ajustar um componente OptimusUI.

**Exemplos de uso do Tailwind:**
- Em componente OptimusUI: `<p-table [value]="itens()" class="min-w-[40rem]">` em `itens-lista.component.html`.
- No painel de um componente OptimusUI: `<p-dialog styleClass="w-[26rem] max-w-[95vw]">` em `aporte-dialog.component.html`, `transferencia-dialog.component.html` e `confirm-dialog.component.html`. A classe colocada em `class` vai para o elemento externo do componente. Para estilizar o painel do diálogo, o `p-dialog` recebe as classes pela propriedade `styleClass`.
- Em HTML comum: `<section class="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">` no mesmo arquivo.

## 4. Componentes

| Componente | Pasta | O que faz |
|---|---|---|
| `App` | `src/app/app.ts` | Barra de navegação, botão Sair e `<router-outlet>` |
| `LoginComponent` | `src/app/login/` | Tela de login |
| `ItensListaComponent` | `components/itens-lista/` | Lista dos itens não comprados, com meta e status |
| `ItemFormComponent` | `components/item-form/` | Cadastro e edição com Signal Forms |
| `ItemDetalheComponent` | `components/item-detalhe/` | Dados do item, histórico, aporte, transferência, compra e exclusão |
| `AporteDialogComponent` | `components/aporte-dialog/` | Diálogo de aporte: campos, validação e envio do pedido ao pai |
| `TransferenciaDialogComponent` | `components/transferencia-dialog/` | Diálogo de transferência: destino, valor, validação e envio do pedido ao pai |
| `ConfirmDialogComponent` | `components/confirm-dialog/` | Diálogo de confirmação reutilizável |
| `ItensCompradosComponent` | `components/itens-comprados/` | Itens comprados e saldo final |
| `SaldoDisponivelComponent` | `components/saldo-disponivel/` | Saldo disponível |

**Quem usa quem:**

```mermaid
graph TD
  App --> RO[router-outlet]
  RO --> LoginComponent
  RO --> ItensListaComponent
  RO --> ItemFormComponent
  RO --> ItemDetalheComponent
  RO --> ItensCompradosComponent
  RO --> SaldoDisponivelComponent
  ItemDetalheComponent -->|aporte| AD[AporteDialogComponent]
  ItemDetalheComponent -->|transferência| TD[TransferenciaDialogComponent]
  ItemDetalheComponent -->|compra| CD1[ConfirmDialogComponent]
  ItemDetalheComponent -->|exclusão| CD2[ConfirmDialogComponent]
```

O `App` só mostra a navegação. O router decide qual tela entra no `<router-outlet>` conforme a URL. O `ItemDetalheComponent` tem quatro diálogos filhos: aporte, transferência e duas confirmações (compra e exclusão).

## 5. Signals e comunicação entre componentes

**Conceitos usados no projeto:**
- `signal(valor)`: guarda um valor que pode mudar. Lê com `nome()` e muda com `nome.set(novo)`.
- `computed(() => ...)`: valor calculado a partir de outros signals. Atualiza sozinho.
- `input()`: valor que o pai passa para o filho.
- `output()`: evento que o filho emite para o pai.
- `model()`: valor de mão dupla. O pai e o filho leem e alteram o mesmo valor.

### O par `ItemDetalheComponent` (pai) e `ConfirmDialogComponent` (filho)

**Lado do filho** (`confirm-dialog.component.ts`):

```ts
readonly visivel = model(false);
readonly mensagem = input.required<string>();
readonly confirmado = output<void>();

protected confirmar(): void {
  this.visivel.set(false);
  this.confirmado.emit();
}
```

**Lado do pai** (`item-detalhe.component.html`):

```html
<app-confirm-dialog
  titulo="Confirmar compra"
  mensagem="Confirmar a compra deste item? Esta ação não pode ser desfeita."
  [(visivel)]="compraVisivel"
  (confirmado)="comprar()"
/>
```

**Passo a passo:**
1. O pai tem `compraVisivel = signal(false)`. O botão Comprar chama `abrirCompra()`, que faz `compraVisivel.set(true)`.
2. `[(visivel)]` liga o `signal` do pai ao `model()` do filho. O diálogo abre.
3. O texto chega ao filho por `input()`: `titulo`, `mensagem`, `rotuloConfirmar` e `severidade`.
4. Ao clicar em confirmar, o filho faz `visivel.set(false)`, o que também fecha o diálogo no pai, e emite `confirmado`.
5. `(confirmado)="comprar()"` faz o pai executar a compra.

O mesmo componente é usado de novo para a exclusão, com outro texto e `(confirmado)="excluir()"`.

### O par `ItemDetalheComponent` (pai) e `AporteDialogComponent` (filho)

Aqui o filho devolve dados ao pai, e não só um aviso de "confirmado".

**Lado do filho** (`aporte-dialog.component.ts`):

```ts
readonly visivel = model(false);
readonly saldoDisponivel = input.required<number>();
readonly processando = input(false);
readonly erro = input<string | null>(null);
readonly aportar = output<PedidoAporte>();

protected enviar(): void {
  if (this.invalido() || this.processando()) {
    return;
  }
  this.aportar.emit({ valor: lerValor(this.valor()), origem: this.origem() });
}
```

**Lado do pai** (`item-detalhe.component.html` e `.ts`):

```html
<app-aporte-dialog
  [(visivel)]="aporteVisivel"
  [saldoDisponivel]="saldoDisponivel()"
  [processando]="processando()"
  [erro]="erroOperacao()"
  (aportar)="aportar($event)"
/>
```

```ts
protected async aportar(pedido: PedidoAporte): Promise<void> {
  await this.executar(this.aporteVisivel, async () => {
    await firstValueFrom(this.itemService.aportar(this.itemId!, pedido.valor, pedido.origem));
    await this.recarregar();
  });
}
```

**Passo a passo:**
1. O botão Aportar do pai faz `aporteVisivel.set(true)`. Pelo `[(visivel)]`, o diálogo filho abre.
2. Ao abrir, um `effect` no filho limpa os campos `valor` e `origem`, que são signals internos do filho.
3. O pai manda para o filho, por `input()`, o saldo disponível (mostrado na opção "Saldo disponível"), se há uma operação em andamento e a mensagem de erro da API.
4. O `computed` `invalido` do filho aplica as regras: valor maior que zero e, com origem saldo disponível, até o valor do saldo. Enquanto for inválido, o botão Aportar fica desabilitado.
5. No envio, o filho converte o texto em número (aceitando vírgula) e emite `aportar` com `{ valor, origem }`.
6. `(aportar)="aportar($event)"` faz o pai receber o pedido e chamar o `ItemService`. Só o pai fala com a API.
7. Se der certo, `executar()` fecha o diálogo com `aporteVisivel.set(false)`. Se der erro, grava `erroOperacao`, e o filho mostra a mensagem pelo `input` `erro`.

A divisão de papéis é esta: o filho cuida do formulário e da validação, e o pai cuida da API, do recarregamento e dos erros.

### O par `ItemDetalheComponent` (pai) e `TransferenciaDialogComponent` (filho)

Segue o mesmo padrão do aporte (`transferencia-dialog.component.ts`):

```ts
readonly visivel = model(false);
readonly destinos = input.required<Item[]>();
readonly valorMaximo = input.required<number>();
readonly transferir = output<PedidoTransferencia>();
```

```html
<app-transferencia-dialog
  [(visivel)]="transferenciaVisivel"
  [destinos]="destinos()"
  [valorMaximo]="item()?.valorInvestido ?? 0"
  [processando]="processando()"
  [erro]="erroOperacao()"
  (transferir)="transferir($event)"
/>
```

- O pai calcula `destinos` com um `computed` (os outros itens não comprados) e passa por `input()`.
- `valorMaximo` é o `valorInvestido` do item de origem. O filho mostra "Máximo: R$ ..." e bloqueia valores maiores.
- O filho emite `{ destinoId, valor }`, e o pai chama `itemService.transferir(...)`.

### Signals compartilhados pelo service

As telas de lista leem o estado direto do `ItemService`, sem passar dados entre si:

```ts
// itens-lista.component.ts
protected readonly itens = this.itemService.itens;
```

Quando qualquer tela altera um item, o service recarrega os signals. Todas as telas que leem `itens()` atualizam sozinhas.

### `computed` no detalhe

```ts
// item-detalhe.component.ts
protected readonly liberado = computed(() => {
  const item = this.item();
  return item !== null && !item.comprado && item.valorInvestido >= 2 * item.valor;
});
```

`liberado()` é recalculado sempre que `item` muda. O template usa esse valor para habilitar o botão Comprar.

## 6. Services

### `ItemService` (`src/app/services/item.service.ts`)

Guarda o estado dos itens e conversa com a API.

```ts
private readonly _itens = signal<Item[]>([]);
readonly itens = this._itens.asReadonly();
```

- **Estado privado, leitura pública:** os signals com `_` só podem ser alterados dentro do service. Os componentes recebem a versão `asReadonly()`.
- **Métodos de leitura:** `listar`, `listarComprados`, `carregarSaldoDisponivel`, `obter` e `listarMovimentacoes`. Eles chamam a API e gravam a resposta nos signals com `tap`.
- **Métodos de alteração:** `criar`, `atualizar`, `excluir`, `aportar`, `transferir` e `comprar`. Depois da resposta da API, chamam `atualizarEstado()`:

```ts
private atualizarEstado(): Observable<void> {
  return forkJoin([
    this.listar(),
    this.listarComprados(),
    this.carregarSaldoDisponivel(),
  ]).pipe(map(() => undefined));
}
```

Isso recarrega itens, comprados e saldo ao mesmo tempo. É assim que uma compra faz o item sumir da lista e aparecer em comprados.

- **Erros:** `tratarErro()` grava a mensagem da API no signal `erro`. A função `mensagemDeErro` lê o campo `mensagem` da resposta, ou usa um texto padrão (por exemplo, status 0 vira "não foi possível conectar à API").

### `AuthService` (`src/app/services/auth.service.ts`)

- Guarda o token num signal e calcula `autenticado = computed(() => token !== null)`.
- `login()` chama `POST /auth/login` e salva o token no `sessionStorage`.
- `logout()` apaga o token. `sair()` apaga o token e navega para `/login`.
- O token fica no `sessionStorage`, então some ao fechar a aba.

## 7. Signal Forms

O `ItemFormComponent` (`src/app/components/item-form/`) usa Signal Forms nas telas de cadastro e edição.

**O modelo do formulário é um signal:**

```ts
readonly modelo = signal<ItemFormModel>({ nome: '', valor: 0 });

readonly formulario = form(this.modelo, (caminho) => {
  required(caminho.nome, { message: 'Informe o nome do item.' });
  min(caminho.valor, 0.01, { message: 'O valor deve ser maior que zero.' });
  disabled(caminho, () => this.bloqueado());
});
```

- `form()` cria o formulário a partir do signal `modelo`.
- `required`, `min` e `validate` definem as regras de cada campo.
- `disabled` desliga o formulário inteiro quando o item já foi comprado.

**No template**, cada campo é ligado com `[formField]`:

```html
<input pInputText type="text" [formField]="formulario.nome" />
```

As mensagens aparecem quando `formulario.nome().touched()` e `formulario.nome().invalid()` são verdadeiros. O texto vem de `formulario.nome().errors()[0]?.message`.

**Criar ou editar:** o mesmo componente atende as duas rotas.
1. Ele lê o `id` da URL com `route.snapshot.paramMap.get('id')`.
2. Em `/itens/novo` não há `id`, então `itemId` é `null` e `editando` é `false`.
3. Em `/itens/:id/editar` há `id`. O construtor busca o item com `itemService.obter(id)` e preenche o formulário com `modelo.set(...)`.
4. No envio, `submit(this.formulario, ...)` só roda se o formulário for válido. Ele chama `criar` ou `atualizar` conforme `itemId`:

```ts
this.itemId === null
  ? this.itemService.criar(entrada)
  : this.itemService.atualizar(this.itemId, entrada)
```

5. Em caso de sucesso, navega para `/itens`. Em caso de erro, mostra a mensagem da API em `erroApi`.

## 8. Rotas

`src/app/app.routes.ts`:

```ts
{ path: 'login', component: LoginComponent },
{ path: '', pathMatch: 'full', redirectTo: 'itens' },
{ path: 'itens', component: ItensListaComponent, canActivate: [authGuard] },
{ path: 'itens/novo', component: ItemFormComponent, canActivate: [authGuard] },
{ path: 'itens/:id/editar', component: ItemFormComponent, canActivate: [authGuard] },
{ path: 'itens/:id', component: ItemDetalheComponent, canActivate: [authGuard] },
{ path: 'comprados', component: ItensCompradosComponent, canActivate: [authGuard] },
{ path: 'saldo-disponivel', component: SaldoDisponivelComponent, canActivate: [authGuard] },
{ path: '**', redirectTo: 'itens' },
```

- `/login` é a única rota pública. As outras têm `canActivate: [authGuard]`.
- A rota vazia e qualquer endereço desconhecido (`**`) vão para `/itens`. Sem login, o guard manda para `/login`.
- `itens/novo` e `itens/:id/editar` usam o mesmo `ItemFormComponent`.
- `itens/:id/editar` vem antes de `itens/:id` por organização: cada rota tem um caminho diferente, e a ordem deixa claro que a edição é um caso mais específico.

**O guard** (`src/app/services/auth.guard.ts`):

```ts
return auth.autenticado() ? true : router.createUrlTree(['/login']);
```

Se houver token, a tela abre. Se não houver, o Angular redireciona para `/login`.

## 9. HttpClient e interceptor

**Registro** (`src/app/app.config.ts`):

```ts
provideRouter(routes),
provideHttpClient(withInterceptors([authInterceptor])),
```

Isso deixa o `HttpClient` disponível para os services e faz toda requisição passar pelo `authInterceptor`.

**O interceptor** (`src/app/services/auth.interceptor.ts`):

```ts
const token = auth.token();
const requisicao = token
  ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
  : req;
```

1. Antes de cada requisição, ele lê o token do `AuthService`.
2. Se houver token, copia a requisição e acrescenta o cabeçalho `Authorization: Bearer <token>`.
3. Se a API responder 401 numa requisição que levou token, ele chama `auth.sair()`. O usuário volta para `/login`.

Os services não precisam lembrar de mandar o token. O interceptor faz isso em um lugar só.

## 10. Login e proteção

### No frontend

1. O `LoginComponent` guarda usuário e senha em signals e chama `auth.login(...)`.
2. Se der certo, navega para `/itens`.
3. Se der erro, mostra a mensagem: 401 vira "Usuário ou senha inválidos." e status 0 vira "Não foi possível conectar à API.".
4. O token fica no `sessionStorage`. O guard protege as telas e o interceptor anexa o token nas chamadas.

### Na API

**Configuração** (`api/src/auth/config.ts`): lê do `.env` as variáveis `AUTH_USUARIO`, `AUTH_SENHA_HASH` e `JWT_SECRET`. Sem elas, a API não inicia e mostra quais faltam. `JWT_EXPIRACAO` é opcional e vale `8h` por padrão.

**Login** (`api/src/auth/login.ts`), rota `POST /auth/login`:
1. Compara a senha recebida com o hash do `.env` usando `bcrypt.compare`. A senha nunca fica gravada em texto puro.
2. Se usuário ou senha estiverem errados, responde 401.
3. Se estiverem certos, gera um token com `jwt.sign({ sub: usuario }, JWT_SECRET, { expiresIn })` e devolve `{ token }`.

**Middleware** (`api/src/auth/middleware.ts`):

```ts
if (req.method === 'OPTIONS' || req.path === ROTA_LOGIN) {
  next();
  return;
}
const [esquema, token] = cabecalho?.split(' ') ?? [];
if (esquema !== 'Bearer' || !token) {
  res.status(401).json(negado);
  return;
}
jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
```

Toda requisição, menos o login e o preflight do CORS, precisa de um token válido. Token ausente, inválido ou vencido recebe 401.

**Ordem dos middlewares** (`api/src/app.ts`):

```ts
app.use(/* CORS */);
app.use(express.json());
app.use('/auth', criarRouterAuth(configAuth));
app.use(criarMiddlewareJwt(configAuth));
app.use(criarRouterItens(repositorio));
app.use(criarRouterSaldos(repositorio));
```

A ordem importa. O login vem antes do middleware JWT, então funciona sem token. As rotas de itens e saldos vêm depois, então só funcionam com token.

## 11. Operações do modelo

| Operação | Tela | Método do `ItemService` | Rota da API | Função de domínio |
|---|---|---|---|---|
| Listar | `ItensListaComponent` | `listar()` | `GET /itens` | `particionarItens` (`saldos.ts`) |
| Detalhar | `ItemDetalheComponent` | `obter(id)` | `GET /itens/:id` | só busca no estado |
| Incluir | `ItemFormComponent` | `criar(entrada)` | `POST /itens` | `criarItem` (`item.ts`) |
| Alterar | `ItemFormComponent` | `atualizar(id, entrada)` | `PUT /itens/:id` | `alterarItem` (`item.ts`) |
| Remover | `ItemDetalheComponent` | `excluir(id)` | `DELETE /itens/:id` | `excluir` (`compra-exclusao.ts`) |
| Aporte | `ItemDetalheComponent` | `aportar(id, valor, origem)` | `POST /itens/:id/aportes` | `aportar` (`aporte.ts`) |
| Transferência | `ItemDetalheComponent` | `transferir(origem, destino, valor)` | `POST /transferencias` | `transferir` (`transferencia.ts`) |
| Compra | `ItemDetalheComponent` | `comprar(id)` | `POST /itens/:id/compra` | `comprar` (`compra-exclusao.ts`) |
| Comprados | `ItensCompradosComponent` | `listarComprados()` | `GET /comprados` | `calcularSaldoFinal` (`saldos.ts`) |
| Saldo disponível | `SaldoDisponivelComponent` | `carregarSaldoDisponivel()` | `GET /saldo-disponivel` | — |
| Histórico | `ItemDetalheComponent` | `listarMovimentacoes(id)` | `GET /movimentacoes?itemId=` | `filtrarMovimentacoesPorItem` (`saldos.ts`) |

## 12. Regra de negócio

**Modelo `Item`** (`src/app/models/item.model.ts` e `api/src/domain/tipos.ts`):

```ts
export interface Item {
  id: number;
  nome: string;
  valor: number;
  valorInvestido: number;
  comprado: boolean;
}
```

**`Movimentacao`** registra o histórico: `id`, `tipo`, `data`, `valor`, `itemOrigemId` e `itemDestinoId`. Os tipos são `APORTE_EXTERNO`, `APORTE_SALDO`, `TRANSFERENCIA`, `COMPRA`, `EXCLUSAO` e `EXCEDENTE`.

**Regras principais** (`api/src/domain`):
- **Meta:** `2 × valor`. O item está liberado para compra quando `valorInvestido >= meta` e ainda não foi comprado (`item.ts`).
- **Aporte** (`aporte.ts`): soma o valor ao `valorInvestido`, sem passar da meta. O que sobra vira excedente e vai para o saldo disponível. Com origem `saldoDisponivel`, o valor sai do saldo, que não pode ficar negativo.
- **Alteração de valor** (`item.ts`): a meta é recalculada. Se o investido passar da nova meta, a sobra vai para o saldo disponível.
- **Transferência** (`transferencia.ts`): move valor entre dois itens não comprados, até o `valorInvestido` da origem. Se o destino passar da meta, a sobra volta para a origem. Não mexe no saldo disponível.
- **Compra** (`compra-exclusao.ts`): só para item liberado. Marca `comprado = true`, e o item vai para a lista de comprados. É irreversível.
- **Exclusão** (`compra-exclusao.ts`): só para item não comprado. O `valorInvestido` volta para o saldo disponível.
- **Saldo final** (`saldos.ts`): soma do `valor` dos itens comprados.

**Por que as funções de domínio são puras:** elas recebem dados e devolvem um resultado novo, sem alterar a entrada, sem acessar HTTP e sem gravar arquivo. Quando a regra é violada, devolvem um `ErroValidacao` em vez de lançar exceção:

```ts
// api/src/domain/aporte.ts
if (origem === 'saldoDisponivel' && valor > saldoDisponivelAtual) {
  return erroValidacao('saldo disponível insuficiente para o aporte');
}
```

A rota verifica o resultado com `isErroValidacao`. Se for erro, responde 400 com `{ mensagem }` e não grava nada. Se der certo, grava o novo estado no repositório. Isso facilita testar as regras sem subir servidor.

## 13. Fluxos completos

### Login

```mermaid
sequenceDiagram
  participant U as Usuário
  participant L as LoginComponent
  participant A as AuthService
  participant API as POST /auth/login
  U->>L: digita usuário e senha, clica Entrar
  L->>A: login({ usuario, senha })
  A->>API: HttpClient.post (sem token)
  API->>API: bcrypt.compare(senha, AUTH_SENHA_HASH)
  API-->>A: 200 { token } ou 401
  A->>A: grava token no signal e no sessionStorage
  A-->>L: sucesso
  L->>L: router.navigate(['/itens'])
```

### Abrir a lista de itens

```mermaid
sequenceDiagram
  participant R as Router
  participant G as authGuard
  participant C as ItensListaComponent
  participant S as ItemService
  participant I as authInterceptor
  participant API as GET /itens
  R->>G: navegar para /itens
  G-->>R: autenticado() = true
  R->>C: cria o componente
  C->>S: listar() no ngOnInit
  S->>I: HttpClient.get
  I->>API: acrescenta Authorization: Bearer
  API->>API: middleware JWT valida, rota lê db.json
  API-->>S: itens com comprado = false
  S->>S: _itens.set(itens)
  S-->>C: itens() muda, o template redesenha
```

### Criar ou editar um item

1. O usuário abre `/itens/novo` (ou clica em Editar no detalhe, que leva a `/itens/:id/editar`).
2. O `ItemFormComponent` monta o formulário com `form()`. Na edição, carrega o item com `obter(id)`.
3. Ao salvar, `submit()` confere as validações. Se algo estiver inválido, as mensagens aparecem e nada é enviado.
4. O componente chama `criar` (`POST /itens`) ou `atualizar` (`PUT /itens/:id`).
5. Na API, a rota chama `criarItem` ou `alterarItem`. Se o domínio devolver erro, a resposta é 400 e nada é gravado.
6. Se der certo, o repositório grava o `db.json` e a API devolve o item.
7. O `ItemService` recarrega os signals, e o componente navega para `/itens`.

### Fazer um aporte

```mermaid
sequenceDiagram
  participant AD as AporteDialogComponent
  participant D as ItemDetalheComponent
  participant S as ItemService
  participant API as POST /itens/:id/aportes
  participant Dom as aportar() em aporte.ts
  participant Rep as RepositorioJson
  AD->>AD: usuário preenche valor e origem, computed invalido libera o botão
  AD->>D: (aportar) emite { valor, origem }
  D->>S: aportar(id, valor, origem)
  S->>API: HttpClient.post { valor, origem }
  API->>Rep: ler() estado atual
  API->>Dom: aportar(item, valor, origem, saldoDisponivel)
  Dom-->>API: novo item, novo saldo, movimentações (ou ErroValidacao)
  API->>Rep: salvar(novo estado) em db.json
  API-->>S: 200
  S->>S: atualizarEstado() recarrega itens, comprados e saldo
  D->>D: recarrega item e histórico
  D->>AD: aporteVisivel.set(false) fecha o diálogo pelo [(visivel)]
```

Se o aporte passar da meta, o domínio gera duas movimentações: o aporte (`APORTE_EXTERNO` ou `APORTE_SALDO`) e o `EXCEDENTE`, e soma a sobra ao saldo disponível.

### Transferência, compra e exclusão

- **Transferência:** o `TransferenciaDialogComponent` emite `(transferir)` com `{ destinoId, valor }`. O `ItemDetalheComponent` recebe o pedido e chama `ItemService.transferir()`, que faz `POST /transferencias`. O domínio `transferir()` move o valor e, se o destino passar da meta, devolve a sobra à origem.
- **Compra:** o botão Comprar só fica habilitado quando `liberado()` é verdadeiro. Ele abre o `ConfirmDialogComponent`. Ao confirmar, o filho emite `(confirmado)`, o pai chama `ItemService.comprar()` e `POST /itens/:id/compra`, e depois navega para `/comprados`.
- **Exclusão:** o mesmo caminho, com outro `ConfirmDialogComponent`. O pai chama `ItemService.excluir()` e `DELETE /itens/:id`. O `valorInvestido` volta ao saldo disponível e a tela vai para `/itens`.

### Token vencido ou inválido

```mermaid
sequenceDiagram
  participant S as ItemService
  participant I as authInterceptor
  participant API as API
  participant A as AuthService
  S->>I: qualquer requisição
  I->>API: Authorization: Bearer (token vencido)
  API-->>I: 401 { mensagem: 'não autenticado' }
  I->>A: sair()
  A->>A: apaga o token
  A->>A: router.navigate(['/login'])
```

## 14. Como executar e entrar na aplicação

No Windows, use `npm.cmd` no lugar de `npm` se o PowerShell bloquear o `npm.ps1`.

**Terminal 1, API:**

```powershell
cd C:\Users\mateus.silva\Desktop\ifrn\minhas_financas\api
npm.cmd install
Copy-Item .env.example .env
node -e "console.log(require('bcrypt').hashSync('sua-senha', 10))"
```

1. Troque `sua-senha` pela senha que você quer usar.
2. Abra o `.env` (`notepad .env`) e cole o hash impresso, que começa com `$2b$`, em `AUTH_SENHA_HASH=`, sem espaço e sem aspas.
3. Troque `JWT_SECRET` por um texto qualquer.
4. Rode `npm.cmd start` e deixe o terminal aberto. A API fica em `http://localhost:3000`.

Sempre inicie a API de dentro de `minhas_financas\api`. O caminho `data/db.json` é relativo a essa pasta.

**Terminal 2, frontend:**

```powershell
cd C:\Users\mateus.silva\Desktop\ifrn\minhas_financas
npm.cmd install
npm.cmd start
```

Abra `http://localhost:4200` e entre com o usuário `admin` e a senha que você usou no lugar de `sua-senha`.

**Problemas comuns:**
- **"Não foi possível conectar à API"**: a API não está rodando, ou parou com erro. Veja o terminal da API.
- **"Usuário ou senha inválidos."**: a senha não corresponde ao hash do `.env`. Gere um hash novo e reinicie a API, porque ela só lê o `.env` ao iniciar.
- **Os dados ficam em** `api/data/db.json`. Esse arquivo não vai para o git. Copie-o se quiser guardar uma cópia.

## 15. Como rodar os testes

**API** (`minhas_financas/api`):

```powershell
npm.cmd test
```

São 80 testes em 22 arquivos:
- `tests/properties/`: 19 arquivos de testes de propriedade com fast-check. Cada um gera de 100 a 200 casos aleatórios para uma regra (criação, liberação, aporte, transferência, compra, exclusão, saldos).
- `tests/unit/auth.test.ts`: testes de login e do middleware JWT.
- `tests/unit/repositorio-json.test.ts`: testes de leitura e gravação do `db.json`.
- `tests/integration/contrato-http.test.ts`: testes que chamam a API por HTTP, incluindo os erros 400, 401 e 404.

**Frontend** (`minhas_financas`):

```powershell
npm.cmd test
```

São 42 testes em 9 arquivos `*.spec.ts`: `AuthService`, `authInterceptor`, `authGuard`, `ItensListaComponent`, `ItemFormComponent`, `ItemDetalheComponent`, `ConfirmDialogComponent`, `AporteDialogComponent` e `TransferenciaDialogComponent`.

Os specs dos diálogos mostram bem a comunicação por signals: eles definem os `input()` com `fixture.componentRef.setInput(...)`, mudam o `model()` `visivel` e conferem o que o `output()` emitiu.

Uma boa forma de estudar é ler um teste junto com o código que ele testa. Por exemplo, `tests/properties/aporte-limite-meta.test.ts` ao lado de `api/src/domain/aporte.ts`.
