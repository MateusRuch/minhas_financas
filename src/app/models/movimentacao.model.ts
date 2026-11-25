export type TipoMovimentacao =
  | 'APORTE_EXTERNO'
  | 'APORTE_SALDO'
  | 'TRANSFERENCIA'
  | 'COMPRA'
  | 'EXCLUSAO'
  | 'EXCEDENTE';

export type OrigemAporte = 'externa' | 'saldoDisponivel';

export interface Movimentacao {
  id: number;
  tipo: TipoMovimentacao;
  /** Data e hora em ISO 8601 (ex.: 2026-11-25T14:32:10.000Z). */
  data: string;
  valor: number;
  itemOrigemId: number | null;
  itemDestinoId: number | null;
}
