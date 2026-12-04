export interface Avaliacao {
  id: number;
  membroBancaId: number;
  nota: number;
  parecer: string;
  exigeCorrecoes: boolean;
  registradaEm: string;
}

export type NovaAvaliacao = Omit<Avaliacao, 'id'>;
