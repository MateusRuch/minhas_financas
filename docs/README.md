# Minhas finanças

Aplicação de controle financeiro pessoal organizada em torno de **Itens** que o usuário deseja comprar. O projeto tem duas partes:

- **Frontend**: Angular 22, OptimusUI 2, Tailwind CSS 4 e locale `pt-BR` (raiz de `minhas_financas`).
- **API**: Node.js, Express e TypeScript (CommonJS), em `minhas_financas/api`. Os dados são persistidos em um arquivo JSON.

A especificação funcional está em `docs/SPEC.md` e o histórico de revisões em `docs/CHANGELOG_SPEC.md`.

## Domínio de Itens

- **Item**: tem `nome`, `valor` (preço) e `valorInvestido` (começa em 0). Todo Item novo nasce não comprado.
- **Meta**: `2 × valor`. O `valorInvestido` nunca ultrapassa a Meta.
- **Status**: "em andamento" enquanto o Item não está liberado; "liberado" quando o `valorInvestido` atinge a Meta.
- **Excedente**: parte de um Aporte, de uma Transferência ou de uma redução de valor que passa da Meta. Volta para o Saldo disponível (nas Transferências, volta ao Item de origem).
- **Aporte**: soma dinheiro a um Item. A origem pode ser externa ou o Saldo disponível. Em um Item já liberado, o valor integral vira Excedente.
- **Transferência**: move `valorInvestido` de um Item para outro. O valor não pode passar do `valorInvestido` da origem e a Transferência não altera o Saldo disponível.
- **Compra**: só é possível em Item liberado. O Item passa a comprado e `valorInvestido` diminui do `valor` do Item. Um Item comprado não pode ser editado, receber Aporte, participar de Transferência nem ser excluído.
- **Exclusão**: o `valorInvestido` do Item volta ao Saldo disponível.
- **Saldo disponível**: dinheiro livre, nunca negativo.
- **Saldo final**: soma dos `valor` dos Itens comprados.
- **Movimentações**: toda operação gera um registro com tipo, data (ISO 8601 com hora), valor, origem e destino. Os tipos são `APORTE_EXTERNO`, `APORTE_SALDO`, `TRANSFERENCIA`, `EXCEDENTE`, `COMPRA` e `EXCLUSAO`.

## Pré-requisitos

- Node.js e npm.
- No Windows, a política de execução do PowerShell pode bloquear o `npm.ps1`. Nesse caso use `npm.cmd` no lugar de `npm` (por exemplo, `npm.cmd install`).

## Executar a API

```bash
cd minhas_financas/api
npm install
```

1. Copie `.env.example` para `.env` (no mesmo diretório `api`).
2. Preencha as variáveis:

| Variável | Descrição |
| --- | --- |
| `PORT` | Porta HTTP da API (padrão `3000`). |
| `AUTH_USUARIO` | Nome do usuário único (não há cadastro). |
| `AUTH_SENHA_HASH` | Hash bcrypt da senha. Obrigatório. |
| `JWT_SECRET` | Segredo para assinar o token JWT. Obrigatório. |
| `DB_PATH` | Caminho do arquivo de persistência (padrão `data/db.json`, criado automaticamente). |
| `JWT_EXPIRACAO` | Opcional. Validade do token (padrão `8h`). |

### Gerar o `AUTH_SENHA_HASH`

Com as dependências instaladas em `minhas_financas/api`, gere o hash com bcrypt:

```bash
node -e "console.log(require('bcrypt').hashSync('sua-senha', 10))"
```

O comando funciona também no PowerShell. Cole o hash impresso (começa com `$2b$`) em `AUTH_SENHA_HASH`.

### Iniciar

```bash
npm start      # executa src/index.ts
npm run dev    # idem, com recarga automática
```

A API fica em `http://localhost:3000` e aceita requisições de CORS vindas de `http://localhost:4200`.

### Endpoints

Todos exigem `Authorization: Bearer <token>`, exceto `POST /auth/login`.

| Método e rota | Função |
| --- | --- |
| `POST /auth/login` | Autentica e retorna o token JWT. |
| `GET /itens` | Lista Itens não comprados. |
| `POST /itens` | Cria um Item. |
| `GET /itens/:id` | Detalha um Item. |
| `PUT /itens/:id` | Altera um Item. |
| `DELETE /itens/:id` | Exclui um Item. |
| `POST /itens/:id/aportes` | Registra um Aporte. |
| `POST /itens/:id/compra` | Compra um Item liberado. |
| `POST /transferencias` | Transfere valor entre Itens. |
| `GET /comprados` | Lista Itens comprados e o Saldo final. |
| `GET /saldo-disponivel` | Retorna o Saldo disponível. |
| `GET /movimentacoes?itemId=` | Lista Movimentações, com filtro opcional por Item. |

Erros de regra de negócio retornam HTTP 400 com `{ "mensagem": "..." }`, `id` inexistente retorna 404 e falta de token válido retorna 401.

## Executar o Frontend

Em outro terminal, na raiz do projeto (`minhas_financas`):

```bash
npm install
npm start      # ng serve
```

Abra `http://localhost:4200/`. O Frontend consome a API em `http://localhost:3000` (constante `API_URL` em `src/app/services`). Inicie a API antes de entrar na aplicação.

### Rotas

| Rota | Tela |
| --- | --- |
| `/login` | Login (pública). |
| `/itens` | Lista de Itens não comprados. |
| `/itens/novo` | Criação de Item. |
| `/itens/:id/editar` | Edição de Item. |
| `/itens/:id` | Detalhe, histórico e operações do Item. |
| `/comprados` | Itens comprados e Saldo final. |
| `/saldo-disponivel` | Saldo disponível. |

As rotas, exceto `/login`, são protegidas por `authGuard`. O token fica em `sessionStorage` e uma resposta 401 encerra a sessão e leva ao login.

## Testes

Frontend (na raiz `minhas_financas`):

```bash
npm test
```

API (em `minhas_financas/api`):

```bash
npm test       # vitest --run
```
