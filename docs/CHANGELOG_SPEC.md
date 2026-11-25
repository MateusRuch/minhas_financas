# Changelog do SPEC

Registro das mudanças em `minhas_financas/docs/SPEC.md`. Nenhum código de `minhas_financas/src` é alterado.
Texto do professor (seções "Instruções", "O que será avaliado?" e "O aluno deve entender e ser capaz de mostrar em sua aplicação Angular") permanece idêntico ao original.

## Modelo de seção de Rodada

As seções de Rodada entram em ordem crescente (1 a 5), sem repetir números, antes da seção "Pendências". Cada seção segue este modelo:

````markdown
## Rodada N

- **Data:** AAAA-MM-DD
- **Objetivo:** 1 a 3 frases.
- **Status:** Em andamento | Concluída | Não concluída

### Alterações

#### Alteração N.1: <nome exato da seção do SPEC>

**Antes:**

```markdown
<texto integral antes>
```

**Depois:**

```markdown
<texto integral depois>
```

### Motivo

Decisão(ões) X: <resumo>.

### Verificação

| Tentativa | Item verificado | Ocorrências / alterações encontradas | Resultado |
|-----------|-----------------|--------------------------------------|-----------|
| 1 | <termo ou item verificado> | <contagem> | aprovada ou falhou |
````

## Rodada 1

- **Data:** 2026-11-25
- **Objetivo:** Introduzir o atributo booleano `comprado` na entidade Item, passando de 4 para 5 atributos. Ajustar as telas "Lista principal" e "Itens comprados" para filtrarem por `comprado`.
- **Status:** Concluída

### Alterações

#### Alteração 1.1: ### Item

**Antes:**

```markdown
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
```

**Depois:**

```markdown
### Item

Entidade com 5 atributos:

| Atributo        | Tipo    | Descrição                                            |
|-----------------|---------|------------------------------------------------------|
| id              | number  | Identificador                                        |
| nome            | string  | Nome do item desejado                                |
| valor           | number  | Preço do item, informado na criação                  |
| valorInvestido  | number  | Montante já investido no item (inicia em 0)          |
| comprado        | boolean | Indica se o item foi comprado (inicia em `false`)    |

- O `valor` deve ser maior que zero.
- A meta de investimento de um item é `2 × valor`.
- Ao criar um item, o app mostra a meta e inicia `valorInvestido = 0` e `comprado = false`.
- Um item é liberado para compra quando `valorInvestido >= 2 × valor`. Como aportes acima da meta vão para o saldo disponível, o item fica liberado exatamente em `2 × valor`.
- Se o item deixar de atingir a meta, ele deixa de estar liberado.
```

#### Alteração 1.2: ### Telas

**Antes:**

```markdown
### Telas

- **Lista principal:** itens não comprados, com `valorInvestido`, meta e status (em andamento ou liberado).
- **Detalhe do item:** dados do item, histórico de movimentações e ações de aporte, transferência, compra e exclusão.
- **Itens comprados:** lista dos itens comprados e o total do saldo final.
- **Saldo disponível:** valor acumulado sem objeto selecionado.
```

**Depois:**

```markdown
### Telas

- **Lista principal:** somente os itens com `comprado = false`, com `valorInvestido`, meta e status (em andamento ou liberado).
- **Detalhe do item:** dados do item, histórico de movimentações e ações de aporte, transferência, compra e exclusão.
- **Itens comprados:** somente os itens com `comprado = true` e o total do saldo final.
- **Saldo disponível:** valor acumulado sem objeto selecionado.
```

#### Linha do professor mantida

A linha "Definiu o model com os 4 atributos indicados" (seção "O que será avaliado?", texto do professor) permanece inalterada, apesar de o Item passar a ter 5 atributos. A divergência é conhecida e não é resolvida nesta feature.

### Motivo

Decisão 1: o Item ganha o atributo booleano `comprado` (5 atributos). As telas passam a filtrar por esse atributo.

### Verificação

