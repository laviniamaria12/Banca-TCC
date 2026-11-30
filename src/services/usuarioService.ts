import { request } from './api';
import type { Usuario, UsuarioLogado } from '../models/Usuario';

export const usuarioService = {
  listar: () => request<Usuario[]>('/usuarios'),
  buscarPorId: (id: number) => request<Usuario>(`/usuarios/${id}`),
  login: async (email: string, senha: string): Promise<UsuarioLogado | null> => {
    const params = new URLSearchParams({ email, senha });
    const usuarios = await request<Usuario[]>(`/usuarios?${params.toString()}`);
    const usuario = usuarios.find((u) => u.ativo);
    if (!usuario) return null;
    const { senha: _senha, ...logado } = usuario;
    return logado;
  },
};
