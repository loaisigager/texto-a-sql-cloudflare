'use client';

interface SchemaTabProps {
  schema: string;
  onSchemaChange: (schema: string) => void;
  onSave: () => void;
  onLoadExample: () => void;
  isPending: boolean;
}

export default function SchemaTab({
  schema,
  onSchemaChange,
  onSave,
  onLoadExample,
  isPending,
}: SchemaTabProps) {
  return (
    <div className="card-padding" style={{ backgroundColor: '#1e293b', borderRadius: '16px', border: '1px solid #334155', padding: '24px' }}>
      <h2 className="card-title" style={{ fontSize: '18px', fontWeight: 600, color: 'white', marginBottom: '16px' }}>Configurar Esquema</h2>
      <div className="section-gap" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#cbd5e1', marginBottom: '8px' }}>User ID</label>
          <input
            type="text"
            value="database"
            readOnly
            style={{ width: '100%', padding: '12px', backgroundColor: '#334155', border: '1px solid #475569', borderRadius: '8px', color: 'white' }}
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#cbd5e1', marginBottom: '8px' }}>Esquema JSON</label>
          <textarea
            className="schema-textarea"
            value={schema}
            onChange={(e) => onSchemaChange(e.target.value)}
            rows={15}
            style={{ width: '100%', padding: '12px', backgroundColor: '#0f172a', border: '1px solid #475569', borderRadius: '8px', color: '#22d3ee', fontFamily: 'monospace', fontSize: '14px' }}
          />
        </div>
        <div className="btn-group" style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={onLoadExample}
            style={{ padding: '8px 16px', backgroundColor: '#475569', color: 'white', borderRadius: '8px', border: 'none', cursor: 'pointer' }}
          >
            Cargar Ejemplo
          </button>
          <button
            onClick={onSave}
            disabled={isPending}
            style={{ padding: '12px 24px', backgroundColor: '#0891b2', color: 'white', borderRadius: '8px', border: 'none', cursor: isPending ? 'not-allowed' : 'pointer', opacity: isPending ? 0.5 : 1 }}
          >
            {isPending ? 'Guardando...' : 'Guardar Esquema en KV'}
          </button>
        </div>
      </div>
    </div>
  );
}
