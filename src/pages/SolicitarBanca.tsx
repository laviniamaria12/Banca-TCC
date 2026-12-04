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
import { alunoService } from '../services/alunoService';
import { arquivoService } from '../services/arquivoService';
import { bancaService } from '../services/bancaService';
import { membroBancaService } from '../services/membroBancaService';
import { periodoService } from '../services/periodoService';
import { professorService } from '../services/professorService';
import { salaService } from '../services/salaService';
import { tccService } from '../services/tccService';
import { usuarioService } from '../services/usuarioService';
import { haConflitoDeSala } from '../models/regrasBanca';
import type { ArquivoTcc } from '../models/ArquivoTcc';
import type { Banca, ModalidadeBanca, NovaBanca } from '../models/Banca';
import type { PapelMembro } from '../models/MembroBanca';
import type { PeriodoLetivo } from '../models/PeriodoLetivo';
import type { Tcc } from '../models/Tcc';
import type { UsuarioLogado } from '../models/Usuario';

interface SolicitarBancaProps {
  usuario: UsuarioLogado;
}

interface FormBanca {
  presidenteId: string;
  avaliador1Id: string;
  avaliador2Id: string;
  suplenteId: string;
  data: string;
  hora: string;
  duracaoMinutos: string;
  modalidade: ModalidadeBanca;
  salaId: string;
  linkRemoto: string;
}

type ErrosBanca = Partial<Record<keyof FormBanca, string>>;

const statusAtivos: Banca['status'][] = ['SOLICITADA', 'CONFIRMADA', 'REAGENDADA', 'REALIZADA'];

const opcoesModalidade: SelectOption[] = [
  { value: 'PRESENCIAL', label: 'Presencial' },
  { value: 'REMOTA', label: 'Remota' },
  { value: 'HIBRIDA', label: 'Híbrida' },
];

function formatarData(data: string): string {
  return data.split('-').reverse().join('/');
}