| Tentativa | Item verificado | Ocorrências / alterações encontradas | Resultado |
|-----------|-----------------|--------------------------------------|-----------|
| 1 | V1: termo obsoleto "Entidade com 4 atributos" | 0 | aprovada |
| 1 | V1: termo obsoleto "lista dos itens comprados e o total" | 0 | aprovada |
| 1 | V1: termo novo "Entidade com 5 atributos:" | 1 | aprovada |
| 1 | V1: termo novo "comprado = false" | 2 | aprovada |
| 1 | V1: termo novo "comprado = true" | 1 | aprovada |
| 1 | V2: arquivos alterados em `minhas_financas/src` (`git status --porcelain -- src` e `git diff --stat -- src`, iguais ao estado inicial vazio) | 0 | aprovada |
| 1 | V3: texto do professor (início até `## Regra de negócio: investimento para compra`), hash SHA-256 comparado com `baseline/SPEC.original.md` | idêntico | aprovada |
| 1 | V3: frase "Definiu o model com os 4 atributos indicados" | 1 | aprovada |
| 1 | V3/V4: seção `## Rotas do Angular` comparada com o baseline | idêntica | aprovada |
| 1 | V4: linhas alteradas fora das seções editáveis (comparação com `baseline/SPEC.rodada-1-inicio.md`; diferenças só em `### Item` e `### Telas`) | 0 | aprovada |

## Rodada 2

- **Data:** 2026-11-25
- **Objetivo:** Fazer a compra, a alteração de valor e a exclusão usarem o atributo `comprado` criado na Rodada 1. A compra passa a mudar `comprado` para `true`, itens comprados ficam bloqueados para edição e só itens não comprados podem ser excluídos.
- **Status:** Concluída

### Alterações

#### Alteração 2.1: ### Compra

**Antes:**

```markdown
### Compra

- Exige que o item esteja liberado e que o usuário confirme a operação.
- O item sai da lista principal e vai para a lista de **itens comprados**.
- A compra consome `valor` do `valorInvestido`. O restante (`valor`) vai para o **saldo final**.
- **A compra é irreversível.** Um item comprado não pode voltar para a lista principal nem ser desfeito.
```

**Depois:**

```markdown
### Compra

- Exige que o item esteja liberado e que o usuário confirme a operação.
- Ao confirmar a compra, `comprado` passa de `false` para `true`. O item passa a aparecer em **itens comprados**.
- A compra consome `valor` do `valorInvestido`. O restante (`valor`) vai para o **saldo final**.
- **A compra é irreversível.** `comprado` nunca volta a `false` e não existe operação de desfazer compra.
```

#### Alteração 2.2: ### Alteração de valor

**Antes:**

```markdown
### Alteração de valor

- Ao alterar o `valor` de um item não comprado, a meta é recalculada como `2 × novo valor`.
- A liberação é reavaliada com a nova meta.
- Se o `valorInvestido` ficar acima da nova meta, o excedente vai para o saldo disponível.
- Itens comprados não podem ter o `valor` alterado.
```

**Depois:**

```markdown
### Alteração de valor

- Ao alterar o `valor` de um item não comprado, a meta é recalculada como `2 × novo valor`.
- A liberação é reavaliada com a nova meta.
- Se o `valorInvestido` ficar acima da nova meta, o excedente vai para o saldo disponível.
- Itens com `comprado = true` ficam bloqueados para edição. Qualquer alteração (`nome` ou `valor`) é rejeitada com a indicação de que itens comprados estão bloqueados para edição, e os atributos do item permanecem inalterados.
```

#### Alteração 2.3: ### Exclusão

**Antes:**

```markdown
### Exclusão

- Qualquer item pode ser excluído, inclusive um item liberado e não comprado.
- O `valorInvestido` do item excluído vai para o **saldo disponível**.
```

**Depois:**

```markdown
### Exclusão

- Somente itens com `comprado = false` podem ser excluídos, inclusive um item liberado.
- Se o item tem `comprado = true`, a exclusão é rejeitada com a indicação de que itens comprados não podem ser excluídos. O item e o **saldo disponível** permanecem inalterados.
- Ao excluir um item com `comprado = false`, o `valorInvestido` dele é somado ao **saldo disponível** e o item deixa de existir na lista.
```

### Motivo

