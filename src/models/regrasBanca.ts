import type { Avaliacao } from './Avaliacao';
import type { MembroBanca } from './MembroBanca';
import type { Banca, ResultadoBanca } from './Banca';

export const NOTA_MINIMA_APROVACAO = 6;

export function calcularNotaFinal(avaliacoes: Avaliacao[], membros: MembroBanca[]): number {
  const idsTitulares = membros.filter((m) => m.papel !== 'SUPLENTE').map((m) => m.id);
  const notas = avaliacoes
    .filter((a) => idsTitulares.includes(a.membroBancaId))
    .map((a) => a.nota);

  if (notas.length === 0) return 0;

  const media = notas.reduce((soma, nota) => soma + nota, 0) / notas.length;
  return Math.round(media * 100) / 100;
}

export function calcularResultado(notaFinal: number, exigeCorrecoes: boolean): ResultadoBanca {
  if (notaFinal < NOTA_MINIMA_APROVACAO) return 'REPROVADO';
  if (exigeCorrecoes) return 'APROVADO_COM_RESSALVAS';
  return 'APROVADO';
}

function intervalo(dataHoraInicio: string, duracaoMinutos: number): [number, number] {
  const inicio = new Date(dataHoraInicio).getTime();
  return [inicio, inicio + duracaoMinutos * 60000];
}

export function haConflitoDeSala(
  salaId: number,
  dataHoraInicio: string,
  duracaoMinutos: number,
  bancas: Banca[],
  ignorarBancaId?: number
): boolean {
  const [inicio, fim] = intervalo(dataHoraInicio, duracaoMinutos);
  return bancas.some((banca) => {
    if (banca.id === ignorarBancaId || banca.salaId !== salaId || banca.status === 'CANCELADA') return false;
    const [outroInicio, outroFim] = intervalo(banca.dataHoraInicio, banca.duracaoMinutos);
    return inicio < outroFim && outroInicio < fim;
  });
}
