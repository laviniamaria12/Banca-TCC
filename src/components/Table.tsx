import type { ReactNode } from 'react';

export interface Coluna<T> {
  titulo: string;
  render: (item: T) => ReactNode;
}

interface TableProps<T> {
  columns: Coluna<T>[];
  data: T[];
  getKey: (item: T) => string | number;
  renderActions?: (item: T) => ReactNode;
  mensagemVazia?: string;
}

export default function Table<T>({ columns, data, getKey, renderActions, mensagemVazia = 'Nenhum registro encontrado.' }: TableProps<T>) {
  const totalColunas = columns.length + (renderActions ? 1 : 0);

  return (
    <div className="table-responsive">
      <table className="table table-hover align-middle">
        <thead>
          <tr>
            {columns.map((coluna) => (
              <th key={coluna.titulo}>{coluna.titulo}</th>
            ))}
            {renderActions && <th className="text-end">Ações</th>}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 && (
            <tr>
              <td colSpan={totalColunas} className="text-center text-muted">{mensagemVazia}</td>
            </tr>
          )}
          {data.map((item) => (
            <tr key={getKey(item)}>
              {columns.map((coluna) => (
                <td key={coluna.titulo}>{coluna.render(item)}</td>
              ))}
              {renderActions && <td className="text-end">{renderActions(item)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
