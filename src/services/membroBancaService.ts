import { request } from './api';
import type { MembroBanca, NovoMembroBanca } from '../models/MembroBanca';

export const membroBancaService = {
  listar: () => request<MembroBanca[]>('/membrosBanca'),
  buscarPorId: (id: number) => request<MembroBanca>(`/membrosBanca/${id}`),
  listarPorBanca: (bancaId: number) => request<MembroBanca[]>(`/membrosBanca?bancaId=${bancaId}`),
  listarPorProfessor: (professorId: number) => request<MembroBanca[]>(`/membrosBanca?professorId=${professorId}`),
  criar: (dados: NovoMembroBanca) =>
    request<MembroBanca>('/membrosBanca', { method: 'POST', body: JSON.stringify(dados) }),
  atualizar: (id: number, dados: Partial<MembroBanca>) =>
    request<MembroBanca>(`/membrosBanca/${id}`, { method: 'PATCH', body: JSON.stringify(dados) }),
  excluir: (id: number) => request<void>(`/membrosBanca/${id}`, { method: 'DELETE' }),
};
