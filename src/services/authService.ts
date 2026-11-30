import type { PerfilUsuario, UsuarioLogado } from '../models/Usuario';

const CHAVE = 'bancatcc:usuario';

export const authService = {
  salvar: (usuario: UsuarioLogado) => localStorage.setItem(CHAVE, JSON.stringify(usuario)),
  obter: (): UsuarioLogado | null => {
    const dados = localStorage.getItem(CHAVE);
    return dados ? (JSON.parse(dados) as UsuarioLogado) : null;
  },
  sair: () => localStorage.removeItem(CHAVE),
};

export function rotaInicial(perfil: PerfilUsuario): string {
  if (perfil === 'ALUNO') return '/aluno';
  if (perfil === 'PROFESSOR') return '/professor';
  return '/coordenador';
}
