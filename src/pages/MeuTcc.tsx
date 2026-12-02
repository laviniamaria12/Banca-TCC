import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import Alert from '../components/Alert';
import Badge, { corDoStatus } from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import Select from '../components/Select';
import type { SelectOption } from '../components/Select';
import Spinner from '../components/Spinner';
import TextArea from '../components/TextArea';
import { alunoService } from '../services/alunoService';
import { periodoService } from '../services/periodoService';
import { professorService } from '../services/professorService';
import { tccService } from '../services/tccService';
import { usuarioService } from '../services/usuarioService';
import type { Aluno } from '../models/Aluno';
import type { PeriodoLetivo } from '../models/PeriodoLetivo';
import type { Tcc } from '../models/Tcc';
import type { UsuarioLogado } from '../models/Usuario';

interface MeuTccProps {
  usuario: UsuarioLogado;
}

interface FormTcc {
  titulo: string;
  resumo: string;
  palavrasChave: string;
  orientadorId: string;
  coorientadorId: string;
  periodoId: string;
}

type ErrosTcc = Partial<Record<keyof FormTcc, string>>;

const formVazio: FormTcc = {
  titulo: '',
  resumo: '',
  palavrasChave: '',
  orientadorId: '',
  coorientadorId: '',
  periodoId: '',
};

export default function MeuTcc({ usuario }: MeuTccProps) {
  const [aluno, setAluno] = useState<Aluno | null>(null);
  const [tcc, setTcc] = useState<Tcc | null>(null);
  const [professores, setProfessores] = useState<SelectOption[]>([]);
  const [periodos, setPeriodos] = useState<PeriodoLetivo[]>([]);
  const [carregando, setCarregando] = useState<boolean>(true);
  const [salvando, setSalvando] = useState<boolean>(false);
  const [sucesso, setSucesso] = useState<string>('');
  const [erro, setErro] = useState<string>('');
  const [form, setForm] = useState<FormTcc>(formVazio);
  const [erros, setErros] = useState<ErrosTcc>({});

  useEffect(() => {
    async function carregar() {
      try {
        const [alunoLogado, listaProfessores, listaUsuarios, listaPeriodos] = await Promise.all([
          alunoService.buscarPorUsuario(usuario.id),
          professorService.listar(),
          usuarioService.listar(),
          periodoService.listar(),
        ]);
        if (!alunoLogado) {
          setErro('Cadastro de aluno não encontrado.');
          return;
        }
        const tccs = await tccService.listarPorAluno(alunoLogado.id);
        setAluno(alunoLogado);
        setTcc(tccs[0] ?? null);
        setPeriodos(listaPeriodos);
        setProfessores(
          listaProfessores.map((p) => ({
            value: p.id,
            label: listaUsuarios.find((u) => u.id === p.usuarioId)?.nome ?? '-',
          }))
        );
      } catch {
        setErro('Não foi possível carregar os dados do TCC.');
      } finally {
        setCarregando(false);
      }
    }
    carregar();
  }, [usuario.id]);

  function handleChange(e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function nomeProfessor(id: number): string {
    return professores.find((p) => p.value === id)?.label ?? '-';
  }

  function validar(): boolean {
    const novosErros: ErrosTcc = {};
    if (!form.titulo.trim()) novosErros.titulo = 'Informe o título.';
    if (!form.resumo.trim()) novosErros.resumo = 'Informe o resumo.';
    if (!form.palavrasChave.trim()) novosErros.palavrasChave = 'Informe as palavras-chave.';
    if (!form.orientadorId) novosErros.orientadorId = 'Selecione o orientador.';
    if (form.coorientadorId && form.coorientadorId === form.orientadorId) {
      novosErros.coorientadorId = 'O coorientador deve ser diferente do orientador.';
    }
    if (!form.periodoId) novosErros.periodoId = 'Selecione o período.';
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!aluno || !validar()) return;
    setErro('');
    setSalvando(true);
    try {
      const novoTcc = await tccService.criar({
        alunoId: aluno.id,
        orientadorId: Number(form.orientadorId),
        coorientadorId: form.coorientadorId ? Number(form.coorientadorId) : null,
        periodoId: Number(form.periodoId),
        titulo: form.titulo.trim(),
        resumo: form.resumo.trim(),
        palavrasChave: form.palavrasChave.trim(),
        status: 'EM_ANDAMENTO',
        criadoEm: new Date().toISOString(),
      });
      setTcc(novoTcc);
      setSucesso('TCC cadastrado com sucesso.');
    } catch {
      setErro('Não foi possível cadastrar o TCC.');
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) return <Spinner />;

  return (
    <div className="container">
      <h3 className="mb-3">Meu TCC</h3>
      {sucesso && <Alert variant="success">{sucesso}</Alert>}
      {erro && <Alert variant="danger">{erro}</Alert>}

      {tcc && (
        <Card title={tcc.titulo}>
          <p><Badge variant={corDoStatus(tcc.status)}>{tcc.status}</Badge></p>
          <p>{tcc.resumo}</p>
          <p><strong>Palavras-chave:</strong> {tcc.palavrasChave}</p>
          <p><strong>Orientador:</strong> {nomeProfessor(tcc.orientadorId)}</p>
          <p><strong>Coorientador:</strong> {tcc.coorientadorId ? nomeProfessor(tcc.coorientadorId) : 'Não informado'}</p>
          <p className="mb-0"><strong>Período:</strong> {periodos.find((p) => p.id === tcc.periodoId)?.descricao ?? '-'}</p>
        </Card>
      )}

      {aluno && !tcc && (
        <Card title="Cadastrar TCC">
          <form onSubmit={handleSubmit} noValidate>
            <Input label="Título" name="titulo" value={form.titulo} onChange={handleChange} error={erros.titulo} />
            <TextArea label="Resumo" name="resumo" rows={5} value={form.resumo} onChange={handleChange} error={erros.resumo} />
            <Input
              label="Palavras-chave"
              name="palavrasChave"
              placeholder="Separadas por vírgula"
              value={form.palavrasChave}
              onChange={handleChange}
              error={erros.palavrasChave}
            />
            <div className="row">
              <div className="col-12 col-md-4">
                <Select label="Orientador" name="orientadorId" value={form.orientadorId} onChange={handleChange} options={professores} placeholder="Selecione" error={erros.orientadorId} />
              </div>
              <div className="col-12 col-md-4">
                <Select label="Coorientador (opcional)" name="coorientadorId" value={form.coorientadorId} onChange={handleChange} options={professores} placeholder="Nenhum" error={erros.coorientadorId} />
              </div>
              <div className="col-12 col-md-4">
                <Select
                  label="Período"
                  name="periodoId"
                  value={form.periodoId}
                  onChange={handleChange}
                  options={periodos.map((p) => ({ value: p.id, label: p.descricao }))}
                  placeholder="Selecione"
                  error={erros.periodoId}
                />
              </div>
            </div>
            <Button type="submit" disabled={salvando}>Cadastrar</Button>
          </form>
        </Card>
      )}
    </div>
  );
}
