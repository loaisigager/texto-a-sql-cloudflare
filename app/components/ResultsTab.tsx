'use client';

import { memo } from 'react';

interface ResultsTabProps {
  sqlQuery: string;
  results: Record<string, unknown>[];
  tokenInfo: { input: number; output: number; total: number; input_cost: number; output_cost: number } | null;
  sessionTokens: { total: number; count: number; cost: number };
}

const LABELS = {
  sesion: 'Sesi\u00f3n',
};

const TableRow = memo(function TableRow({ row }: { row: Record<string, unknown> }) {
  return (
    <tr style={{ borderBottom: '1px solid rgba(51, 65, 85, 0.5)', contentVisibility: 'auto', containIntrinsicSize: '0 40px' }}>
      {Object.values(row).map((cell, cellIndex) => (
        <td className="table-cell" key={cellIndex} style={{ padding: '12px', color: '#cbd5e1' }}>
          {cell === null ? <span style={{ color: '#64748b', fontStyle: 'italic' }}>NULL</span> : String(cell)}
        </td>
      ))}
    </tr>
  );
});

export default function ResultsTab({ sqlQuery, results, tokenInfo, sessionTokens }: ResultsTabProps) {
  const columns = results.length > 0 ? Object.keys(results[0]) : [];

  return (
    <div className="section-gap" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {tokenInfo && (
        <div className="card-padding" style={{ backgroundColor: '#1e293b', borderRadius: '16px', border: '1px solid #7c3aed', padding: '16px 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ color: '#a78bfa', fontWeight: 600 }}>Tokens esta consulta:</span>
              <span style={{ backgroundColor: '#4c1d95', color: '#c4b5fd', padding: '4px 12px', borderRadius: '9999px', fontSize: '14px' }}>
                {tokenInfo.total.toLocaleString()} tokens
              </span>
            </div>
            <div style={{ display: 'flex', gap: '16px', fontSize: '14px', color: '#94a3b8', flexWrap: 'wrap' }}>
              <span>Input: <strong style={{ color: '#67e8f9' }}>{tokenInfo.input.toLocaleString()}</strong></span>
              <span>Output: <strong style={{ color: '#67e8f9' }}>{tokenInfo.output.toLocaleString()}</strong></span>
              <span>Costo: <strong style={{ color: '#4ade80' }}>${(tokenInfo.input_cost + tokenInfo.output_cost).toFixed(6)}</strong></span>
            </div>
          </div>
          {sessionTokens.count > 1 && (
            <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid #334155', fontSize: '13px', color: '#64748b' }}>
              {LABELS.sesion}: {sessionTokens.total.toLocaleString()} tokens en {sessionTokens.count} consultas | Costo total: ${sessionTokens.cost.toFixed(6)}
            </div>
          )}
        </div>
      )}

      <div className="card-padding" style={{ backgroundColor: '#1e293b', borderRadius: '16px', border: '1px solid #334155', padding: '24px' }}>
        <h2 className="card-title" style={{ fontSize: '18px', fontWeight: 600, color: 'white', marginBottom: '16px' }}>SQL Generado</h2>
        <pre className="schema-textarea" style={{ backgroundColor: '#0f172a', color: '#fde047', fontFamily: 'monospace', fontSize: '14px', padding: '16px', borderRadius: '8px', overflow: 'auto' }}>
          {sqlQuery}
        </pre>
      </div>

      <div className="card-padding" style={{ backgroundColor: '#1e293b', borderRadius: '16px', border: '1px solid #334155', padding: '24px' }}>
        <h2 className="card-title" style={{ fontSize: '18px', fontWeight: 600, color: 'white', marginBottom: '16px' }}>Resultados ({results.length} filas)</h2>
        {results.length > 0 ? (
          <div className="table-wrapper" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #334155' }}>
                  {columns.map((key) => (
                    <th className="table-header" key={key} style={{ textAlign: 'left', fontSize: '14px', fontWeight: 600, color: '#cbd5e1', padding: '12px', backgroundColor: 'rgba(51, 65, 85, 0.5)', whiteSpace: 'nowrap' }}>{key}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {results.map((row, rowIndex) => (
                  <TableRow key={rowIndex} row={row} />
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p style={{ color: '#64748b' }}>No se encontraron resultados</p>
        )}
      </div>
    </div>
  );
}
