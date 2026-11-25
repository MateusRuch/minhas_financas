import { erroValidacao, ErroValidacao, Item, Movimentacao } from './tipos';

/** Dados necessários para gerar uma Movimentacao sem efeitos colaterais no domínio. */
export interface ContextoMovimentacao {
  /** Id a ser usado na Movimentacao gerada. */
  id: number;
  /** Data e hora do registro em ISO 8601. */
  data: string;
}

export interface ResultadoAlteracao {
  item: Item;
  /** Excedente a somar ao Saldo_Disponivel (0 quando não há). */
  excedente: number;
  /** Presente somente quando há excedente. */
  movimentacaoExcedente?: Movimentacao;
}

export function calcularMeta(valor: number): number {
  return 2 * valor;
}

export function isLiberado(item: Item): boolean {
  return !item.comprado && item.valorInvestido >= calcularMeta(item.valor);
}

function valorValido(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isFinite(valor) && valor > 0;
}

function nomeValido(nome: unknown): nome is string {
  return typeof nome === 'string' && nome.trim().length > 0;
}

export function criarItem(id: number, nome: string, valor: number): Item | ErroValidacao {
  if (!nomeValido(nome)) {
    return erroValidacao('nome é obrigatório');
  }
  if (!valorValido(valor)) {
    return erroValidacao('valor deve ser maior que zero');
  }
  return { id, nome: nome.trim(), valor, valorInvestido: 0, comprado: false };
}

export function alterarItem(
  item: Item,
  novoNome: string,
  novoValor: number,
  contexto: ContextoMovimentacao,
): ResultadoAlteracao | ErroValidacao {
  if (item.comprado) {
    return erroValidacao('item comprado está bloqueado para edição');
  }
  if (!nomeValido(novoNome)) {
    return erroValidacao('nome é obrigatório');
  }
  if (!valorValido(novoValor)) {
    return erroValidacao('valor deve ser maior que zero');
  }

  const novaMeta = calcularMeta(novoValor);
  const excedente = Math.max(0, item.valorInvestido - novaMeta);
  const atualizado: Item = {
    ...item,
    nome: novoNome.trim(),
    valor: novoValor,
    valorInvestido: excedente > 0 ? novaMeta : item.valorInvestido,
  };

  if (excedente === 0) {
    return { item: atualizado, excedente: 0 };
  }

  return {
    item: atualizado,
    excedente,
    movimentacaoExcedente: {
      id: contexto.id,
      tipo: 'EXCEDENTE',
      data: contexto.data,
      valor: excedente,
      itemOrigemId: item.id,
      itemDestinoId: null,
    },
  };
}
