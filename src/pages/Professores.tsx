import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import ConfirmarExclusao from '../components/ConfirmarExclusao';
import Input from '../components/Input';
import Modal from '../components/Modal';
import Select from '../components/Select';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import type { Coluna } from '../components/Table';
import { membroBancaService } from '../services/membroBancaService';
import { professorService } from '../services/professorService';
import { tccService } from '../services/tccService';
import { usuarioService } from '../services/usuarioService';
import type { NovoProfessor, Professor, Titulacao } from '../models/Professor';
import type { Usuario } from '../models/Usuario';

interface FormProfessor {
  nome: string;
  email: string;
  senha: string;
  siape: string;
  titulacao: Titulacao;
  areaAtuacao: string;
  externo: string;
  instituicaoOrigem: string;
}

type ErrosProfessor = Partial<Record<keyof FormProfessor, string>>;

const formVazio: FormProfessor = {
  nome: '',
  email: '',
  senha: '',
  siape: '',
  titulacao: 'MESTRE',
  areaAtuacao: '',
  externo: 'nao',
  instituicaoOrigem: '',
};

const titulacoes: Record<Titulacao, string> = {
  ESPECIALISTA: 'Especialista',
  MESTRE: 'Mestre',
  DOUTOR: 'Doutor',
};

const opcoesTitulacao = Object.entries(titulacoes).map(([value, label]) => ({ value, label }));

