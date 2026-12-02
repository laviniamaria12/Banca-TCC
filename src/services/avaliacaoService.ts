import { request } from './api';
import type { Avaliacao, NovaAvaliacao } from '../models/Avaliacao';

export const avaliacaoService = {
  listar: () => request<Avaliacao[]>('/avaliacoes'),
  buscarPorId: (id: number) => request<Avaliacao>(`/avaliacoes/${id}`),
  listarPorMembros: (membroIds: number[]) => {
    if (membroIds.length === 0) return Promise.resolve<Avaliacao[]>([]);
    const filtro = membroIds.map((id) => `membroBancaId=${id}`).join('&');
    return request<Avaliacao[]>(`/avaliacoes?${filtro}`);
  },
  criar: (dados: NovaAvaliacao) =>
    request<Avaliacao>('/avaliacoes', { method: 'POST', body: JSON.stringify(dados) }),
  atualizar: (id: number, dados: Partial<Avaliacao>) =>
    request<Avaliacao>(`/avaliacoes/${id}`, { method: 'PATCH', body: JSON.stringify(dados) }),
  excluir: (id: number) => request<void>(`/avaliacoes/${id}`, { method: 'DELETE' }),
};
