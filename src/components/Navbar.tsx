import { Link } from 'react-router-dom';
import type { PerfilUsuario } from '../models/Usuario';
import Button from './Button';
import { menus } from './menus';

interface NavbarProps {
  nome: string;
  perfil: PerfilUsuario;
  onSair: () => void;
}

export default function Navbar({ nome, perfil, onSair }: NavbarProps) {
  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-dark mb-4">
      <div className="container-fluid">
        <span className="navbar-brand">BancaTCC</span>
        <ul className="navbar-nav me-auto d-md-none">
          {menus[perfil].map((item) => (
            <li className="nav-item" key={item.to}>
              <Link className="nav-link" to={item.to}>{item.label}</Link>
            </li>
          ))}
        </ul>
        <span className="navbar-text text-white ms-auto me-3">{nome}</span>
        <Button variant="outline-secondary" size="sm" onClick={onSair}>Sair</Button>
      </div>
    </nav>
  );
}