export default function Professores() {
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [carregando, setCarregando] = useState<boolean>(true);
  const [salvando, setSalvando] = useState<boolean>(false);
  const [sucesso, setSucesso] = useState<string>('');
  const [erro, setErro] = useState<string>('');
  const [erroForm, setErroForm] = useState<string>('');
  const [mostrarForm, setMostrarForm] = useState<boolean>(false);
  const [editando, setEditando] = useState<Professor | null>(null);
  const [excluindo, setExcluindo] = useState<Professor | null>(null);
  const [form, setForm] = useState<FormProfessor>(formVazio);
  const [erros, setErros] = useState<ErrosProfessor>({});

  async function carregar() {
    try {
      const [listaProfessores, listaUsuarios] = await Promise.all([professorService.listar(), usuarioService.listar()]);
      setProfessores(listaProfessores);
      setUsuarios(listaUsuarios);
    } catch {
      setErro('Não foi possível carregar os professores.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  function buscarUsuario(professor: Professor): Usuario | undefined {
    return usuarios.find((u) => u.id === professor.usuarioId);
  }

  const colunas: Coluna<Professor>[] = [
    { titulo: 'Nome', render: (p) => buscarUsuario(p)?.nome ?? '-' },
    { titulo: 'E-mail', render: (p) => buscarUsuario(p)?.email ?? '-' },
    { titulo: 'SIAPE', render: (p) => p.siape },
    { titulo: 'Titulação', render: (p) => titulacoes[p.titulacao] },
    { titulo: 'Área', render: (p) => p.areaAtuacao },
    {
      titulo: 'Vínculo',
      render: (p) => (
        <>
          <Badge variant={p.externo ? 'warning' : 'primary'}>{p.externo ? 'Externo' : 'Interno'}</Badge>
          {p.externo && <div className="small text-muted">{p.instituicaoOrigem}</div>}
        </>
      ),
    },
  ];

  function handleChange(e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function abrirForm(professor: Professor | null) {
    const usuario = professor ? buscarUsuario(professor) : undefined;
    setEditando(professor);
    setForm(
      professor
        ? {
            nome: usuario?.nome ?? '',
            email: usuario?.email ?? '',
            senha: '',
            siape: professor.siape,
            titulacao: professor.titulacao,
            areaAtuacao: professor.areaAtuacao,
            externo: professor.externo ? 'sim' : 'nao',
            instituicaoOrigem: professor.instituicaoOrigem,
          }
        : formVazio
    );
    setErros({});
    setErro('');
    setErroForm('');
    setSucesso('');
    setMostrarForm(true);
  }

  function abrirExclusao(professor: Professor) {
    setErro('');
    setSucesso('');
    setExcluindo(professor);
  }

  function validar(): boolean {
    const novosErros: ErrosProfessor = {};
    const email = form.email.trim().toLowerCase();
    const siape = form.siape.trim();
    if (!form.nome.trim()) novosErros.nome = 'Informe o nome.';
    if (!email) novosErros.email = 'Informe o e-mail.';
    else if (!email.includes('@')) novosErros.email = 'E-mail inválido.';
    else if (usuarios.some((u) => u.email.toLowerCase() === email && u.id !== editando?.usuarioId)) {
      novosErros.email = 'Este e-mail já está cadastrado.';
    }
    if (!editando && !form.senha) novosErros.senha = 'Informe a senha.';
    if (!siape) novosErros.siape = 'Informe o SIAPE.';
    else if (professores.some((p) => p.siape === siape && p.id !== editando?.id)) {
      novosErros.siape = 'Este SIAPE já está cadastrado.';
    }
    if (!form.areaAtuacao.trim()) novosErros.areaAtuacao = 'Informe a área de atuação.';
    if (form.externo === 'sim' && !form.instituicaoOrigem.trim()) {
      novosErros.instituicaoOrigem = 'Informe a instituição de origem.';
    }
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!validar()) return;
    const nome = form.nome.trim();
    const email = form.email.trim().toLowerCase();
    const externo = form.externo === 'sim';
    const dados: Omit<NovoProfessor, 'usuarioId'> = {
      siape: form.siape.trim(),
      titulacao: form.titulacao,
      areaAtuacao: form.areaAtuacao.trim(),
      externo,
      instituicaoOrigem: externo ? form.instituicaoOrigem.trim() : '',
    };
    setErroForm('');
    setSalvando(true);
    try {
      if (editando) {
        await usuarioService.atualizar(editando.usuarioId, form.senha ? { nome, email, senha: form.senha } : { nome, email });
        await professorService.atualizar(editando.id, dados);
      } else {
        const usuario = await usuarioService.criar({
          nome,
          email,
          senha: form.senha,
          perfil: 'PROFESSOR',
          ativo: true,
          criadoEm: new Date().toISOString(),
        });
        await professorService.criar({ ...dados, usuarioId: usuario.id });
      }
      setMostrarForm(false);
      setSucesso('Professor salvo com sucesso.');
      await carregar();
    } catch {
      setErroForm('Não foi possível salvar o professor.');
    } finally {
      setSalvando(false);
    }
  }

  async function excluir() {
    if (!excluindo) return;
    setSalvando(true);
    try {
      const [tccs, membros] = await Promise.all([
        tccService.listar(),
        membroBancaService.listarPorProfessor(excluindo.id),
      ]);
      const possuiTcc = tccs.some((t) => t.orientadorId === excluindo.id || t.coorientadorId === excluindo.id);
      if (possuiTcc || membros.length > 0) {
        setErro('Este professor não pode ser excluído porque está vinculado a um TCC ou a uma banca.');
        return;
      }
      await professorService.excluir(excluindo.id);
      await usuarioService.excluir(excluindo.usuarioId);
      setSucesso('Professor excluído com sucesso.');
      await carregar();
    } catch {
      setErro('Não foi possível excluir o professor.');
    } finally {
      setExcluindo(null);
      setSalvando(false);
    }
  }

  return (
    <div className="container">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h3 className="mb-0">Professores</h3>
        <Button onClick={() => abrirForm(null)}>Novo professor</Button>
      </div>
      {sucesso && <Alert variant="success">{sucesso}</Alert>}
      {erro && <Alert variant="danger">{erro}</Alert>}
      <Card>
        {carregando ? (
          <Spinner />
        ) : (
          <Table
            columns={colunas}
            data={professores}
            getKey={(p) => p.id}
            renderActions={(p) => (
              <div className="d-flex justify-content-end gap-2">
                <Button size="sm" variant="outline-primary" onClick={() => abrirForm(p)}>Editar</Button>
                <Button size="sm" variant="outline-danger" onClick={() => abrirExclusao(p)}>Excluir</Button>
              </div>
            )}
          />
        )}
      </Card>

      <Modal show={mostrarForm} title={editando ? 'Editar professor' : 'Novo professor'} onClose={() => setMostrarForm(false)}>
        {erroForm && <Alert variant="danger">{erroForm}</Alert>}
        <form onSubmit={handleSubmit} noValidate>
          <Input label="Nome" name="nome" value={form.nome} onChange={handleChange} error={erros.nome} />
          <Input label="E-mail" name="email" type="email" value={form.email} onChange={handleChange} error={erros.email} />
          <Input
            label="Senha"
            name="senha"
            type="password"
            placeholder={editando ? 'Deixe em branco para manter' : ''}
            value={form.senha}
            onChange={handleChange}
            error={erros.senha}
          />
          <div className="row">
            <div className="col-12 col-sm-6">
              <Input label="SIAPE" name="siape" value={form.siape} onChange={handleChange} error={erros.siape} />
            </div>
            <div className="col-12 col-sm-6">
              <Select label="Titulação" name="titulacao" value={form.titulacao} onChange={handleChange} options={opcoesTitulacao} />
            </div>
          </div>
          <Input label="Área de atuação" name="areaAtuacao" value={form.areaAtuacao} onChange={handleChange} error={erros.areaAtuacao} />
          <Select
            label="Membro externo"
            name="externo"
            value={form.externo}
            onChange={handleChange}
            options={[{ value: 'nao', label: 'Não' }, { value: 'sim', label: 'Sim' }]}
          />
          {form.externo === 'sim' && (
            <Input label="Instituição de origem" name="instituicaoOrigem" value={form.instituicaoOrigem} onChange={handleChange} error={erros.instituicaoOrigem} />
          )}
          <Button type="submit" disabled={salvando}>Salvar</Button>
        </form>
      </Modal>

      <ConfirmarExclusao
        show={excluindo !== null}
        nome={excluindo ? buscarUsuario(excluindo)?.nome ?? '' : ''}
        excluindo={salvando}
        onConfirmar={excluir}
        onCancelar={() => setExcluindo(null)}
      />
    </div>
  );
}
