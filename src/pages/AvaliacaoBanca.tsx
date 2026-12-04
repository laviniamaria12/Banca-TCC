import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import Alert from '../components/Alert';
import Badge, { corDoStatus } from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import Modal from '../components/Modal';
import Select from '../components/Select';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import type { Coluna } from '../components/Table';
import TextArea from '../components/TextArea';
import { avaliacaoService } from '../services/avaliacaoService';
import { bancaService } from '../services/bancaService';
import { membroBancaService } from '../services/membroBancaService';
import { professorService } from '../services/professorService';
import { tccService } from '../services/tccService';
import {
  algumTitularExigeCorrecoes,
  calcularNotaFinal,
  calcularResultado,
  todosTitularesAvaliaram,
} from '../models/regrasBanca';
import type { Avaliacao } from '../models/Avaliacao';
import type { Banca } from '../models/Banca';
import type { MembroBanca } from '../models/MembroBanca';
import type { UsuarioLogado } from '../models/Usuario';

interface AvaliacaoBancaProps {
  usuario: UsuarioLogado;
}

interface Participacao {
  membro: MembroBanca;
  banca: Banca;
  titulo: string;
  avaliacao: Avaliacao | null;
}

interface FormAvaliacao {
  nota: string;
  parecer: string;
  exigeCorrecoes: string;
}

type ErrosAvaliacao = Partial<Record<keyof FormAvaliacao, string>>;

const formVazio: FormAvaliacao = { nota: '', parecer: '', exigeCorrecoes: 'nao' };

const papeis: Record<string, string> = {
  PRESIDENTE: 'Presidente',
  AVALIADOR: 'Avaliador',
  SUPLENTE: 'Suplente',
};

function adicionarDias(dataHora: string, dias: number): string {
  const data = new Date(dataHora);
  data.setDate(data.getDate() + dias);
  return data.toISOString().slice(0, 10);
}

