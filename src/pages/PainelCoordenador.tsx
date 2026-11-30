import Card from '../components/Card';
import type { UsuarioLogado } from '../models/Usuario';

interface PainelCoordenadorProps {
  usuario: UsuarioLogado;
}

export default function PainelCoordenador({ usuario }: PainelCoordenadorProps) {
  return (
    <div className="container">
      <h3 className="mb-4">Olá, {usuario.nome}</h3>
      <Card title="Painel">
        <p className="mb-0">Bem-vindo ao BancaTCC.</p>
      </Card>
    </div>
  );
}
