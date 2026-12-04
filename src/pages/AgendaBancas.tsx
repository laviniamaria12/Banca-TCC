import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import Alert from '../components/Alert';
import Badge, { corDoStatus } from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import Modal from '../components/Modal';
import Select from '../components/Select';
import type { SelectOption } from '../components/Select';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import type { Coluna } from '../components/Table';
import { alunoService } from '../services/alunoService';
import { bancaService } from '../services/bancaService';
import { membroBancaService } from '../services/membroBancaService';
import { professorService } from '../services/professorService';
import { salaService } from '../services/salaService';
import { tccService } from '../services/tccService';
import { usuarioService } from '../services/usuarioService';
import { haConflitoDeSala } from '../models/regrasBanca';
import type { Banca, StatusBanca } from '../models/Banca';
import type { Sala } from '../models/Sala';

interface LinhaBanca {
  banca: Banca;
  titulo: string;
  aluno: string;
  membros: string[];
}

interface FormReagendar {
  data: string;
  hora: string;
  salaId: string;
}

type ErrosReagendar = Partial<Record<keyof FormReagendar, string>>;

const opcoesFiltro: SelectOption[] = [
  { value: '', label: 'Todas' },
  { value: 'SOLICITADA', label: 'Solicitadas' },
  { value: 'CONFIRMADA', label: 'Confirmadas' },
  { value: 'REAGENDADA', label: 'Reagendadas' },
  { value: 'REALIZADA', label: 'Realizadas' },
  { value: 'CANCELADA', label: 'Canceladas' },
];

const papeis: Record<string, string> = {
  PRESIDENTE: 'Presidente',
  AVALIADOR: 'Avaliador',
  SUPLENTE: 'Suplente',
};