export default function AvaliacaoBanca({ usuario }: AvaliacaoBancaProps) {
  const [participacoes, setParticipacoes] = useState<Participacao[]>([]);
  const [carregando, setCarregando] = useState<boolean>(true);
  const [salvando, setSalvando] = useState<boolean>(false);
  const [sucesso, setSucesso] = useState<string>('');
  const [erro, setErro] = useState<string>('');
  const [avaliando, setAvaliando] = useState<Participacao | null>(null);
  const [form, setForm] = useState<FormAvaliacao>(formVazio);
  const [erros, setErros] = useState<ErrosAvaliacao>({});

  async function carregar() {
    try {
      const professor = await professorService.buscarPorUsuario(usuario.id);
      if (!professor) {
        setErro('Cadastro de professor não encontrado.');
        return;
      }
      const membros = await membroBancaService.listarPorProfessor(professor.id);
      const [bancas, tccs, avaliacoes] = await Promise.all([
        bancaService.listar(),
        tccService.listar(),
        avaliacaoService.listarPorMembros(membros.map((m) => m.id)),
      ]);
      const lista: Participacao[] = [];
      for (const membro of membros) {
        const banca = bancas.find((b) => b.id === membro.bancaId);
        if (!banca) continue;
        lista.push({
          membro,
          banca,
          titulo: tccs.find((t) => t.id === banca.tccId)?.titulo ?? '-',
          avaliacao: avaliacoes.find((a) => a.membroBancaId === membro.id) ?? null,
        });
      }
      lista.sort((a, b) => a.banca.dataHoraInicio.localeCompare(b.banca.dataHoraInicio));
      setParticipacoes(lista);
    } catch {
      setErro('Não foi possível carregar as bancas.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, [usuario.id]);

  const colunas: Coluna<Participacao>[] = [
    { titulo: 'TCC', render: (p) => p.titulo },
    { titulo: 'Data', render: (p) => new Date(p.banca.dataHoraInicio).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) },
    { titulo: 'Papel', render: (p) => papeis[p.membro.papel] },
    { titulo: 'Banca', render: (p) => <Badge variant={corDoStatus(p.banca.status)}>{p.banca.status}</Badge> },
    {
      titulo: 'Minha avaliação',
      render: (p) =>
        p.avaliacao ? (
          <>
            <div>Nota {p.avaliacao.nota.toFixed(1)}{p.avaliacao.exigeCorrecoes && ' - pediu correções'}</div>
            <div className="small text-muted">{p.avaliacao.parecer}</div>
          </>
        ) : (
          '-'
        ),
    },
    {
      titulo: 'Resultado',
      render: (p) =>
        p.banca.resultado ? (
          <>
            <Badge variant={corDoStatus(p.banca.resultado)}>{p.banca.resultado}</Badge>
            <div className="small">Nota final {p.banca.notaFinal?.toFixed(2)}</div>
          </>
        ) : (
          '-'
        ),
    },
  ];

  function podeAvaliar(p: Participacao): boolean {
    return p.banca.status === 'CONFIRMADA' && p.membro.papel !== 'SUPLENTE' && !p.avaliacao;
  }

  function abrirAvaliacao(p: Participacao) {
    setSucesso('');
    setErro('');
    setForm(formVazio);
    setErros({});
    setAvaliando(p);
  }

  function handleChange(e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function finalizarSeCompleta(banca: Banca): Promise<boolean> {
    const membros = await membroBancaService.listarPorBanca(banca.id);
    const avaliacoes = await avaliacaoService.listarPorMembros(membros.map((m) => m.id));
    if (!todosTitularesAvaliaram(avaliacoes, membros)) return false;
    const notaFinal = calcularNotaFinal(avaliacoes, membros);
    const resultado = calcularResultado(notaFinal, algumTitularExigeCorrecoes(avaliacoes, membros));
    await bancaService.atualizar(banca.id, {
      status: 'REALIZADA',
      notaFinal,
      resultado,
      prazoCorrecoes: resultado === 'APROVADO_COM_RESSALVAS' ? adicionarDias(banca.dataHoraInicio, 30) : null,
    });
    await tccService.atualizar(banca.tccId, { status: resultado });
    return true;
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!avaliando) return;
    const novosErros: ErrosAvaliacao = {};
    const nota = Number(form.nota.replace(',', '.'));
    if (!form.nota.trim() || Number.isNaN(nota) || nota < 0 || nota > 10) {
      novosErros.nota = 'Informe uma nota de 0 a 10.';
    }
    if (!form.parecer.trim()) novosErros.parecer = 'Informe o parecer.';
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    setSalvando(true);
    try {
      await avaliacaoService.criar({
        membroBancaId: avaliando.membro.id,
        nota,
        parecer: form.parecer.trim(),
        exigeCorrecoes: form.exigeCorrecoes === 'sim',
        registradaEm: new Date().toISOString(),
      });
      const finalizada = await finalizarSeCompleta(avaliando.banca);
      await carregar();
      setAvaliando(null);
      setSucesso(
        finalizada
          ? 'Avaliação registrada. Todos os membros avaliaram e o resultado da banca foi calculado.'
          : 'Avaliação registrada. O resultado sai quando todos os membros titulares avaliarem.'
      );
    } catch {
      setErro('Não foi possível registrar a avaliação.');
      setAvaliando(null);
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) return <Spinner />;

  return (
    <div className="container">
      <h3 className="mb-3">Avaliar bancas</h3>
      {sucesso && <Alert variant="success">{sucesso}</Alert>}
      {erro && <Alert variant="danger">{erro}</Alert>}
      <Card>
        <p className="text-muted small">
          Apenas bancas confirmadas podem ser avaliadas. O suplente não avalia.
        </p>
        <Table
          columns={colunas}
          data={participacoes}
          getKey={(p) => p.membro.id}
          mensagemVazia="Você não participa de nenhuma banca."
          renderActions={(p) =>
            podeAvaliar(p) && (
              <Button size="sm" disabled={salvando} onClick={() => abrirAvaliacao(p)}>Avaliar</Button>
            )
          }
        />
      </Card>

      <Modal show={avaliando !== null} title={`Avaliar: ${avaliando?.titulo ?? ''}`} onClose={() => setAvaliando(null)}>
        <form onSubmit={salvar} noValidate>
          <Input label="Nota (0 a 10)" name="nota" type="number" value={form.nota} onChange={handleChange} error={erros.nota} />
          <TextArea label="Parecer" name="parecer" rows={4} value={form.parecer} onChange={handleChange} error={erros.parecer} />
          <Select
            label="Exige correções?"
            name="exigeCorrecoes"
            value={form.exigeCorrecoes}
            onChange={handleChange}
            options={[{ value: 'nao', label: 'Não' }, { value: 'sim', label: 'Sim' }]}
          />
          <Button type="submit" disabled={salvando}>Registrar avaliação</Button>
        </form>
      </Modal>
    </div>
  );
}