Decisão 1: a compra passa a ser representada pelo atributo `comprado` (de `false` para `true`), sem mover o item entre listas.
Decisão 3: somente itens com `comprado = false` podem ser excluídos; itens comprados são rejeitados.
Decisão 6: itens com `comprado = true` ficam bloqueados para edição (`nome` e `valor`).

### Verificação

| Tentativa | Item verificado | Ocorrências / alterações encontradas | Resultado |
|-----------|-----------------|--------------------------------------|-----------|
| 1 | V1: termo obsoleto "sai da lista principal" | 0 | aprovada |
| 1 | V1: termo obsoleto "Qualquer item pode ser excluído" | 0 | aprovada |
| 1 | V1: termo obsoleto "Itens comprados não podem ter o" | 0 | aprovada |
| 1 | V1: termo obsoleto "nem ser desfeito" | 0 | aprovada |
| 1 | V1: termo novo "bloqueados para edição" | 1 | aprovada |
| 1 | V1: termo novo "não podem ser excluídos" | 1 | aprovada |
| 1 | V2: arquivos alterados em `minhas_financas/src` (`git status --porcelain -- src` e `git diff --stat -- src`, iguais ao estado inicial vazio) | 0 | aprovada |
| 1 | V3: texto do professor (início até `## Regra de negócio: investimento para compra`) comparado com `baseline/SPEC.original.md` | idêntico | aprovada |
| 1 | V3: frase "Definiu o model com os 4 atributos indicados" | 1 | aprovada |
| 1 | V4: linhas alteradas fora de Compra, Alteração de valor e Exclusão (comparação com `baseline/SPEC.rodada-2-inicio.md`) | 0 | aprovada |
| 1 | V4: seção `## Rotas do Angular` comparada com o baseline | idêntica | aprovada |
| 1 | V4: trechos de pendências intactos ("Move qualquer valor (maior que zero)", "A compra consome", "Adiciona um valor a um item não comprado." e linha `data`/`date`) | 1 / 1 / 1 / inalterada | aprovada |

## Rodada 3

- **Data:** 2026-11-25
- **Objetivo:** Fazer o saldo disponível ser usado somente por aporte com `origem` `saldoDisponivel`, removendo "ou transferido para eles" da seção Saldos. A transferência passa a ser restrita a itens não comprados (`comprado = false`), e o aporte com `origem` `saldoDisponivel` passa a ter limite pelo saldo disponível.
- **Status:** Concluída

### Alterações

#### Alteração 3.1: ### Saldos

**Antes:**

```markdown
### Saldos

- **Saldo final (itens comprados):** soma dos valores restantes das compras. Equivale à soma dos `valor` dos itens comprados. Não pode ser resgatado nem usado em outros itens. Exibido na tela de itens comprados, sem somar `valor` com `valorInvestido`.
- **Saldo disponível (sem objeto):** recebe o investimento dos itens excluídos e os excedentes de aportes e alterações de valor. Pode ser usado como aporte em itens não comprados ou transferido para eles. Não tem limite e pode acumular indefinidamente.
```

**Depois:**

```markdown
### Saldos

- **Saldo final (itens comprados):** soma dos valores restantes das compras. Equivale à soma dos `valor` dos itens comprados. Não pode ser resgatado nem usado em outros itens. Exibido na tela de itens comprados, sem somar `valor` com `valorInvestido`.
- **Saldo disponível (sem objeto):** recebe o investimento dos itens excluídos e os excedentes de aportes e alterações de valor. Pode ser usado como aporte em itens não comprados, exclusivamente por aporte com `origem` `saldoDisponivel`. Nenhuma outra operação, incluindo a transferência, o utiliza. Não tem limite e pode acumular indefinidamente.
```

#### Alteração 3.2: ### Transferência

**Antes:**

```markdown
### Transferência

- Move qualquer valor (maior que zero) de um item não comprado para outro item não comprado.
- Origem e destino não podem ser o mesmo item.
- Cada transferência é registrada no histórico com data.
- Se o destino ultrapassar `2 × valor`, o excedente volta para a origem.
```

**Depois:**

