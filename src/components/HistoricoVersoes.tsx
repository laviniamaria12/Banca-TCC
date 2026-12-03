import type { ReactNode } from 'react';
import Badge, { corDoStatus } from './Badge';
import Table from './Table';
import type { Coluna } from './Table';
import { tiposArquivo } from '../models/ArquivoTcc';
import type { ArquivoTcc } from '../models/ArquivoTcc';

interface HistoricoVersoesProps {
  arquivos: ArquivoTcc[];
  renderActions?: (arquivo: ArquivoTcc) => ReactNode;
}

function formatarTamanho(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const colunas: Coluna<ArquivoTcc>[] = [
  { titulo: 'Versão', render: (a) => `v${a.versao}` },
  { titulo: 'Tipo', render: (a) => tiposArquivo[a.tipo] },
  { titulo: 'Arquivo', render: (a) => a.nomeOriginal },
  { titulo: 'Tamanho', render: (a) => formatarTamanho(a.tamanhoBytes) },
  { titulo: 'Enviado em', render: (a) => new Date(a.enviadoEm).toLocaleString('pt-BR') },
  { titulo: 'Status', render: (a) => <Badge variant={corDoStatus(a.status)}>{a.status}</Badge> },
  { titulo: 'Observação', render: (a) => a.observacao || '-' },
];

export default function HistoricoVersoes({ arquivos, renderActions }: HistoricoVersoesProps) {
  return (
    <Table
      columns={colunas}
      data={arquivos}
      getKey={(a) => a.id}
      renderActions={renderActions}
      mensagemVazia="Nenhuma versão enviada."
    />
  );
}