function formatarDataHora(dataHora: string): string {
  return new Date(dataHora).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

export default function AgendaBancas() {
  const [linhas, setLinhas] = useState<LinhaBanca[]>([]);
  const [salas, setSalas] = useState<Sala[]>([]);
  const [filtro, setFiltro] = useState<StatusBanca | ''>('');
  const [carregando, setCarregando] = useState<boolean>(true);
  const [salvando, setSalvando] = useState<boolean>(false);
  const [sucesso, setSucesso] = useState<string>('');
  const [erro, setErro] = useState<string>('');
  const [reagendando, setReagendando] = useState<Banca | null>(null);
  const [cancelando, setCancelando] = useState<Banca | null>(null);
  const [form, setForm] = useState<FormReagendar>({ data: '', hora: '', salaId: '' });
  const [erros, setErros] = useState<ErrosReagendar>({});

  async function carregar() {
    try {
      const [bancas, tccs, alunos, usuarios, professores, membros, listaSalas] = await Promise.all([
        bancaService.listar(),
        tccService.listar(),
        alunoService.listar(),
        usuarioService.listar(),
        professorService.listar(),
        membroBancaService.listar(),
        salaService.listar(),
      ]);
      const nomeUsuario = (usuarioId?: number) => usuarios.find((u) => u.id === usuarioId)?.nome ?? '-';
      const nomeProfessor = (professorId: number) =>
        nomeUsuario(professores.find((p) => p.id === professorId)?.usuarioId);

      setSalas(listaSalas);
      setLinhas(
        [...bancas]
          .sort((a, b) => a.dataHoraInicio.localeCompare(b.dataHoraInicio))
          .map((banca) => {
            const tcc = tccs.find((t) => t.id === banca.tccId);
            const aluno = alunos.find((a) => a.id === tcc?.alunoId);
            return {
              banca,
              titulo: tcc?.titulo ?? '-',
              aluno: nomeUsuario(aluno?.usuarioId),
              membros: membros
                .filter((m) => m.bancaId === banca.id)
                .map((m) => `${papeis[m.papel]}: ${nomeProfessor(m.professorId)}`),
            };
          })
      );
    } catch {
      setErro('Não foi possível carregar as bancas.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  function local(banca: Banca): string {
    const sala = salas.find((s) => s.id === banca.salaId);
    const nomeSala = sala ? `${sala.nome} - Bloco ${sala.bloco}` : '';
    if (banca.modalidade === 'REMOTA') return 'Remota';
    if (banca.modalidade === 'HIBRIDA') return `${nomeSala} + online`;
    return nomeSala || '-';
  }

  const colunas: Coluna<LinhaBanca>[] = [
    {
      titulo: 'TCC',
      render: (l) => (
        <>
          <div className="fw-semibold">{l.titulo}</div>
          <div className="small text-muted">{l.aluno}</div>
        </>
      ),
    },
    { titulo: 'Data', render: (l) => formatarDataHora(l.banca.dataHoraInicio) },
    {
      titulo: 'Local',
      render: (l) => (
        <>
          <div>{local(l.banca)}</div>
          {l.banca.linkRemoto && <a className="small" href={l.banca.linkRemoto} target="_blank" rel="noreferrer">Link da reunião</a>}
        </>
      ),
    },
    {
      titulo: 'Membros',
      render: (l) => (
        <ul className="list-unstyled small mb-0">
          {l.membros.map((m) => <li key={m}>{m}</li>)}
        </ul>
      ),
    },
    {
      titulo: 'Status',
      render: (l) => (
        <>
          <Badge variant={corDoStatus(l.banca.status)}>{l.banca.status}</Badge>
          {l.banca.resultado && (
            <div className="small mt-1">
              Nota {l.banca.notaFinal?.toFixed(2)} - {l.banca.resultado}
            </div>
          )}
        </>
      ),
    },
  ];

  function limparMensagens() {
    setSucesso('');
    setErro('');
  }

  async function confirmar(banca: Banca) {
    limparMensagens();
    setSalvando(true);
    try {
      await bancaService.atualizar(banca.id, { status: 'CONFIRMADA' });
      await tccService.atualizar(banca.tccId, { status: 'AGENDADO' });
      setSucesso('Banca confirmada.');
      await carregar();
    } catch {
      setErro('Não foi possível confirmar a banca.');
    } finally {
      setSalvando(false);
    }
  }

  async function cancelar() {
    if (!cancelando) return;
    setSalvando(true);
    try {
      await bancaService.atualizar(cancelando.id, { status: 'CANCELADA' });
      await tccService.atualizar(cancelando.tccId, { status: 'APTO_BANCA' });
      setSucesso('Banca cancelada. O aluno pode solicitar uma nova banca.');
      await carregar();
    } catch {
      setErro('Não foi possível cancelar a banca.');
    } finally {
      setCancelando(null);
      setSalvando(false);
    }
  }

  function abrirCancelamento(banca: Banca) {
    limparMensagens();
    setCancelando(banca);
  }

  function abrirReagendamento(banca: Banca) {
    limparMensagens();
    const [data, hora] = banca.dataHoraInicio.split('T');
    setForm({ data, hora: hora.slice(0, 5), salaId: banca.salaId ? String(banca.salaId) : '' });
    setErros({});
    setReagendando(banca);
  }

  function handleChange(e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function reagendar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!reagendando) return;
    const novosErros: ErrosReagendar = {};
    const precisaSala = reagendando.modalidade !== 'REMOTA';
    if (!form.data) novosErros.data = 'Informe a data.';
    if (!form.hora) novosErros.hora = 'Informe o horário.';
    if (form.data && form.hora && new Date(`${form.data}T${form.hora}`) <= new Date()) {
      novosErros.data = 'A nova data deve ser futura.';
    }
    if (precisaSala && !form.salaId) novosErros.salaId = 'Selecione a sala.';
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    setSalvando(true);
    try {
      const dataHoraInicio = `${form.data}T${form.hora}:00`;
      if (precisaSala) {
        const bancas = await bancaService.listar();
        if (haConflitoDeSala(Number(form.salaId), dataHoraInicio, reagendando.duracaoMinutos, bancas, reagendando.id)) {
          setErros({ salaId: 'Esta sala já tem uma banca nesse horário.' });
          return;
        }
      }
      const dados: Partial<Banca> = { dataHoraInicio, status: 'REAGENDADA' };
      if (precisaSala) dados.salaId = Number(form.salaId);
      await bancaService.atualizar(reagendando.id, dados);
      setReagendando(null);
      setSucesso('Banca reagendada. Confirme a nova data quando estiver tudo certo.');
      await carregar();
    } catch {
      setErro('Não foi possível reagendar a banca.');
    } finally {
      setSalvando(false);
    }
  }

  const filtradas = filtro ? linhas.filter((l) => l.banca.status === filtro) : linhas;

  return (
    <div className="container">
      <h3 className="mb-3">Agenda de bancas</h3>
      {sucesso && <Alert variant="success">{sucesso}</Alert>}
      {erro && <Alert variant="danger">{erro}</Alert>}
      <Card>
        <div className="row">
          <div className="col-12 col-sm-6 col-lg-3">
            <Select
              label="Filtrar por status"
              name="filtro"
              value={filtro}
              onChange={(e) => setFiltro(e.target.value as StatusBanca | '')}
              options={opcoesFiltro}
            />
          </div>
        </div>
        {carregando ? (
          <Spinner />
        ) : (
          <Table
            columns={colunas}
            data={filtradas}
            getKey={(l) => l.banca.id}
            mensagemVazia="Nenhuma banca encontrada."
            renderActions={({ banca }) => {
              const podeConfirmar = banca.status === 'SOLICITADA' || banca.status === 'REAGENDADA';
              const podeAlterar = podeConfirmar || banca.status === 'CONFIRMADA';
              if (!podeAlterar) return null;
              return (
                <div className="d-flex flex-column flex-xl-row justify-content-end gap-2">
                  {podeConfirmar && (
                    <Button size="sm" variant="success" disabled={salvando} onClick={() => confirmar(banca)}>Confirmar</Button>
                  )}
                  <Button size="sm" variant="outline-primary" disabled={salvando} onClick={() => abrirReagendamento(banca)}>Reagendar</Button>
                  <Button size="sm" variant="outline-danger" disabled={salvando} onClick={() => abrirCancelamento(banca)}>Cancelar</Button>
                </div>
              );
            }}
          />
        )}
      </Card>

      <Modal show={reagendando !== null} title="Reagendar banca" onClose={() => setReagendando(null)}>
        <form onSubmit={reagendar} noValidate>
          <div className="row">
            <div className="col-12 col-sm-6">
              <Input label="Nova data" name="data" type="date" value={form.data} onChange={handleChange} error={erros.data} />
            </div>
            <div className="col-12 col-sm-6">
              <Input label="Novo horário" name="hora" type="time" value={form.hora} onChange={handleChange} error={erros.hora} />
            </div>
          </div>
          {reagendando?.modalidade !== 'REMOTA' && (
            <Select
              label="Sala"
              name="salaId"
              value={form.salaId}
              onChange={handleChange}
              options={salas.map((s) => ({ value: s.id, label: `${s.nome} - Bloco ${s.bloco}` }))}
              placeholder="Selecione"
              error={erros.salaId}
            />
          )}
          <Button type="submit" disabled={salvando}>Salvar</Button>
        </form>
      </Modal>

      <Modal
        show={cancelando !== null}
        title="Cancelar banca"
        onClose={() => setCancelando(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelando(null)}>Voltar</Button>
            <Button variant="danger" disabled={salvando} onClick={cancelar}>Cancelar banca</Button>
          </>
        }
      >
        <p className="mb-0">Deseja cancelar esta banca? O TCC volta a ficar apto para uma nova solicitação.</p>
      </Modal>
    </div>
  );
}