```markdown
### Transferência

- Move qualquer valor (maior que zero) de um item com `comprado = false` para outro item com `comprado = false`.
- Origem e destino não podem ser o mesmo item.
- Se a origem ou o destino for um item com `comprado = true`, a transferência é rejeitada com erro de validação e o `valorInvestido` de ambos os itens permanece inalterado.
- Cada transferência é registrada no histórico com data.
- Se o destino ultrapassar `2 × valor`, o excedente volta para a origem.
```

#### Alteração 3.3: ### Aporte

**Antes:**

```markdown
### Aporte

- Adiciona um valor a um item não comprado.
- O valor do aporte deve ser maior que zero.
- Cada aporte é registrado no histórico com data.
- O que exceder a meta (`valorInvestido` acima de `2 × valor`) vai para o **saldo disponível**.
- Pode ser feito com valor vindo do saldo disponível. Nesse caso, o aporte não pode exceder o saldo disponível.
```

**Depois:**

```markdown
### Aporte

- Adiciona um valor a um item não comprado.
- O valor do aporte deve ser maior que zero.
- Cada aporte é registrado no histórico com data.
- O que exceder a meta (`valorInvestido` acima de `2 × valor`) vai para o **saldo disponível**.
- Pode ser feito com valor vindo do saldo disponível (`origem` = `saldoDisponivel`). Nesse caso, o `valor` deve ser maior que zero e menor ou igual ao saldo disponível no momento do aporte. Se for maior, o aporte é rejeitado com erro de validação, sem alterar o saldo disponível nem o item de destino.
```

#### Alteração 3.4: ## API

**Antes:**

```markdown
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
```

**Depois:**

```markdown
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
| POST     | `/transferencias`              | Transfere valor entre itens não comprados (`itemOrigemId`, `itemDestinoId`, `valor`) |
| POST     | `/itens/:id/compra`            | Confirma a compra de um item liberado (irreversível)              |
| GET      | `/comprados`                   | Lista os itens comprados e o saldo final                          |
| GET      | `/saldo-disponivel`            | Retorna o saldo disponível                                        |
| GET      | `/movimentacoes`               | Lista o histórico de movimentações (filtros opcionais por item)   |
```

### Motivo

Decisão 4: o saldo disponível é usado somente por aporte. Por isso "ou transferido para eles" é removido da seção Saldos, a transferência fica restrita a itens não comprados (`comprado = false`) e o aporte com `origem` `saldoDisponivel` é limitado ao saldo disponível. A linha de `POST /transferencias` na API acompanha essa restrição.

### Verificação

| Tentativa | Item verificado | Ocorrências / alterações encontradas | Resultado |
|-----------|-----------------|--------------------------------------|-----------|
| 1 | V1: termo obsoleto "ou transferido para eles" | 0 | aprovada |
| 1 | V1: termo obsoleto "o aporte não pode exceder o saldo disponível" | 0 | aprovada |
| 1 | V1: termo obsoleto "Transfere valor entre itens (" | 0 | aprovada |
| 1 | V1: termo novo "exclusivamente por aporte" | 1 | aprovada |
| 1 | V1: termo novo "menor ou igual ao saldo disponível" | 1 | aprovada |
| 1 | V1: termo novo "Transfere valor entre itens não comprados" | 1 | aprovada |
| 1 | V2: arquivos alterados em `minhas_financas/src` (`git status --porcelain -- src` e `git diff --stat -- src`, iguais ao estado inicial vazio) | 0 | aprovada |
| 1 | V3: texto do professor (início até `## Regra de negócio: investimento para compra`), hash SHA-256 comparado com `baseline/SPEC.original.md` e `baseline/SPEC.rodada-3-inicio.md` | idêntico | aprovada |
| 1 | V3: frase "Definiu o model com os 4 atributos indicados" | 1 | aprovada |
| 1 | V3/V4: seção `## Rotas do Angular` comparada com `SPEC.original.md` e `SPEC.rodada-3-inicio.md` | idêntica | aprovada |
| 1 | V4: linhas alteradas fora das seções editáveis (comparação com `baseline/SPEC.rodada-3-inicio.md`; diferenças só em `### Saldos`, `### Transferência`, `### Aporte` e `## API`) | 0 | aprovada |

## Rodada 4

