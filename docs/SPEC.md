# Especificação do Projeto

## Instruções

- Evolua o projeto no repositório Github das tarefas anteriores, incluindo os recursos Signals, Comunicação entre Componentes, Services, Formulário com Signal, Rotas, Comunicação com Backend, HttpClient, Autenticação JWT. Sugiro utilizar os guias de instalação dos sites próprias tecnologias, notadamente o site de documentação do Angular.
- Se quiser utilizar outro framework diferente do Angular, escolha bibliotecas para substituir Signals, Services, Formulários com Signals, Rotas, HttpClient e Autenticação JWT em seu projeto.
- Decomponha o componente principal de sua aplicação em componentes menores. Utilize signals para realizar a comunicação entre os componentes.
- Utilize services para armazenar estado do frontend.
- Nas telas de formulário de cadastro e edição de seu modelo, utilize Signal Forms do Angular.
- Crie rotas para definir e acessar telas distintas em sua app.
- Use HttpClient e/ou httpResource para acessar a API. Utilize seu framework ou biblioteca de preferência para montar a API.
- **Atividade Bônus:** crie uma tela de login, proteja as rotas de sua aplicação, proteja o acesso à sua API.
- Envie o link para o repositório para avaliação.

## O que será avaliado?

A aplicação deve atender as seguintes especificações:

- A aplicação utiliza Angular 22, OptimusUI 2 e Tailwind 4.
- A aplicação tem um layout bonito.
- Utilizou o Tailwind em ajustes específicos de componentes OptimusUI e em elementos HTML tradicionais.
- A aplicação deve executar e conseguir realizar as operações de listar, detalhar, incluir, alterar e remover o modelo.
- Definiu o model com os 4 atributos indicados.
- A aplicação deve ter mais de um componente para exercitar a comunicação entre eles.
- A aplicação deve utilizar signal para realizar a comunicação entre os componentes.
- A aplicação deve utilizar service para armazenar estado, assim como realizar comunicação com a API.
- A aplicação deve utilizar Signal Forms nas telas de cadastro e edição.
- A aplicação deve criar rotas para telas distintas.
- A aplicação deve utilizar HttpClient e/ou httpResource para acessar a API.
- A aplicação deve ter uma tela de login, proteger rotas do frontend e proteger o acesso da API.

## O aluno deve entender e ser capaz de mostrar em sua aplicação Angular

- Os componentes da aplicação.
- A comunicação entre os componentes da aplicação utilizando signals.
- Os services da aplicação.
- O uso de Signal Forms na tela de cadastro.
- As rotas criadas.
- A comunicação com a API realizada com HttpClient e/ou httpResource.
- A tela de login, a proteção das rotas do frontend e a proteção do acesso à API.

## Regra de negócio: investimento para compra

A aplicação ajuda a investir para comprar itens desejados. Um item só pode ser comprado depois de ter investido o valor exigido pela regra.

### Item

Entidade com 4 atributos:

| Atributo        | Tipo    | Descrição                                   |
|-----------------|---------|---------------------------------------------|
| id              | number  | Identificador                               |
| nome            | string  | Nome do item desejado                       |
| valor           | number  | Preço do item, informado na criação         |
| valorInvestido  | number  | Montante já investido no item (inicia em 0) |

- O `valor` deve ser maior que zero.
- A meta de investimento de um item é `2 × valor`.
- Ao criar um item, o app mostra a meta e inicia `valorInvestido = 0`.
- Um item é liberado para compra quando `valorInvestido >= 2 × valor`. Como aportes acima da meta vão para o saldo disponível, o item fica liberado exatamente em `2 × valor`.
- Se o item deixar de atingir a meta, ele deixa de estar liberado.

### Alteração de valor

- Ao alterar o `valor` de um item não comprado, a meta é recalculada como `2 × novo valor`.
- A liberação é reavaliada com a nova meta.
- Se o `valorInvestido` ficar acima da nova meta, o excedente vai para o saldo disponível.
- Itens comprados não podem ter o `valor` alterado.

### Aporte

- Adiciona um valor a um item não comprado.
- O valor do aporte deve ser maior que zero.
- Cada aporte é registrado no histórico com data.
- O que exceder a meta (`valorInvestido` acima de `2 × valor`) vai para o **saldo disponível**.
- Pode ser feito com valor vindo do saldo disponível. Nesse caso, o aporte não pode exceder o saldo disponível.

### Transferência

