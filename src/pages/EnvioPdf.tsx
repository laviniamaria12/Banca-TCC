import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import Alert from '../components/Alert';
import Badge, { corDoStatus } from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import FileInput from '../components/FileInput';
import HistoricoVersoes from '../components/HistoricoVersoes';
import Select from '../components/Select';
import Spinner from '../components/Spinner';
import { alunoService } from '../services/alunoService';
import { arquivoService } from '../services/arquivoService';
import { tccService } from '../services/tccService';
import { tiposArquivo, validarArquivoPdf } from '../models/ArquivoTcc';
import type { ArquivoTcc, TipoArquivo } from '../models/ArquivoTcc';
import type { Tcc } from '../models/Tcc';
import type { UsuarioLogado } from '../models/Usuario';

interface EnvioPdfProps {
  usuario: UsuarioLogado;
}

const opcoesTipo = Object.entries(tiposArquivo).map(([value, label]) => ({ value, label }));

async function calcularHash(arquivo: File): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await arquivo.arrayBuffer());
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export default function EnvioPdf({ usuario }: EnvioPdfProps) {
  const [tcc, setTcc] = useState<Tcc | null>(null);
  const [arquivos, setArquivos] = useState<ArquivoTcc[]>([]);
  const [tipo, setTipo] = useState<TipoArquivo>('PRE_BANCA');
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [erroArquivo, setErroArquivo] = useState<string>('');
  const [chaveArquivo, setChaveArquivo] = useState<number>(0);
  const [carregando, setCarregando] = useState<boolean>(true);
  const [enviando, setEnviando] = useState<boolean>(false);
  const [sucesso, setSucesso] = useState<string>('');
  const [erro, setErro] = useState<string>('');

  useEffect(() => {
    async function carregar() {
      try {
        const aluno = await alunoService.buscarPorUsuario(usuario.id);
        if (!aluno) {
          setErro('Cadastro de aluno não encontrado.');
          return;
        }
        const tccs = await tccService.listarPorAluno(aluno.id);
        const tccAluno = tccs[0] ?? null;
        setTcc(tccAluno);
        if (tccAluno) setArquivos(await arquivoService.listarPorTcc(tccAluno.id));
      } catch {
        setErro('Não foi possível carregar os dados do TCC.');
      } finally {
        setCarregando(false);
      }
    }
    carregar();
  }, [usuario.id]);

  function handleArquivo(e: ChangeEvent<HTMLInputElement>) {
    const selecionado = e.target.files?.[0] ?? null;
    setArquivo(selecionado);
    setErroArquivo(selecionado ? validarArquivoPdf(selecionado) : '');
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!tcc) return;
    const mensagemErro = validarArquivoPdf(arquivo);
    setErroArquivo(mensagemErro);
    if (mensagemErro || !arquivo) return;
    setSucesso('');
    setErro('');
    setEnviando(true);
    try {
      const versao = arquivos.reduce((maior, a) => Math.max(maior, a.versao), 0) + 1;
      await arquivoService.criar({
        tccId: tcc.id,
        enviadoPor: usuario.id,
        tipo,
        versao,
        nomeOriginal: arquivo.name,
        caminhoStorage: '',
        mimeType: 'application/pdf',
        tamanhoBytes: arquivo.size,
        hashSha256: await calcularHash(arquivo),
        enviadoEm: new Date().toISOString(),
        status: 'PENDENTE',
        observacao: '',
      });
      setArquivos(await arquivoService.listarPorTcc(tcc.id));
      setArquivo(null);
      setChaveArquivo(chaveArquivo + 1);
      setSucesso(`Versão ${versao} enviada com sucesso. Aguarde a análise do orientador.`);
    } catch {
      setErro('Não foi possível enviar o arquivo.');
    } finally {
      setEnviando(false);
    }
  }

  if (carregando) return <Spinner />;

  return (
    <div className="container">
      <h3 className="mb-3">Enviar PDF</h3>
      {sucesso && <Alert variant="success">{sucesso}</Alert>}
      {erro && <Alert variant="danger">{erro}</Alert>}

      {!tcc && !erro && <Alert variant="warning">Cadastre seu TCC em "Meu TCC" antes de enviar o PDF.</Alert>}

      {tcc && (
        <>
          <div className="mb-4">
            <Card title="Nova versão">
              <p>
                {tcc.titulo} <Badge variant={corDoStatus(tcc.status)}>{tcc.status}</Badge>
              </p>
              <form onSubmit={handleSubmit} noValidate>
                <div className="row">
                  <div className="col-12 col-md-4">
                    <Select
                      label="Tipo"
                      name="tipo"
                      value={tipo}
                      onChange={(e) => setTipo(e.target.value as TipoArquivo)}
                      options={opcoesTipo}
                    />
                  </div>
                  <div className="col-12 col-md-8">
                    <FileInput
                      key={chaveArquivo}
                      label="Arquivo PDF (até 20 MB)"
                      name="arquivo"
                      accept="application/pdf"
                      onChange={handleArquivo}
                      error={erroArquivo}
                    />
                  </div>
                </div>
                <Button type="submit" disabled={enviando}>
                  {enviando && <span className="spinner-border spinner-border-sm me-2" />}
                  Enviar
                </Button>
              </form>
            </Card>
          </div>
          <Card title="Histórico de versões">
            <HistoricoVersoes arquivos={arquivos} />
          </Card>
        </>
      )}
    </div>
  );
}