- **Data:** 2026-11-25
- **Objetivo:** Definir os seis tipos de Movimentacao (`APORTE_EXTERNO`, `APORTE_SALDO`, `TRANSFERENCIA`, `COMPRA`, `EXCLUSAO` e `EXCEDENTE`) mantendo os 6 atributos da entidade, com tabela de origem e destino por tipo. Os excedentes de aporte, alteração de valor e transferência passam a ser registrados como Movimentacao `EXCEDENTE`.
- **Status:** Concluída

### Alterações

#### Alteração 4.1: ### Histórico (Movimentacao)

**Antes:**

```markdown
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
```

**Depois:**

```markdown
### Histórico (Movimentacao)

Entidade separada do `Item`, para manter o Item com 5 atributos.

| Atributo        | Tipo    | Descrição                                                              |
|-----------------|---------|------------------------------------------------------------------------|
| id              | number  | Identificador                                                          |
| tipo            | string  | `APORTE_EXTERNO`, `APORTE_SALDO`, `TRANSFERENCIA`, `COMPRA`, `EXCLUSAO` ou `EXCEDENTE` |
| data            | date    | Data e hora do registro                                                |
| valor           | number  | Valor movimentado                                                      |
| itemOrigemId    | number  | Item de origem (nulo quando não aplicável, ex.: aportes; ver tabela por tipo) |
| itemDestinoId   | number  | Item de destino (nulo quando não aplicável, ex.: compra ou exclusão)   |

Origem e destino por tipo:

| tipo             | itemOrigemId                              | itemDestinoId                                  |
|------------------|-------------------------------------------|------------------------------------------------|
| `APORTE_EXTERNO` | nulo                                      | item que recebeu o aporte                      |
| `APORTE_SALDO`   | nulo                                      | item que recebeu o aporte                      |
| `TRANSFERENCIA`  | item de origem                            | item de destino                                |
| `COMPRA`         | item comprado                             | nulo                                           |
| `EXCLUSAO`       | item excluído                             | nulo                                           |
| `EXCEDENTE`      | item que excedeu a meta (ver abaixo)      | nulo, ou o item de origem da transferência     |

Regras do tipo `EXCEDENTE`:

- Excedente de aporte ou de alteração de valor que vai para o saldo disponível: `itemOrigemId` é o item que excedeu a meta e `itemDestinoId` é nulo.
- Excedente de transferência que ultrapassa a meta do destino e volta para a origem: `itemOrigemId` é o item de destino que excedeu a meta e `itemDestinoId` é o item de origem da transferência.
```

#### Alteração 4.2: ### Aporte

**Antes:**

```markdown
### Aporte

- Adiciona um valor a um item não comprado.
- O valor do aporte deve ser maior que zero.
- Cada aporte é registrado no histórico com data.
- O que exceder a meta (`valorInvestido` acima de `2 × valor`) vai para o **saldo disponível**.
- Pode ser feito com valor vindo do saldo disponível (`origem` = `saldoDisponivel`). Nesse caso, o `valor` deve ser maior que zero e menor ou igual ao saldo disponível no momento do aporte. Se for maior, o aporte é rejeitado com erro de validação, sem alterar o saldo disponível nem o item de destino.
```

**Depois:**

```markdown
### Aporte

- Adiciona um valor a um item não comprado.
- O valor do aporte deve ser maior que zero.
- Cada aporte é registrado no histórico com data, com o tipo `APORTE_EXTERNO` (`origem` `externa`) ou `APORTE_SALDO` (`origem` `saldoDisponivel`).
- O que exceder a meta (`valorInvestido` acima de `2 × valor`) vai para o **saldo disponível** e é registrado como Movimentacao `EXCEDENTE` (origem: o item que excedeu a meta; destino: nulo).
- Pode ser feito com valor vindo do saldo disponível (`origem` = `saldoDisponivel`). Nesse caso, o `valor` deve ser maior que zero e menor ou igual ao saldo disponível no momento do aporte. Se for maior, o aporte é rejeitado com erro de validação, sem alterar o saldo disponível nem o item de destino.
```

#### Alteração 4.3: ### Alteração de valor

**Antes:**

