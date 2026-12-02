import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Card from '../components/Card';
import ConfirmarExclusao from '../components/ConfirmarExclusao';
import Input from '../components/Input';
import Modal from '../components/Modal';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import type { Coluna } from '../components/Table';
import { periodoService } from '../services/periodoService';
import { tccService } from '../services/tccService';
import type { NovoPeriodoLetivo, PeriodoLetivo } from '../models/PeriodoLetivo';

type ErrosPeriodo = Partial<Record<keyof NovoPeriodoLetivo, string>>;

const formVazio: NovoPeriodoLetivo = {
  descricao: '',
  inicioAgendamento: '',
  fimAgendamento: '',
  prazoEnvioPreBanca: '',
  prazoEnvioVersaoFinal: '',
};

function formatarData(data: string): string {
  return data.split('-').reverse().join('/');
}

const colunas: Coluna<PeriodoLetivo>[] = [
  { titulo: 'Período', render: (p) => p.descricao },
  { titulo: 'Agendamento', render: (p) => `${formatarData(p.inicioAgendamento)} a ${formatarData(p.fimAgendamento)}` },
  { titulo: 'Prazo pré-banca', render: (p) => formatarData(p.prazoEnvioPreBanca) },
  { titulo: 'Prazo versão final', render: (p) => formatarData(p.prazoEnvioVersaoFinal) },
];

export default function Periodos() {
  const [periodos, setPeriodos] = useState<PeriodoLetivo[]>([]);
  const [carregando, setCarregando] = useState<boolean>(true);
  const [salvando, setSalvando] = useState<boolean>(false);
  const [sucesso, setSucesso] = useState<string>('');
  const [erro, setErro] = useState<string>('');
  const [erroForm, setErroForm] = useState<string>('');
  const [mostrarForm, setMostrarForm] = useState<boolean>(false);
  const [editando, setEditando] = useState<PeriodoLetivo | null>(null);
  const [excluindo, setExcluindo] = useState<PeriodoLetivo | null>(null);
  const [form, setForm] = useState<NovoPeriodoLetivo>(formVazio);
  const [erros, setErros] = useState<ErrosPeriodo>({});

  async function carregar() {
    try {
      setPeriodos(await periodoService.listar());
    } catch {
      setErro('Não foi possível carregar os períodos.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function abrirForm(periodo: PeriodoLetivo | null) {
    setEditando(periodo);
    setForm(
      periodo
        ? {
            descricao: periodo.descricao,
            inicioAgendamento: periodo.inicioAgendamento,
            fimAgendamento: periodo.fimAgendamento,
            prazoEnvioPreBanca: periodo.prazoEnvioPreBanca,
            prazoEnvioVersaoFinal: periodo.prazoEnvioVersaoFinal,
          }
        : formVazio
    );
    setErros({});
    setErro('');
    setErroForm('');
    setSucesso('');
    setMostrarForm(true);
  }

  function abrirExclusao(periodo: PeriodoLetivo) {
    setErro('');
    setSucesso('');
    setExcluindo(periodo);
  }

  function validar(): boolean {
    const novosErros: ErrosPeriodo = {};
    if (!form.descricao.trim()) novosErros.descricao = 'Informe a descrição.';
    if (!form.inicioAgendamento) novosErros.inicioAgendamento = 'Informe o início.';
    if (!form.fimAgendamento) novosErros.fimAgendamento = 'Informe o fim.';
    else if (form.fimAgendamento < form.inicioAgendamento) {
      novosErros.fimAgendamento = 'O fim não pode ser antes do início.';
    }
    if (!form.prazoEnvioPreBanca) novosErros.prazoEnvioPreBanca = 'Informe o prazo.';
    if (!form.prazoEnvioVersaoFinal) novosErros.prazoEnvioVersaoFinal = 'Informe o prazo.';
    else if (form.prazoEnvioVersaoFinal < form.prazoEnvioPreBanca) {
      novosErros.prazoEnvioVersaoFinal = 'O prazo não pode ser antes do prazo da pré-banca.';
    }
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!validar()) return;
    const dados: NovoPeriodoLetivo = { ...form, descricao: form.descricao.trim() };
    setErroForm('');
    setSalvando(true);
    try {
      if (editando) await periodoService.atualizar(editando.id, dados);
      else await periodoService.criar(dados);
      setMostrarForm(false);
      setSucesso('Período salvo com sucesso.');
      await carregar();
    } catch {
      setErroForm('Não foi possível salvar o período.');
    } finally {
      setSalvando(false);
    }
  }

  async function excluir() {
    if (!excluindo) return;
    setSalvando(true);
    try {
      const tccs = await tccService.listar();
      if (tccs.some((t) => t.periodoId === excluindo.id)) {
        setErro('Este período não pode ser excluído porque está vinculado a um TCC.');
        return;
      }
      await periodoService.excluir(excluindo.id);
      setSucesso('Período excluído com sucesso.');
      await carregar();
    } catch {
      setErro('Não foi possível excluir o período.');
    } finally {
      setExcluindo(null);
      setSalvando(false);
    }
  }

  return (
    <div className="container">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h3 className="mb-0">Períodos letivos</h3>
        <Button onClick={() => abrirForm(null)}>Novo período</Button>
      </div>
      {sucesso && <Alert variant="success">{sucesso}</Alert>}
      {erro && <Alert variant="danger">{erro}</Alert>}
      <Card>
        {carregando ? (
          <Spinner />
        ) : (
          <Table
            columns={colunas}
            data={periodos}
            getKey={(p) => p.id}
            renderActions={(p) => (
              <>
                <Button size="sm" variant="outline-primary" className="me-2" onClick={() => abrirForm(p)}>Editar</Button>
                <Button size="sm" variant="outline-danger" onClick={() => abrirExclusao(p)}>Excluir</Button>
              </>
            )}
          />
        )}
      </Card>

      <Modal show={mostrarForm} title={editando ? 'Editar período' : 'Novo período'} onClose={() => setMostrarForm(false)}>
        {erroForm && <Alert variant="danger">{erroForm}</Alert>}
        <form onSubmit={handleSubmit} noValidate>
          <Input label="Descrição" name="descricao" placeholder="Ex.: 2026-2" value={form.descricao} onChange={handleChange} error={erros.descricao} />
          <div className="row">
            <div className="col-12 col-sm-6">
              <Input label="Início do agendamento" name="inicioAgendamento" type="date" value={form.inicioAgendamento} onChange={handleChange} error={erros.inicioAgendamento} />
            </div>
            <div className="col-12 col-sm-6">
              <Input label="Fim do agendamento" name="fimAgendamento" type="date" value={form.fimAgendamento} onChange={handleChange} error={erros.fimAgendamento} />
            </div>
            <div className="col-12 col-sm-6">
              <Input label="Prazo da pré-banca" name="prazoEnvioPreBanca" type="date" value={form.prazoEnvioPreBanca} onChange={handleChange} error={erros.prazoEnvioPreBanca} />
            </div>
            <div className="col-12 col-sm-6">
              <Input label="Prazo da versão final" name="prazoEnvioVersaoFinal" type="date" value={form.prazoEnvioVersaoFinal} onChange={handleChange} error={erros.prazoEnvioVersaoFinal} />
            </div>
          </div>
          <Button type="submit" disabled={salvando}>Salvar</Button>
        </form>
      </Modal>

      <ConfirmarExclusao
        show={excluindo !== null}
        nome={excluindo?.descricao ?? ''}
        excluindo={salvando}
        onConfirmar={excluir}
        onCancelar={() => setExcluindo(null)}
      />
    </div>
  );
}
