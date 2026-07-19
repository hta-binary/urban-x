import React from 'react';

interface Column {
  key: string;
  label: string;
  render?: (row: any) => React.ReactNode;
  className?: string;
}

interface DataTableProps {
  columns: Column[];
  rows: any[];
  emptyMessage?: string;
  rowKey: (row: any) => string;
  onRowClick?: (row: any) => void;
  actions?: (row: any) => React.ReactNode;
}

export default function DataTable({
  columns, rows, emptyMessage = 'No records yet.', rowKey, onRowClick, actions,
}: DataTableProps) {
  return (
    <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 uppercase text-[10px] tracking-widest font-mono">
              {columns.map(c => (
                <th key={c.key} className={`text-left px-4 py-3 font-semibold ${c.className ?? ''}`}>
                  {c.label}
                </th>
              ))}
              {actions && <th className="text-right px-4 py-3 font-semibold">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + (actions ? 1 : 0)}
                  className="text-center text-zinc-400 py-12 text-sm"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : rows.map(row => (
              <tr
                key={rowKey(row)}
                onClick={() => onRowClick?.(row)}
                className={`border-b border-zinc-100 last:border-0 ${onRowClick ? 'cursor-pointer hover:bg-zinc-50' : ''}`}
              >
                {columns.map(c => (
                  <td key={c.key} className={`px-4 py-3 text-zinc-800 ${c.className ?? ''}`}>
                    {c.render ? c.render(row) : (row as Record<string, any>)[c.key] ?? '—'}
                  </td>
                ))}
                {actions && (
                  <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                    {actions(row)}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