```markdown
### Alteração de valor

- Ao alterar o `valor` de um item não comprado, a meta é recalculada como `2 × novo valor`.
- A liberação é reavaliada com a nova meta.
- Se o `valorInvestido` ficar acima da nova meta, o excedente vai para o saldo disponível.
- Itens com `comprado = true` ficam bloqueados para edição. Qualquer alteração (`nome` ou `valor`) é rejeitada com a indicação de que itens comprados estão bloqueados para edição, e os atributos do item permanecem inalterados.
```

**Depois:**

```markdown
### Alteração de valor

- Ao alterar o `valor` de um item não comprado, a meta é recalculada como `2 × novo valor`.
- A liberação é reavaliada com a nova meta.
- Se o `valorInvestido` ficar acima da nova meta, o excedente vai para o saldo disponível e é registrado como Movimentacao `EXCEDENTE` (origem: o item alterado; destino: nulo).
- Itens com `comprado = true` ficam bloqueados para edição. Qualquer alteração (`nome` ou `valor`) é rejeitada com a indicação de que itens comprados estão bloqueados para edição, e os atributos do item permanecem inalterados.
```

#### Alteração 4.4: ### Transferência

**Antes:**

```markdown
### Transferência

- Move qualquer valor (maior que zero) de um item com `comprado = false` para outro item com `comprado = false`.
- Origem e destino não podem ser o mesmo item.
- Se a origem ou o destino for um item com `comprado = true`, a transferência é rejeitada com erro de validação e o `valorInvestido` de ambos os itens permanece inalterado.
- Cada transferência é registrada no histórico com data.
- Se o destino ultrapassar `2 × valor`, o excedente volta para a origem.
```

**Depois:**

```markdown
### Transferência

- Move qualquer valor (maior que zero) de um item com `comprado = false` para outro item com `comprado = false`.
- Origem e destino não podem ser o mesmo item.
- Se a origem ou o destino for um item com `comprado = true`, a transferência é rejeitada com erro de validação e o `valorInvestido` de ambos os itens permanece inalterado.
- Cada transferência é registrada no histórico com data.
- Se o destino ultrapassar `2 × valor`, o excedente volta para a origem e é registrado como Movimentacao `EXCEDENTE` (origem: o item de destino que excedeu a meta; destino: o item de origem da transferência).
```

### Motivo

Decisão 5: o histórico passa a ter seis tipos de Movimentacao, com o aporte dividido em `APORTE_EXTERNO` e `APORTE_SALDO` e o excedente registrado como `EXCEDENTE`, sem aumentar os 6 atributos. A frase de Histórico passa a dizer "para manter o Item com 5 atributos.", coerente com a Rodada 1.

### Verificação

| Tentativa | Item verificado | Ocorrências / alterações encontradas | Resultado |
|-----------|-----------------|--------------------------------------|-----------|
| 1 | V1: `Select-String -CaseSensitive -Pattern 'APORTE(?!_)'` em `SPEC.md` (tipo `APORTE` sem sufixo) | 0 | aprovada |
| 1 | V1: termo obsoleto "para manter o model com 4 atributos" em todo o SPEC | 0 | aprovada |
| 1 | V1: termo novo `APORTE_EXTERNO` | 3 | aprovada |
| 1 | V1: termo novo `APORTE_SALDO` | 3 | aprovada |
| 1 | V1: termo novo `EXCEDENTE` | 6 | aprovada |
| 1 | V1: termo novo "para manter o Item com 5 atributos." | 1 | aprovada |
| 1 | V1: tabela "Origem e destino por tipo" com uma linha por tipo (`APORTE_EXTERNO`, `APORTE_SALDO`, `TRANSFERENCIA`, `COMPRA`, `EXCLUSAO`, `EXCEDENTE`) | 6 linhas | aprovada |
| 1 | V2: arquivos alterados em `minhas_financas/src` (`git status --porcelain -- src` e `git diff --stat -- src`, iguais ao estado inicial vazio de `baseline/src-status-inicial.txt`) | 0 | aprovada |
| 1 | V3: texto do professor (início até `## Regra de negócio: investimento para compra`), hash SHA-256 comparado com `baseline/SPEC.rodada-4-inicio.md` e `baseline/SPEC.original.md` | idêntico | aprovada |
| 1 | V3: frase "Definiu o model com os 4 atributos indicados" | 1 | aprovada |
| 1 | V3/V4: seção `## Rotas do Angular` comparada com `SPEC.original.md` e `SPEC.rodada-4-inicio.md` (hash SHA-256) | idêntica | aprovada |
| 1 | V4: linhas alteradas fora das seções editáveis (comparação com `baseline/SPEC.rodada-4-inicio.md`; diferenças só em `### Alteração de valor`, `### Aporte`, `### Transferência` e `### Histórico (Movimentacao)`) | 0 | aprovada |
| 1 | V4: linha `\| data \| date \| Data e hora do registro \|` da Movimentacao (PEND-5) | inalterada | aprovada |

