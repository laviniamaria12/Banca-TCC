import { useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';
import Alert from '../components/Alert';
import Badge, { corDoStatus } from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import HistoricoVersoes from '../components/HistoricoVersoes';
import Modal from '../components/Modal';
import Spinner from '../components/Spinner';
import TextArea from '../components/TextArea';
import { alunoService } from '../services/alunoService';
import { arquivoService } from '../services/arquivoService';
import { professorService } from '../services/professorService';
import { tccService } from '../services/tccService';
import { usuarioService } from '../services/usuarioService';
import type { ArquivoTcc } from '../models/ArquivoTcc';
import type { Tcc } from '../models/Tcc';
import type { UsuarioLogado } from '../models/Usuario';

interface OrientacoesProps {
  usuario: UsuarioLogado;
}

interface TccOrientado {
  tcc: Tcc;
  nomeAluno: string;
  arquivos: ArquivoTcc[];
}

export default function Orientacoes({ usuario }: OrientacoesProps) {
  const [orientados, setOrientados] = useState<TccOrientado[]>([]);
  const [carregando, setCarregando] = useState<boolean>(true);
  const [salvando, setSalvando] = useState<boolean>(false);
  const [sucesso, setSucesso] = useState<string>('');
  const [erro, setErro] = useState<string>('');
  const [rejeitando, setRejeitando] = useState<ArquivoTcc | null>(null);
  const [observacao, setObservacao] = useState<string>('');
  const [erroObservacao, setErroObservacao] = useState<string>('');

  async function carregar() {
    try {
      const professor = await professorService.buscarPorUsuario(usuario.id);
      if (!professor) {
        setErro('Cadastro de professor não encontrado.');
        return;
      }
      const [tccs, alunos, usuarios] = await Promise.all([
        tccService.listarPorOrientador(professor.id),
        alunoService.listar(),
        usuarioService.listar(),
      ]);
      const lista = await Promise.all(
        tccs.map(async (tcc) => {
          const aluno = alunos.find((a) => a.id === tcc.alunoId);
          return {
            tcc,
            nomeAluno: usuarios.find((u) => u.id === aluno?.usuarioId)?.nome ?? '-',
            arquivos: await arquivoService.listarPorTcc(tcc.id),
          };
        })
      );
      setOrientados(lista);
    } catch {
      setErro('Não foi possível carregar as orientações.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, [usuario.id]);

  async function aprovar(arquivo: ArquivoTcc, tcc: Tcc) {
    setSucesso('');
    setErro('');
    setSalvando(true);
    try {
      await arquivoService.atualizar(arquivo.id, { status: 'APROVADO_ORIENTADOR' });
      const liberaBanca = arquivo.tipo === 'PRE_BANCA' && tcc.status === 'EM_ANDAMENTO';
      if (liberaBanca) await tccService.atualizar(tcc.id, { status: 'APTO_BANCA' });
      setSucesso(
        liberaBanca
          ? `Versão ${arquivo.versao} aprovada. O TCC agora está apto para banca.`
          : `Versão ${arquivo.versao} aprovada.`
      );
      await carregar();
    } catch {
      setErro('Não foi possível aprovar a versão.');
    } finally {
      setSalvando(false);
    }
  }

  function abrirRejeicao(arquivo: ArquivoTcc) {
    setSucesso('');
    setErro('');
    setObservacao('');
    setErroObservacao('');
    setRejeitando(arquivo);
  }

  async function rejeitar() {
    if (!rejeitando) return;
    if (!observacao.trim()) {
      setErroObservacao('Informe o motivo da rejeição.');
      return;
    }
    setSalvando(true);
    try {
      await arquivoService.atualizar(rejeitando.id, { status: 'REJEITADO', observacao: observacao.trim() });
      setSucesso(`Versão ${rejeitando.versao} rejeitada.`);
      setRejeitando(null);
      await carregar();
    } catch {
      setErro('Não foi possível rejeitar a versão.');
      setRejeitando(null);
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) return <Spinner />;

  return (
    <div className="container">
      <h3 className="mb-3">Orientações</h3>
      {sucesso && <Alert variant="success">{sucesso}</Alert>}
      {erro && <Alert variant="danger">{erro}</Alert>}
      {!erro && orientados.length === 0 && <Alert variant="info">Você não orienta nenhum TCC.</Alert>}

      {orientados.map(({ tcc, nomeAluno, arquivos }) => (
        <div className="mb-4" key={tcc.id}>
          <Card title={tcc.titulo}>
            <p>
              <strong>Aluno:</strong> {nomeAluno} <Badge variant={corDoStatus(tcc.status)}>{tcc.status}</Badge>
            </p>
            <HistoricoVersoes
              arquivos={arquivos}
              renderActions={(arquivo) =>
                arquivo.status === 'PENDENTE' && (
                  <div className="d-flex justify-content-end gap-2">
                    <Button size="sm" variant="success" disabled={salvando} onClick={() => aprovar(arquivo, tcc)}>Aprovar</Button>
                    <Button size="sm" variant="outline-danger" disabled={salvando} onClick={() => abrirRejeicao(arquivo)}>Rejeitar</Button>
                  </div>
                )
              }
            />
          </Card>
        </div>
      ))}

      <Modal
        show={rejeitando !== null}
        title={`Rejeitar versão ${rejeitando?.versao ?? ''}`}
        onClose={() => setRejeitando(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setRejeitando(null)}>Cancelar</Button>
            <Button variant="danger" onClick={rejeitar} disabled={salvando}>Rejeitar</Button>
          </>
        }
      >
        <TextArea
          label="Motivo da rejeição"
          name="observacao"
          value={observacao}
          onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setObservacao(e.target.value)}
          error={erroObservacao}
        />
      </Modal>
    </div>
  );
}
