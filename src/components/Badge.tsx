import type { ReactNode } from 'react';

export type BadgeVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'dark';

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
}

const coresStatus: Record<string, BadgeVariant> = {
  PENDENTE: 'warning',
  SOLICITADA: 'warning',
  EM_ANDAMENTO: 'info',
  APTO_BANCA: 'primary',
  AGENDADO: 'primary',
  CONFIRMADA: 'primary',
  REAGENDADA: 'info',
  APROVADO_ORIENTADOR: 'success',
  APROVADO: 'success',
  ACEITO: 'success',
  REALIZADA: 'success',
  CONCLUIDO: 'success',
  PUBLICADO: 'success',
  APROVADO_COM_RESSALVAS: 'warning',
  REJEITADO: 'danger',
  REPROVADO: 'danger',
  RECUSADO: 'danger',
  CANCELADA: 'secondary',
};

export function corDoStatus(status: string): BadgeVariant {
  return coresStatus[status] ?? 'secondary';
}

export default function Badge({ children, variant = 'secondary' }: BadgeProps) {
  return <span className={`badge text-bg-${variant}`}>{children}</span>;
}
