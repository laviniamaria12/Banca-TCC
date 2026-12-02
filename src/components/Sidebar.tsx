import { NavLink } from 'react-router-dom';
import type { PerfilUsuario } from '../models/Usuario';
import { menus } from './menus';

interface SidebarProps {
  perfil: PerfilUsuario;
}

export default function Sidebar({ perfil }: SidebarProps) {
  return (
    <nav className="nav nav-pills flex-column bg-light rounded p-2">
      {menus[perfil].map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end
          className={({ isActive }) => `nav-link ${isActive ? 'active' : 'text-dark'}`}
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
