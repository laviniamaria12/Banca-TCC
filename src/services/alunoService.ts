import { request } from './api';
import type { Aluno } from '../models/Aluno';

export const alunoService = {
  listar: () => request<Aluno[]>('/alunos'),
  buscarPorId: (id: number) => request<Aluno>(`/alunos/${id}`),
  buscarPorUsuario: async (usuarioId: number): Promise<Aluno | null> => {
    const lista = await request<Aluno[]>(`/alunos?usuarioId=${usuarioId}`);
    return lista[0] ?? null;
  },
};