export default function SolicitarBanca({ usuario }: SolicitarBancaProps) {
  const [tcc, setTcc] = useState<Tcc | null>(null);
  const [periodo, setPeriodo] = useState<PeriodoLetivo | null>(null);
  const [arquivoAvaliado, setArquivoAvaliado] = useState<ArquivoTcc | null>(null);
  const [bancaAtual, setBancaAtual] = useState<Banca | null>(null);
  const [professores, setProfessores] = useState<SelectOption[]>([]);
  const [salas, setSalas] = useState<SelectOption[]>([]);
  const [carregando, setCarregando] = useState<boolean>(true);
  const [salvando, setSalvando] = useState<boolean>(false);
  const [sucesso, setSucesso] = useState<string>('');
  const [erro, setErro] = useState<string>('');
  const [form, setForm] = useState<FormBanca>({
    presidenteId: '',
    avaliador1Id: '',
    avaliador2Id: '',
    suplenteId: '',
    data: '',
    hora: '',
    duracaoMinutos: '60',
    modalidade: 'PRESENCIAL',
    salaId: '',
    linkRemoto: '',
  });
  const [erros, setErros] = useState<ErrosBanca>({});

  useEffect(() => {
    async function carregar() {
      try {
        const aluno = await alunoService.buscarPorUsuario(usuario.id);
        if (!aluno) {
          setErro('Cadastro de aluno não encontrado.');
          return;
        }
        const tccAluno = (await tccService.listarPorAluno(aluno.id))[0] ?? null;
        setTcc(tccAluno);
        if (!tccAluno) return;

        const [listaProfessores, usuarios, listaSalas, arquivos, bancas, periodoTcc] = await Promise.all([
          professorService.listar(),
          usuarioService.listar(),
          salaService.listar(),
          arquivoService.listarPorTcc(tccAluno.id),
          bancaService.listarPorTcc(tccAluno.id),
          periodoService.buscarPorId(tccAluno.periodoId),
        ]);
        setProfessores(
          listaProfessores.map((p) => ({
            value: p.id,
            label: usuarios.find((u) => u.id === p.usuarioId)?.nome ?? '-',
          }))
        );
        setSalas(listaSalas.map((s) => ({ value: s.id, label: `${s.nome} - Bloco ${s.bloco} (${s.capacidade} lugares)` })));
        setArquivoAvaliado(arquivos.find((a) => a.tipo === 'PRE_BANCA' && a.status === 'APROVADO_ORIENTADOR') ?? null);
        setBancaAtual(bancas.find((b) => statusAtivos.includes(b.status)) ?? null);
        setPeriodo(periodoTcc);
        setForm((atual) => ({ ...atual, presidenteId: String(tccAluno.orientadorId) }));
      } catch {
        setErro('Não foi possível carregar os dados para solicitar a banca.');
      } finally {
        setCarregando(false);
      }
    }
    carregar();
  }, [usuario.id]);

  function handleChange(e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function validar(): ErrosBanca {
    const novosErros: ErrosBanca = {};
    if (!form.presidenteId) novosErros.presidenteId = 'Selecione o presidente.';
    if (!form.avaliador1Id) novosErros.avaliador1Id = 'Selecione o avaliador.';
    if (!form.avaliador2Id) novosErros.avaliador2Id = 'Selecione o avaliador.';
    if (!form.suplenteId) novosErros.suplenteId = 'Selecione o suplente.';
    const membros = [form.presidenteId, form.avaliador1Id, form.avaliador2Id, form.suplenteId].filter(Boolean);
    if (new Set(membros).size !== membros.length) {
      novosErros.suplenteId = 'Cada professor só pode ocupar um papel na banca.';
    }

    if (!form.data) novosErros.data = 'Informe a data.';
    else if (periodo && (form.data < periodo.inicioAgendamento || form.data > periodo.fimAgendamento)) {
      novosErros.data = `A data deve estar entre ${formatarData(periodo.inicioAgendamento)} e ${formatarData(periodo.fimAgendamento)}.`;
    }
    if (!form.hora) novosErros.hora = 'Informe o horário.';
    if (form.data && form.hora && new Date(`${form.data}T${form.hora}`) <= new Date()) {
      novosErros.data = 'A banca deve ser marcada para uma data futura.';
    }

    const duracao = Number(form.duracaoMinutos);
    if (!Number.isInteger(duracao) || duracao < 30 || duracao > 240) {
      novosErros.duracaoMinutos = 'Informe uma duração entre 30 e 240 minutos.';
    }
    if (form.modalidade !== 'REMOTA' && !form.salaId) novosErros.salaId = 'Selecione a sala.';
    if (form.modalidade !== 'PRESENCIAL' && !/^https?:\/\/.+/.test(form.linkRemoto.trim())) {
      novosErros.linkRemoto = 'Informe um link válido, começando com http:// ou https://.';
    }
    return novosErros;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!tcc || !arquivoAvaliado) return;
    const novosErros = validar();
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    setSucesso('');
    setErro('');
    setSalvando(true);
    try {
      const dataHoraInicio = `${form.data}T${form.hora}:00`;
      const duracaoMinutos = Number(form.duracaoMinutos);
      if (form.modalidade !== 'REMOTA') {
        const bancas = await bancaService.listar();
        if (haConflitoDeSala(Number(form.salaId), dataHoraInicio, duracaoMinutos, bancas)) {
          setErros({ salaId: 'Esta sala já tem uma banca nesse horário. Escolha outra sala ou horário.' });
          return;
        }
      }

      const dados: NovaBanca = {
        tccId: tcc.id,
        arquivoAvaliadoId: arquivoAvaliado.id,
        dataHoraInicio,
        duracaoMinutos,
        modalidade: form.modalidade,
        linkRemoto: form.modalidade === 'PRESENCIAL' ? '' : form.linkRemoto.trim(),
        status: 'SOLICITADA',
        prazoCorrecoes: null,
        criadoEm: new Date().toISOString(),
      };
      if (form.modalidade !== 'REMOTA') dados.salaId = Number(form.salaId);
      const banca = await bancaService.criar(dados);

      const membros: [string, PapelMembro][] = [
        [form.presidenteId, 'PRESIDENTE'],
        [form.avaliador1Id, 'AVALIADOR'],
        [form.avaliador2Id, 'AVALIADOR'],
        [form.suplenteId, 'SUPLENTE'],
      ];
      for (const [professorId, papel] of membros) {
        await membroBancaService.criar({
          bancaId: banca.id,
          professorId: Number(professorId),
          papel,
          statusConvite: 'PENDENTE',
          respondidoEm: null,
        });
      }
      setBancaAtual(banca);
      setSucesso('Banca solicitada com sucesso. Aguarde a confirmação do coordenador.');
    } catch {
      setErro('Não foi possível solicitar a banca.');
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) return <Spinner />;

  function conteudo() {
    if (!tcc) return <Alert variant="warning">Cadastre seu TCC em "Meu TCC" antes de solicitar a banca.</Alert>;
    if (bancaAtual) {
      return (
        <Card title="Minha banca">
          <p>
            <Badge variant={corDoStatus(bancaAtual.status)}>{bancaAtual.status}</Badge>
          </p>
          <p><strong>Data:</strong> {new Date(bancaAtual.dataHoraInicio).toLocaleString('pt-BR')}</p>
          <p><strong>Duração:</strong> {bancaAtual.duracaoMinutos} minutos</p>
          <p className={bancaAtual.resultado ? '' : 'mb-0'}><strong>Modalidade:</strong> {bancaAtual.modalidade}</p>
          {bancaAtual.resultado && (
            <Alert variant={bancaAtual.resultado === 'REPROVADO' ? 'danger' : 'success'}>
              <strong>Resultado:</strong> {bancaAtual.resultado} com nota final {bancaAtual.notaFinal?.toFixed(2)}.
              {bancaAtual.prazoCorrecoes && (
                <> Envie a versão corrigida até {bancaAtual.prazoCorrecoes.split('-').reverse().join('/')}.</>
              )}
            </Alert>
          )}
        </Card>
      );
    }
    if (tcc.status !== 'APTO_BANCA') {
      return (
        <Alert variant="warning">
          A banca só pode ser solicitada quando o TCC estiver apto para banca. Envie o PDF de pré-banca e aguarde a
          aprovação do orientador. Status atual: <strong>{tcc.status}</strong>.
        </Alert>
      );
    }
    if (!arquivoAvaliado) return <Alert variant="warning">Nenhum PDF de pré-banca aprovado foi encontrado.</Alert>;

    return (
      <Card title={tcc.titulo}>
        <p className="text-muted">PDF avaliado: {arquivoAvaliado.nomeOriginal} (v{arquivoAvaliado.versao})</p>
        <form onSubmit={handleSubmit} noValidate>
          <h6 className="mt-2">Membros da banca</h6>
          <div className="row">
            <div className="col-12 col-md-6 col-xl-3">
              <Select label="Presidente" name="presidenteId" value={form.presidenteId} onChange={handleChange} options={professores} placeholder="Selecione" error={erros.presidenteId} />
            </div>
            <div className="col-12 col-md-6 col-xl-3">
              <Select label="Avaliador 1" name="avaliador1Id" value={form.avaliador1Id} onChange={handleChange} options={professores} placeholder="Selecione" error={erros.avaliador1Id} />
            </div>
            <div className="col-12 col-md-6 col-xl-3">
              <Select label="Avaliador 2" name="avaliador2Id" value={form.avaliador2Id} onChange={handleChange} options={professores} placeholder="Selecione" error={erros.avaliador2Id} />
            </div>
            <div className="col-12 col-md-6 col-xl-3">
              <Select label="Suplente" name="suplenteId" value={form.suplenteId} onChange={handleChange} options={professores} placeholder="Selecione" error={erros.suplenteId} />
            </div>
          </div>

          <h6 className="mt-2">Data e local</h6>
          <div className="row">
            <div className="col-12 col-md-4">
              <Input label="Data" name="data" type="date" value={form.data} onChange={handleChange} error={erros.data} />
            </div>
            <div className="col-12 col-md-4">
              <Input label="Horário" name="hora" type="time" value={form.hora} onChange={handleChange} error={erros.hora} />
            </div>
            <div className="col-12 col-md-4">
              <Input label="Duração (minutos)" name="duracaoMinutos" type="number" value={form.duracaoMinutos} onChange={handleChange} error={erros.duracaoMinutos} />
            </div>
            <div className="col-12 col-md-4">
              <Select label="Modalidade" name="modalidade" value={form.modalidade} onChange={handleChange} options={opcoesModalidade} />
            </div>
            {form.modalidade !== 'REMOTA' && (
              <div className="col-12 col-md-4">
                <Select label="Sala" name="salaId" value={form.salaId} onChange={handleChange} options={salas} placeholder="Selecione" error={erros.salaId} />
              </div>
            )}
            {form.modalidade !== 'PRESENCIAL' && (
              <div className="col-12 col-md-4">
                <Input label="Link da reunião" name="linkRemoto" placeholder="https://" value={form.linkRemoto} onChange={handleChange} error={erros.linkRemoto} />
              </div>
            )}
          </div>
          <Button type="submit" disabled={salvando}>
            {salvando && <span className="spinner-border spinner-border-sm me-2" />}
            Solicitar banca
          </Button>
        </form>
      </Card>
    );
  }

  return (
    <div className="container">
      <h3 className="mb-3">Solicitar banca</h3>
      {sucesso && <Alert variant="success">{sucesso}</Alert>}
      {erro && <Alert variant="danger">{erro}</Alert>}
      {conteudo()}
    </div>
  );
}
