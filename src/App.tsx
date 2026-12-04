import { useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import PainelAluno from './pages/PainelAluno';
import PainelProfessor from './pages/PainelProfessor';
import PainelCoordenador from './pages/PainelCoordenador';
import AgendaBancas from './pages/AgendaBancas';
import AvaliacaoBanca from './pages/AvaliacaoBanca';
import EnvioPdf from './pages/EnvioPdf';
import MeuTcc from './pages/MeuTcc';
import Orientacoes from './pages/Orientacoes';
import Periodos from './pages/Periodos';
import Professores from './pages/Professores';
import Salas from './pages/Salas';
import SolicitarBanca from './pages/SolicitarBanca';
import { authService, rotaInicial } from './services/authService';
import type { PerfilUsuario, UsuarioLogado } from './models/Usuario';

function App() {
  const navigate = useNavigate();
  const [usuario, setUsuario] = useState<UsuarioLogado | null>(authService.obter());

  function sair() {
    authService.sair();
    setUsuario(null);
    navigate('/login');
  }

  function protegida(perfil: PerfilUsuario, pagina: ReactNode) {
    if (!usuario) return <Navigate to="/login" replace />;
    if (usuario.perfil !== perfil) return <Navigate to={rotaInicial(usuario.perfil)} replace />;
    return pagina;
  }

  const rotas = (
    <Routes>
      <Route path="/login" element={<Login onLogin={setUsuario} />} />
      <Route path="/aluno" element={protegida('ALUNO', usuario && <PainelAluno usuario={usuario} />)} />
      <Route path="/aluno/tcc" element={protegida('ALUNO', usuario && <MeuTcc usuario={usuario} />)} />
      <Route path="/aluno/envio-pdf" element={protegida('ALUNO', usuario && <EnvioPdf usuario={usuario} />)} />
      <Route path="/aluno/solicitar-banca" element={protegida('ALUNO', usuario && <SolicitarBanca usuario={usuario} />)} />
      <Route path="/professor" element={protegida('PROFESSOR', usuario && <PainelProfessor usuario={usuario} />)} />
      <Route path="/professor/orientacoes" element={protegida('PROFESSOR', usuario && <Orientacoes usuario={usuario} />)} />
      <Route path="/professor/avaliacoes" element={protegida('PROFESSOR', usuario && <AvaliacaoBanca usuario={usuario} />)} />
      <Route path="/coordenador" element={protegida('COORDENADOR', usuario && <PainelCoordenador usuario={usuario} />)} />
      <Route path="/coordenador/bancas" element={protegida('COORDENADOR', <AgendaBancas />)} />
      <Route path="/coordenador/salas" element={protegida('COORDENADOR', <Salas />)} />
      <Route path="/coordenador/periodos" element={protegida('COORDENADOR', <Periodos />)} />
      <Route path="/coordenador/professores" element={protegida('COORDENADOR', <Professores />)} />
      <Route path="*" element={<Navigate to={usuario ? rotaInicial(usuario.perfil) : '/login'} replace />} />
    </Routes>
  );

  if (!usuario) return rotas;

  return (
    <>
      <Navbar nome={usuario.nome} perfil={usuario.perfil} onSair={sair} />
      <div className="container-fluid">
        <div className="row">
          <aside className="col-md-3 col-lg-2 d-none d-md-block mb-4">
            <Sidebar perfil={usuario.perfil} />
          </aside>
          <main className="col-12 col-md-9 col-lg-10">{rotas}</main>
        </div>
      </div>
    </>
  );
}

export default App
