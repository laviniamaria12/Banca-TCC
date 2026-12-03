export type TipoArquivo = 'PRE_BANCA' | 'VERSAO_CORRIGIDA' | 'VERSAO_FINAL';
export type StatusArquivo = 'PENDENTE' | 'APROVADO_ORIENTADOR' | 'REJEITADO' | 'PUBLICADO';

export interface ArquivoTcc {
  id: number;
  tccId: number;
  enviadoPor: number;
  tipo: TipoArquivo;
  versao: number;
  nomeOriginal: string;
  caminhoStorage: string;
  mimeType: string;
  tamanhoBytes: number;
  hashSha256: string;
  enviadoEm: string;
  status: StatusArquivo;
  observacao: string;
}

export type NovoArquivoTcc = Omit<ArquivoTcc, 'id'>;

export const TAMANHO_MAXIMO_PDF = 20 * 1024 * 1024;

export const tiposArquivo: Record<TipoArquivo, string> = {
  PRE_BANCA: 'Pré-banca',
  VERSAO_CORRIGIDA: 'Versão corrigida',
  VERSAO_FINAL: 'Versão final',
};

export function validarArquivoPdf(arquivo: File | null): string {
  if (!arquivo) return 'Selecione um arquivo PDF.';
  const ehPdf = arquivo.type === 'application/pdf' || arquivo.name.toLowerCase().endsWith('.pdf');
  if (!ehPdf) return 'O arquivo deve estar no formato PDF.';
  if (arquivo.size > TAMANHO_MAXIMO_PDF) return 'O arquivo deve ter no máximo 20 MB.';
  return '';
}