- Move qualquer valor (maior que zero) de um item não comprado para outro item não comprado.
- Origem e destino não podem ser o mesmo item.
- Cada transferência é registrada no histórico com data.
- Se o destino ultrapassar `2 × valor`, o excedente volta para a origem.

### Compra

- Exige que o item esteja liberado e que o usuário confirme a operação.
- O item sai da lista principal e vai para a lista de **itens comprados**.
- A compra consome `valor` do `valorInvestido`. O restante (`valor`) vai para o **saldo final**.
- **A compra é irreversível.** Um item comprado não pode voltar para a lista principal nem ser desfeito.

### Exclusão

- Qualquer item pode ser excluído, inclusive um item liberado e não comprado.
- O `valorInvestido` do item excluído vai para o **saldo disponível**.

### Saldos

- **Saldo final (itens comprados):** soma dos valores restantes das compras. Equivale à soma dos `valor` dos itens comprados. Não pode ser resgatado nem usado em outros itens. Exibido na tela de itens comprados, sem somar `valor` com `valorInvestido`.
- **Saldo disponível (sem objeto):** recebe o investimento dos itens excluídos e os excedentes de aportes e alterações de valor. Pode ser usado como aporte em itens não comprados ou transferido para eles. Não tem limite e pode acumular indefinidamente.

### Histórico (Movimentacao)

Entidade separada do `Item`, para manter o model com 4 atributos.

| Atributo        | Tipo    | Descrição                                                              |
|-----------------|---------|------------------------------------------------------------------------|
| id              | number  | Identificador                                                          |
| tipo            | string  | `APORTE`, `TRANSFERENCIA`, `COMPRA` ou `EXCLUSAO`                      |
| data            | date    | Data e hora do registro                                                |
| valor           | number  | Valor movimentado                                                      |
| itemOrigemId    | number  | Item de origem (nulo quando não aplicável, ex.: aporte vindo do saldo disponível) |
| itemDestinoId   | number  | Item de destino (nulo quando não aplicável, ex.: compra ou exclusão)   |

### Telas

- **Lista principal:** itens não comprados, com `valorInvestido`, meta e status (em andamento ou liberado).
- **Detalhe do item:** dados do item, histórico de movimentações e ações de aporte, transferência, compra e exclusão.
- **Itens comprados:** lista dos itens comprados e o total do saldo final.
- **Saldo disponível:** valor acumulado sem objeto selecionado.

## Rotas do Angular

| Rota                | Tela                                         |
|---------------------|----------------------------------------------|
| `/login`            | Login (atividade bônus, protege as demais)   |
| `/itens`            | Lista principal de itens não comprados       |
| `/itens/novo`       | Cadastro de item (Signal Forms)              |
| `/itens/:id`        | Detalhe e edição de item (Signal Forms)      |
| `/comprados`        | Itens comprados e saldo final                |
| `/saldo-disponivel` | Saldo disponível                             |

## API

Contrato da API REST consumida pelo frontend via HttpClient e/ou httpResource. Todas as rotas, exceto `/auth/login`, exigem autenticação JWT. O cálculo das regras (meta, liberação, excedentes e saldos) fica no backend.

| Método   | Endpoint                       | Descrição                                                         |
|----------|--------------------------------|-------------------------------------------------------------------|
| POST     | `/auth/login`                  | Autentica o usuário e retorna o token JWT                         |
| GET      | `/itens`                       | Lista os itens não comprados                                      |
| GET      | `/itens/:id`                   | Detalha um item                                                   |
| POST     | `/itens`                       | Cria um item (`nome`, `valor`)                                    |
| PUT      | `/itens/:id`                   | Altera um item não comprado (`nome`, `valor`)                     |
| DELETE   | `/itens/:id`                   | Exclui um item; o `valorInvestido` vai para o saldo disponível    |
| POST     | `/itens/:id/aportes`           | Registra aporte (`valor`, `origem`: `externa` ou `saldoDisponivel`) |
| POST     | `/transferencias`              | Transfere valor entre itens (`itemOrigemId`, `itemDestinoId`, `valor`) |
| POST     | `/itens/:id/compra`            | Confirma a compra de um item liberado (irreversível)              |
| GET      | `/comprados`                   | Lista os itens comprados e o saldo final                          |
| GET      | `/saldo-disponivel`            | Retorna o saldo disponível                                        |
| GET      | `/movimentacoes`               | Lista o histórico de movimentações (filtros opcionais por item)   |
