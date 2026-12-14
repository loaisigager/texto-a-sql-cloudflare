'use client';

interface MetricsTabProps {
  sessionTokens: { total: number; count: number; cost: number };
  tokenInfo: { input: number; output: number; total: number; input_cost: number; output_cost: number } | null;
}

const LABELS = {
  resumenSesion: 'Resumen de Sesi\u00f3n',
  ultimaConsulta: '\u00daltima Consulta',
  infoCostos: 'Informaci\u00f3n de Costos',
  tamanioPrompt: 'tama\u00f1o del prompt',
};

export default function MetricsTab({ sessionTokens, tokenInfo }: MetricsTabProps) {
  return (
    <div className="section-gap" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div className="card-padding" style={{ backgroundColor: '#1e293b', borderRadius: '16px', border: '1px solid #7c3aed', padding: '24px' }}>
        <h2 className="card-title" style={{ fontSize: '18px', fontWeight: 600, color: 'white', marginBottom: '16px' }}>{LABELS.resumenSesion}</h2>
        <div className="stat-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
          <div className="stat-card-padding" style={{ backgroundColor: '#0f172a', padding: '16px', borderRadius: '8px' }}>
            <p className="stat-label" style={{ color: '#94a3b8', fontSize: '12px', marginBottom: '4px' }}>Total Tokens</p>
            <p className="stat-value" style={{ color: '#a78bfa', fontSize: '24px', fontWeight: 'bold' }}>{sessionTokens.total.toLocaleString()}</p>
          </div>
          <div className="stat-card-padding" style={{ backgroundColor: '#0f172a', padding: '16px', borderRadius: '8px' }}>
            <p className="stat-label" style={{ color: '#94a3b8', fontSize: '12px', marginBottom: '4px' }}>Consultas</p>
            <p className="stat-value" style={{ color: '#06b6d4', fontSize: '24px', fontWeight: 'bold' }}>{sessionTokens.count}</p>
          </div>
          <div className="stat-card-padding" style={{ backgroundColor: '#0f172a', padding: '16px', borderRadius: '8px' }}>
            <p className="stat-label" style={{ color: '#94a3b8', fontSize: '12px', marginBottom: '4px' }}>Costo Total</p>
            <p className="stat-value" style={{ color: '#4ade80', fontSize: '24px', fontWeight: 'bold' }}>${sessionTokens.cost.toFixed(6)}</p>
          </div>
          <div className="stat-card-padding" style={{ backgroundColor: '#0f172a', padding: '16px', borderRadius: '8px' }}>
            <p className="stat-label" style={{ color: '#94a3b8', fontSize: '12px', marginBottom: '4px' }}>Promedio por Consulta</p>
            <p className="stat-value" style={{ color: '#f59e0b', fontSize: '24px', fontWeight: 'bold' }}>
              {sessionTokens.count > 0 ? Math.round(sessionTokens.total / sessionTokens.count).toLocaleString() : 0}
            </p>
          </div>
        </div>
      </div>

      {tokenInfo ? (
        <div className="card-padding" style={{ backgroundColor: '#1e293b', borderRadius: '16px', border: '1px solid #334155', padding: '24px' }}>
          <h2 className="card-title" style={{ fontSize: '18px', fontWeight: 600, color: 'white', marginBottom: '16px' }}>{LABELS.ultimaConsulta}</h2>
          <div className="token-info-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
            <div className="stat-card-padding" style={{ backgroundColor: '#0f172a', padding: '12px', borderRadius: '8px', textAlign: 'center' }}>
              <p className="stat-label" style={{ color: '#94a3b8', fontSize: '11px' }}>Input Tokens</p>
              <p style={{ color: '#67e8f9', fontSize: '18px', fontWeight: 'bold' }}>{tokenInfo.input.toLocaleString()}</p>
            </div>
            <div className="stat-card-padding" style={{ backgroundColor: '#0f172a', padding: '12px', borderRadius: '8px', textAlign: 'center' }}>
              <p className="stat-label" style={{ color: '#94a3b8', fontSize: '11px' }}>Output Tokens</p>
              <p style={{ color: '#67e8f9', fontSize: '18px', fontWeight: 'bold' }}>{tokenInfo.output.toLocaleString()}</p>
            </div>
            <div className="stat-card-padding" style={{ backgroundColor: '#0f172a', padding: '12px', borderRadius: '8px', textAlign: 'center' }}>
              <p className="stat-label" style={{ color: '#94a3b8', fontSize: '11px' }}>Costo Input</p>
              <p style={{ color: '#fbbf24', fontSize: '18px', fontWeight: 'bold' }}>${tokenInfo.input_cost.toFixed(6)}</p>
            </div>
            <div className="stat-card-padding" style={{ backgroundColor: '#0f172a', padding: '12px', borderRadius: '8px', textAlign: 'center' }}>
              <p className="stat-label" style={{ color: '#94a3b8', fontSize: '11px' }}>Costo Output</p>
              <p style={{ color: '#fbbf24', fontSize: '18px', fontWeight: 'bold' }}>${tokenInfo.output_cost.toFixed(6)}</p>
            </div>
          </div>
        </div>
      ) : null}

      <div className="card-padding" style={{ backgroundColor: '#1e293b', borderRadius: '16px', border: '1px solid #334155', padding: '24px' }}>
        <h2 className="card-title" style={{ fontSize: '18px', fontWeight: 600, color: 'white', marginBottom: '16px' }}>{LABELS.infoCostos}</h2>
        <div className="cost-info-text" style={{ color: '#94a3b8', fontSize: '14px', lineHeight: '1.8' }}>
          <p><strong style={{ color: '#cbd5e1' }}>Modelo:</strong> llama-3.3-70b-instruct-fp8-fast</p>
          <p><strong style={{ color: '#cbd5e1' }}>Costo Input:</strong> $0.66 por 1M tokens</p>
          <p><strong style={{ color: '#cbd5e1' }}>Costo Output:</strong> $1.00 por 1M tokens</p>
          <p style={{ marginTop: '12px', color: '#64748b' }}>Los tokens se calculan por consulta. El sistema usa el esquema cacheado en KV para reducir el {LABELS.tamanioPrompt} y ahorrar tokens.</p>
        </div>
      </div>
    </div>
  );
}