## Rodada 5

- **Data:** 2026-11-25
- **Objetivo:** Alinhar a seção "## API" ao atributo `comprado` e às regras de exclusão e edição de itens comprados. Adicionar a subseção "### Erros da API" com as recusas correspondentes e fazer a revisão final de consistência das seções editáveis.
- **Status:** Concluída

### Alterações

#### Alteração 5.1: ## API (linhas `POST /itens`, `DELETE /itens/:id`, `GET /itens`, `GET /comprados` e nova subseção `### Erros da API`)

**Antes:**

```markdown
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
| POST     | `/transferencias`              | Transfere valor entre itens não comprados (`itemOrigemId`, `itemDestinoId`, `valor`) |
| POST     | `/itens/:id/compra`            | Confirma a compra de um item liberado (irreversível)              |
| GET      | `/comprados`                   | Lista os itens comprados e o saldo final                          |
| GET      | `/saldo-disponivel`            | Retorna o saldo disponível                                        |
| GET      | `/movimentacoes`               | Lista o histórico de movimentações (filtros opcionais por item)   |
```

**Depois:**

```markdown
## API

Contrato da API REST consumida pelo frontend via HttpClient e/ou httpResource. Todas as rotas, exceto `/auth/login`, exigem autenticação JWT. O cálculo das regras (meta, liberação, excedentes e saldos) fica no backend.

| Método   | Endpoint                       | Descrição                                                         |
|----------|--------------------------------|-------------------------------------------------------------------|
| POST     | `/auth/login`                  | Autentica o usuário e retorna o token JWT                         |
| GET      | `/itens`                       | Lista os itens com `comprado` igual a false                       |
| GET      | `/itens/:id`                   | Detalha um item                                                   |
| POST     | `/itens`                       | Cria um item (`nome`, `valor`); inicia com `valorInvestido = 0` e `comprado = false` |
| PUT      | `/itens/:id`                   | Altera um item não comprado (`nome`, `valor`)                     |
| DELETE   | `/itens/:id`                   | Exclui um item não comprado; o `valorInvestido` vai para o saldo disponível |
| POST     | `/itens/:id/aportes`           | Registra aporte (`valor`, `origem`: `externa` ou `saldoDisponivel`) |
| POST     | `/transferencias`              | Transfere valor entre itens não comprados (`itemOrigemId`, `itemDestinoId`, `valor`) |
| POST     | `/itens/:id/compra`            | Confirma a compra de um item liberado (irreversível)              |
| GET      | `/comprados`                   | Lista os itens com `comprado` igual a true e o saldo final        |
| GET      | `/saldo-disponivel`            | Retorna o saldo disponível                                        |
| GET      | `/movimentacoes`               | Lista o histórico de movimentações (filtros opcionais por item)   |

### Erros da API

- `DELETE /itens/:id` com item `comprado` igual a true: recusado com indicação de erro "item comprado não pode ser excluído". O item e o saldo disponível permanecem inalterados.
- `PUT /itens/:id` com item `comprado` igual a true: recusado com indicação de erro "item comprado está bloqueado para edição". Os dados do item permanecem inalterados.
- `POST /transferencias` com `itemOrigemId` ou `itemDestinoId` referindo item `comprado` igual a true: recusado com indicação de erro. O `valorInvestido` de todos os itens permanece inalterado.
- `POST /itens/:id/aportes` com `origem` `saldoDisponivel` e `valor` maior que o saldo disponível: recusado com erro de validação, sem alterar o saldo disponível nem o item.
```

