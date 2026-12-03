import { request } from './api';
import type { Banca, NovaBanca } from '../models/Banca';

export const bancaService = {
  listar: () => request<Banca[]>('/bancas'),
  buscarPorId: (id: number) => request<Banca>(`/bancas/${id}`),
  listarPorTcc: (tccId: number) => request<Banca[]>(`/bancas?tccId=${tccId}`),
  criar: (dados: NovaBanca) =>
    request<Banca>('/bancas', { method: 'POST', body: JSON.stringify(dados) }),
  atualizar: (id: number, dados: Partial<Banca>) =>
    request<Banca>(`/bancas/${id}`, { method: 'PATCH', body: JSON.stringify(dados) }),
  excluir: (id: number) => request<void>(`/bancas/${id}`, { method: 'DELETE' }),
};
