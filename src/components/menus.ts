import type { PerfilUsuario } from '../models/Usuario';

export interface ItemMenu {
  label: string;
  to: string;
}

export const menus: Record<PerfilUsuario, ItemMenu[]> = {
  ALUNO: [
    { label: 'Painel', to: '/aluno' },
    { label: 'Meu TCC', to: '/aluno/tcc' },
    { label: 'Enviar PDF', to: '/aluno/envio-pdf' },
    { label: 'Solicitar banca', to: '/aluno/solicitar-banca' },
  ],
  PROFESSOR: [
    { label: 'Painel', to: '/professor' },
    { label: 'Orientações', to: '/professor/orientacoes' },
    { label: 'Avaliar bancas', to: '/professor/avaliacoes' },
  ],
  COORDENADOR: [
    { label: 'Painel', to: '/coordenador' },
    { label: 'Agenda de bancas', to: '/coordenador/bancas' },
    { label: 'Salas', to: '/coordenador/salas' },
    { label: 'Períodos', to: '/coordenador/periodos' },
    { label: 'Professores', to: '/coordenador/professores' },
  ],
};
