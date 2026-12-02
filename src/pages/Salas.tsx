import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Card from '../components/Card';
import ConfirmarExclusao from '../components/ConfirmarExclusao';
import Input from '../components/Input';
import Modal from '../components/Modal';
import Select from '../components/Select';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import type { Coluna } from '../components/Table';
import { bancaService } from '../services/bancaService';
import { salaService } from '../services/salaService';
import type { NovaSala, Sala } from '../models/Sala';

interface FormSala {
  nome: string;
  bloco: string;
  capacidade: string;
  possuiProjetor: string;
}

type ErrosSala = Partial<Record<keyof FormSala, string>>;

const formVazio: FormSala = { nome: '', bloco: '', capacidade: '', possuiProjetor: 'nao' };

const colunas: Coluna<Sala>[] = [
  { titulo: 'Nome', render: (s) => s.nome },
  { titulo: 'Bloco', render: (s) => s.bloco },
  { titulo: 'Capacidade', render: (s) => s.capacidade },
  { titulo: 'Projetor', render: (s) => (s.possuiProjetor ? 'Sim' : 'Não') },
];

export default function Salas() {
  const [salas, setSalas] = useState<Sala[]>([]);
  const [carregando, setCarregando] = useState<boolean>(true);
  const [salvando, setSalvando] = useState<boolean>(false);
  const [sucesso, setSucesso] = useState<string>('');
  const [erro, setErro] = useState<string>('');
  const [erroForm, setErroForm] = useState<string>('');
  const [mostrarForm, setMostrarForm] = useState<boolean>(false);
  const [editando, setEditando] = useState<Sala | null>(null);
  const [excluindo, setExcluindo] = useState<Sala | null>(null);
  const [form, setForm] = useState<FormSala>(formVazio);
  const [erros, setErros] = useState<ErrosSala>({});

  async function carregar() {
    try {
      setSalas(await salaService.listar());
    } catch {
      setErro('Não foi possível carregar as salas.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  function handleChange(e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function abrirForm(sala: Sala | null) {
    setEditando(sala);
    setForm(
      sala
        ? {
            nome: sala.nome,
            bloco: sala.bloco,
            capacidade: String(sala.capacidade),
            possuiProjetor: sala.possuiProjetor ? 'sim' : 'nao',
          }
        : formVazio
    );
    setErros({});
    setErro('');
    setErroForm('');
    setSucesso('');
    setMostrarForm(true);
  }

  function abrirExclusao(sala: Sala) {
    setErro('');
    setSucesso('');
    setExcluindo(sala);
  }

  function validar(): boolean {
    const novosErros: ErrosSala = {};
    const capacidade = Number(form.capacidade);
    if (!form.nome.trim()) novosErros.nome = 'Informe o nome.';
    if (!form.bloco.trim()) novosErros.bloco = 'Informe o bloco.';
    if (!Number.isInteger(capacidade) || capacidade <= 0) {
      novosErros.capacidade = 'Informe um número inteiro maior que zero.';
    }
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!validar()) return;
    const dados: NovaSala = {
      nome: form.nome.trim(),
      bloco: form.bloco.trim(),
      capacidade: Number(form.capacidade),
      possuiProjetor: form.possuiProjetor === 'sim',
    };
    setErroForm('');
    setSalvando(true);
    try {
      if (editando) await salaService.atualizar(editando.id, dados);
      else await salaService.criar(dados);
      setMostrarForm(false);
      setSucesso('Sala salva com sucesso.');
      await carregar();
    } catch {
      setErroForm('Não foi possível salvar a sala.');
    } finally {
      setSalvando(false);
    }
  }

  async function excluir() {
    if (!excluindo) return;
    setSalvando(true);
    try {
      const bancas = await bancaService.listar();
      if (bancas.some((b) => b.salaId === excluindo.id)) {
        setErro('Esta sala não pode ser excluída porque está vinculada a uma banca.');
        return;
      }
      await salaService.excluir(excluindo.id);
      setSucesso('Sala excluída com sucesso.');
      await carregar();
    } catch {
      setErro('Não foi possível excluir a sala.');
    } finally {
      setExcluindo(null);
      setSalvando(false);
    }
  }

  return (
    <div className="container">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h3 className="mb-0">Salas</h3>
        <Button onClick={() => abrirForm(null)}>Nova sala</Button>
      </div>
      {sucesso && <Alert variant="success">{sucesso}</Alert>}
      {erro && <Alert variant="danger">{erro}</Alert>}
      <Card>
        {carregando ? (
          <Spinner />
        ) : (
          <Table
            columns={colunas}
            data={salas}
            getKey={(s) => s.id}
            renderActions={(s) => (
              <>
                <Button size="sm" variant="outline-primary" className="me-2" onClick={() => abrirForm(s)}>Editar</Button>
                <Button size="sm" variant="outline-danger" onClick={() => abrirExclusao(s)}>Excluir</Button>
              </>
            )}
          />
        )}
      </Card>

      <Modal show={mostrarForm} title={editando ? 'Editar sala' : 'Nova sala'} onClose={() => setMostrarForm(false)}>
        {erroForm && <Alert variant="danger">{erroForm}</Alert>}
        <form onSubmit={handleSubmit} noValidate>
          <Input label="Nome" name="nome" value={form.nome} onChange={handleChange} error={erros.nome} />
          <Input label="Bloco" name="bloco" value={form.bloco} onChange={handleChange} error={erros.bloco} />
          <Input label="Capacidade" name="capacidade" type="number" value={form.capacidade} onChange={handleChange} error={erros.capacidade} />
          <Select
            label="Possui projetor"
            name="possuiProjetor"
            value={form.possuiProjetor}
            onChange={handleChange}
            options={[{ value: 'sim', label: 'Sim' }, { value: 'nao', label: 'Não' }]}
          />
          <Button type="submit" disabled={salvando}>Salvar</Button>
        </form>
      </Modal>

      <ConfirmarExclusao
        show={excluindo !== null}
        nome={excluindo?.nome ?? ''}
        excluindo={salvando}
        onConfirmar={excluir}
        onCancelar={() => setExcluindo(null)}
      />
    </div>
  );
}