(Na seção "Antes", a subseção "### Erros da API" não existia.)

### Motivo

Decisão 1: a API passa a usar o atributo `comprado` para listar itens (`GET /itens`, `GET /comprados`) e para criar o item com `comprado = false` (`POST /itens`).
Decisão 3: `DELETE /itens/:id` exclui somente item não comprado; a recusa de item comprado é descrita em "Erros da API".
Decisão 6: `PUT /itens/:id` recusa item comprado por bloqueio de edição, descrito em "Erros da API".

### Revisão final

**Resultado da revisão final (tarefa 10.2): nenhuma contradição encontrada.**

Foi feita revisão par a par das seções Item, Alteração de valor, Aporte, Transferência, Compra, Exclusão, Saldos, Histórico, Telas, Rotas e API quanto ao campo `comprado` (decisão 1), à exclusão restrita a itens não comprados (decisão 3) e ao bloqueio de edição de itens comprados (decisão 6). O trecho de `/login` como bônus em "## Rotas do Angular" foi excluído da revisão (decisão 2 em espera).

Observação (não é contradição): o SPEC não detalha o comportamento de aporte e de compra em item já comprado, nem se a tela de detalhe esconde as ações para item comprado.

### Verificação

| Tentativa | Item verificado | Ocorrências / alterações encontradas | Resultado |
|-----------|-----------------|--------------------------------------|-----------|
| 1 | V1: "Lista os itens não comprados" em `SPEC.md` | 0 | aprovada |
| 1 | V1: "Lista os itens comprados e o saldo final" | 0 | aprovada |
| 1 | V1: "Exclui um item; o" | 0 | aprovada |
| 1 | V1: "Lista os itens com `comprado` igual a false" | 1 | aprovada |
| 1 | V1: "Lista os itens com `comprado` igual a true" | 1 | aprovada |
| 1 | V1: "Exclui um item não comprado" | 1 | aprovada |
| 1 | V1: "### Erros da API" | 1 | aprovada |
| 1 | V2: arquivos alterados em `minhas_financas/src` (`git status --porcelain -- src` e `git diff --stat -- src`, iguais ao estado inicial vazio de `baseline/src-status-inicial.txt`) | 0 | aprovada |
| 1 | V3: texto do professor (início até `## Regra de negócio: investimento para compra`), hash SHA-256 comparado com `baseline/SPEC.rodada-5-inicio.md` e `baseline/SPEC.original.md` | idêntico | aprovada |
| 1 | V3: frase "Definiu o model com os 4 atributos indicados" | 1 | aprovada |
| 1 | V3/V4: seção `## Rotas do Angular` comparada com `SPEC.original.md` e `SPEC.rodada-5-inicio.md` (hash SHA-256) | idêntica | aprovada |
| 1 | V4: linhas alteradas fora das seções editáveis (comparação com `baseline/SPEC.rodada-5-inicio.md`; diferenças só nas 4 linhas da tabela de `## API` e em `### Erros da API`) | 0 | aprovada |
| 1 | V4: trechos de pendências (PEND-1 a PEND-5) no SPEC e na seção Pendências do Changelog | intactos | aprovada |

## Pendências

| ID | Título | Descrição | Estado |
|----|--------|-----------|--------|
| PEND-1 | Limite da transferência pelo `valorInvestido` da origem | O SPEC diz que a transferência move "qualquer valor", mas não diz se o limite é o `valorInvestido` da origem. | Pendente |
| PEND-2 | Valor de `valorInvestido` após a compra | A compra consome `valor` do `valorInvestido`, mas o SPEC não define o `valorInvestido` final do item comprado. | Pendente |
| PEND-3 | Aporte em item já liberado | O SPEC não diz se um item liberado aceita novos aportes ou se tudo acima da meta vai direto ao saldo disponível. | Pendente |
| PEND-4 | Definição de usuário e login | Login obrigatório ou bônus, e como o usuário é definido. A decisão 2 está em espera e o texto de `/login` fica como está. | Em espera |
| PEND-5 | Tipo `date` versus data e hora na Movimentacao | O atributo `data` tem tipo `date`, mas a descrição fala em data e hora. | Pendente |
