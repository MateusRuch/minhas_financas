export type TipoTransacao = 'receita' | 'despesa';

export interface Transacao {
  id: number;
  descricao: string;
  categoria: string;
  data: Date;
  valor: number;
  tipo: TipoTransacao;
  efetivada: boolean;
}
