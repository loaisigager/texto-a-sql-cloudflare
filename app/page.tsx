'use client';

import { useState, Suspense, useEffect, useTransition, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';

const defaultSchema = {
  tables: [
    { name: "categorias", columns: [
      { name: "id", type: "integer" },
      { name: "nombre", type: "varchar" },
      { name: "created_at", type: "datetime" },
      { name: "updated_at", type: "datetime" }
    ]},
    { name: "products", columns: [
      { name: "id", type: "integer" },
      { name: "producto_id", type: "integer" },
      { name: "nombre", type: "varchar" },
      { name: "descripcion", type: "text" },
      { name: "precio_por_libraventa", type: "numeric" },
      { name: "tipo", type: "varchar" },
      { name: "categoria_id", type: "integer" },
      { name: "tipo_producto", type: "text" },
      { name: "created_at", type: "datetime" },
      { name: "updated_at", type: "datetime" }
    ]},
    { name: "customers", columns: [
      { name: "id", type: "integer" },
      { name: "nombre", type: "varchar" },
      { name: "direccion", type: "varchar" },
      { name: "telefono", type: "varchar" },
      { name: "created_at", type: "datetime" },
      { name: "updated_at", type: "datetime" }
    ]},
    { name: "ventas", columns: [
      { name: "id", type: "integer" },
      { name: "fecha", type: "date" },
      { name: "total", type: "numeric" },
      { name: "created_at", type: "datetime" },
      { name: "updated_at", type: "datetime" },
      { name: "customer_id", type: "integer" },
      { name: "payment_method", type: "varchar" },
      { name: "subtotal", type: "numeric" },
      { name: "tax_iva", type: "numeric" },
      { name: "tax_luxury", type: "numeric" },
      { name: "tax_municipality", type: "numeric" },
      { name: "tax_total", type: "numeric" },
      { name: "total_with_tax", type: "numeric" }
    ]},
    { name: "inventories", columns: [
      { name: "id", type: "integer" },
      { name: "producto_id", type: "integer" },
      { name: "categoria_id", type: "integer" },
      { name: "proveedores", type: "varchar" },
      { name: "factura_compra", type: "varchar" },
      { name: "fecha_compra", type: "date" },
      { name: "costo_compra", type: "numeric" },
      { name: "cantidad_libras", type: "numeric" },
      { name: "cantidad_paquetes", type: "numeric" },
      { name: "cantidad_unidades", type: "numeric" },
      { name: "peso_por_paquete", type: "numeric" },
      { name: "precio_por_paquete", type: "numeric" },
      { name: "precio_por_libra", type: "numeric" },
      { name: "existencia", type: "numeric" },
      { name: "created_at", type: "datetime" },
      { name: "updated_at", type: "datetime" }
    ]},
    { name: "detalle_venta", columns: [
      { name: "id", type: "integer" },
      { name: "venta_id", type: "integer" },
      { name: "producto_id", type: "integer" },
      { name: "cantidad", type: "numeric" },
      { name: "precio_unitario", type: "numeric" },
      { name: "pago", type: "text" },
      { name: "created_at", type: "datetime" },
      { name: "updated_at", type: "datetime" },
      { name: "descuento", type: "numeric" },
      { name: "motivo_descuento", type: "varchar" },
      { name: "inventory_id", type: "integer" }
    ]}
  ]
};

const SESSION_STORAGE_KEY = 'ai_session:v1';

function getSessionId(): string {
  try {
    if (typeof window !== 'undefined') {
      let sid = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (!sid) {
        sid = crypto.randomUUID();
        sessionStorage.setItem(SESSION_STORAGE_KEY, sid);
      }
      return sid;
    }
  } catch {
    // sessionStorage may fail in incognito/private mode
  }
  return 'default';
}

function LoadingFallback() {
  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: '#06b6d4', fontSize: '18px' }}>Cargando...</div>
    </div>
  );
}

const SchemaTab = dynamic(() => import('./components/SchemaTab'), { ssr: false, loading: () => <LoadingFallback /> });
const ResultsTab = dynamic(() => import('./components/ResultsTab'), { ssr: false, loading: () => <LoadingFallback /> });
const MetricsTab = dynamic(() => import('./components/MetricsTab'), { ssr: false, loading: () => <LoadingFallback /> });

function MainContent() {
  const [schema, setSchema] = useState(() => JSON.stringify(defaultSchema, null, 2));
  const [question, setQuestion] = useState('');
  const [sqlQuery, setSqlQuery] = useState('');
  const [results, setResults] = useState<Record<string, unknown>[] | null>(null);
  const [tokenInfo, setTokenInfo] = useState<{ input: number; output: number; total: number; input_cost: number; output_cost: number } | null>(null);
  const [sessionTokens, setSessionTokens] = useState({ total: 0, count: 0, cost: 0 });
  const [userId] = useState('database');
  const [sessionId] = useState(getSessionId);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [activeTab, setActiveTab] = useState<'schema' | 'query' | 'results' | 'metrics'>('query');
  const [isRequesting, setIsRequesting] = useState(false);
  const messageTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const initSchema = async () => {
      try {
        await fetch(`/api/save-schema?user_id=${userId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(defaultSchema)
        });
      } catch {}
    };
    initSchema();
  }, [userId]);

  const showMessage = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    if (messageTimerRef.current) {
      clearTimeout(messageTimerRef.current);
      messageTimerRef.current = null;
    }
    setMessage({ text, type });
    if (type === 'success') {
      messageTimerRef.current = setTimeout(() => setMessage(null), 4000);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (messageTimerRef.current) {
        clearTimeout(messageTimerRef.current);
      }
    };
  }, []);

  const handleSaveSchema = useCallback(async () => {
    try {
      startTransition(async () => {
        const res = await fetch(`/api/save-schema?user_id=${userId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: schema
        });
        const data = (await res.json()) as { error?: string };
        if (data.error) showMessage(data.error, 'error');
        else showMessage('Esquema guardado correctamente!', 'success');
      });
    } catch (error) {
      showMessage(`Error: ${error}`, 'error');
    }
  }, [schema, userId, showMessage]);

  const handleQuery = useCallback(async () => {
    if (!question.trim() || isRequesting) {
      if (!question.trim()) showMessage('Escribe una pregunta', 'error');
      return;
    }
    setIsRequesting(true);
    try {
      startTransition(async () => {
        const res = await fetch(`/api/query?user_id=${userId}&session_id=${sessionId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question })
        });
        const data = (await res.json()) as {
          error?: string;
          sql?: string;
          results?: Record<string, unknown>[];
          tokens?: { input: number; output: number; total: number; input_cost: number; output_cost: number };
        };
        if (data.error) {
          showMessage(data.error, 'error');
          setSqlQuery('');
          setResults(null);
          setTokenInfo(null);
        } else {
          setSqlQuery(data.sql || '');
          setResults(data.results || null);
          setTokenInfo(data.tokens || null);
          if (data.tokens) {
            setSessionTokens(prev => ({
              total: prev.total + data.tokens!.total,
              count: prev.count + 1,
              cost: prev.cost + data.tokens!.input_cost + data.tokens!.output_cost
            }));
          }
          setActiveTab('results');
        }
      });
    } catch (error) {
      showMessage(`Error: ${error}`, 'error');
    } finally {
      setIsRequesting(false);
    }
  }, [question, userId, sessionId, isRequesting, showMessage]);

  const handleLoadExample = useCallback(() => {
    setSchema(JSON.stringify(defaultSchema, null, 2));
  }, []);

  return (
    <div className="page-padding" style={{ minHeight: '100vh', background: 'linear-gradient(to bottom right, #0f172a, #1e293b, #0f172a)', padding: '32px 24px' }}>
      {/* Header */}
      <header className="header-padding" style={{ backgroundColor: 'rgba(15, 23, 42, 0.8)', borderBottom: '1px solid #334155', padding: '16px 0', position: 'sticky', top: 0, zIndex: 50 }}>
        <div className="header-container" style={{ maxWidth: '80rem', margin: '0 auto', padding: '0 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div className="header-icon" style={{ width: '40px', height: '40px', background: 'linear-gradient(to bottom right, #06b6d4, #2563eb)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ color: 'white', fontSize: '20px' }}>⚡</span>
              </div>
              <div>
                <h1 className="header-title" style={{ fontSize: '20px', fontWeight: 'bold', color: 'white' }}>AI SQL Query Builder</h1>
                <p className="header-subtitle" style={{ fontSize: '12px', color: '#94a3b8' }}>Cloudflare Workers + D1 + AI</p>
              </div>
            </div>
            <div className="header-status" style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '12px', color: '#94a3b8' }}>
              {sessionTokens.count > 0 ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: '#4c1d95', padding: '4px 12px', borderRadius: '9999px' }}>
                  <span style={{ color: '#c4b5fd' }}>{sessionTokens.total.toLocaleString()} tokens</span>
                  <span style={{ color: '#a78bfa' }}>|</span>
                  <span style={{ color: '#4ade80' }}>${sessionTokens.cost.toFixed(6)}</span>
                </div>
              ) : null}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ width: '8px', height: '8px', backgroundColor: '#22c55e', borderRadius: '50%' }}></span>
                <span>Worker Activo</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Message */}
      {message ? (
        <div className="message-toast" style={{ position: 'fixed', top: '80px', right: '24px', zIndex: 50, padding: '12px 24px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.3)', backgroundColor: message.type === 'error' ? '#ef4444' : '#22c55e', display: 'flex', alignItems: 'center', gap: '12px', maxWidth: '500px' }}>
          <p style={{ color: 'white', fontWeight: 500, margin: 0, flex: 1, wordBreak: 'break-word' }}>{message.text}</p>
          {message.type === 'error' ? (
            <button
              onClick={() => setMessage(null)}
              style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', fontSize: '18px', padding: '0 4px' }}
            >
              ✕
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Tabs */}
      <div className="tabs-desktop" style={{ display: 'flex', gap: '8px', marginBottom: '24px', marginTop: '32px' }}>
        {(['schema', 'query', 'results', 'metrics'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            disabled={tab === 'results' && !results}
            style={{
              padding: '12px 24px',
              borderRadius: '8px',
              fontWeight: 500,
              backgroundColor: activeTab === tab ? '#0891b2' : '#334155',
              color: activeTab === tab ? 'white' : '#cbd5e1',
              border: 'none',
              cursor: tab === 'results' && !results ? 'not-allowed' : 'pointer',
              opacity: tab === 'results' && !results ? 0.5 : 1
            }}
          >
            {tab === 'schema' ? 'Schema' : tab === 'query' ? 'Consulta' : tab === 'results' ? `Resultados ${results ? `(${results.length})` : ''}` : 'Tokens'}
          </button>
        ))}
      </div>

      {/* Mobile Dropdown */}
      <div className="tabs-mobile" style={{ marginBottom: '24px', marginTop: '32px' }}>
        <select
          value={activeTab}
          onChange={(e) => setActiveTab(e.target.value as typeof activeTab)}
          className="mobile-select"
          style={{
            width: '100%',
            padding: '10px 14px',
            backgroundColor: '#334155',
            border: '1px solid #475569',
            borderRadius: '8px',
            color: 'white',
            fontSize: '14px',
            appearance: 'none',
            backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%2394a3b8' d='M6 8L1 3h10z'/%3E%3C/svg%3E\")",
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'right 12px center'
          }}
        >
          <option value="schema">Schema</option>
          <option value="query">Consulta</option>
          <option value="results" disabled={!results}>{results ? `Resultados (${results.length})` : 'Resultados'}</option>
          <option value="metrics">Tokens</option>
        </select>
      </div>

      {/* Content */}
      {activeTab === 'schema' ? (
        <SchemaTab
          schema={schema}
          onSchemaChange={setSchema}
          onSave={handleSaveSchema}
          onLoadExample={handleLoadExample}
          isPending={isPending}
        />
      ) : activeTab === 'query' ? (
        <div className="content-padding card-padding" style={{ backgroundColor: '#1e293b', borderRadius: '16px', border: '1px solid #334155', padding: '24px' }}>
          <h2 className="card-title" style={{ fontSize: '18px', fontWeight: 600, color: 'white', marginBottom: '16px' }}>Escribe tu Pregunta</h2>
          <div className="section-gap" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <textarea
              className="query-textarea"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              rows={6}
              placeholder="Ej: Dame los primeros 5 usuarios"
              style={{ width: '100%', padding: '12px', backgroundColor: '#334155', border: '1px solid #475569', borderRadius: '8px', color: 'white', fontSize: '18px' }}
            />
            <div className="example-chips" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {["Dame los primeros 5 usuarios", "Cuántos productos hay", "Total de ventas por cliente"].map((q, i) => (
                <button
                  key={i}
                  onClick={() => setQuestion(q)}
                  style={{ padding: '6px 12px', backgroundColor: '#475569', color: '#e2e8f0', borderRadius: '9999px', border: 'none', fontSize: '14px', cursor: 'pointer' }}
                >
                  {q}
                </button>
              ))}
            </div>
            <button
              className="submit-btn"
              onClick={handleQuery}
              disabled={isRequesting || !question.trim()}
              style={{ width: '100%', padding: '16px', background: 'linear-gradient(to right, #9333ea, #ec4899)', color: 'white', fontWeight: 600, borderRadius: '8px', border: 'none', cursor: isRequesting || !question.trim() ? 'not-allowed' : 'pointer', opacity: isRequesting || !question.trim() ? 0.5 : 1 }}
            >
              {isPending ? 'Procesando con AI...' : 'Generar SQL y Ejecutar'}
            </button>
          </div>
        </div>
      ) : activeTab === 'results' && results ? (
        <ResultsTab
          sqlQuery={sqlQuery}
          results={results}
          tokenInfo={tokenInfo}
          sessionTokens={sessionTokens}
        />
      ) : activeTab === 'results' ? null : (
        <MetricsTab
          sessionTokens={sessionTokens}
          tokenInfo={tokenInfo}
        />
      )}

      <footer style={{ borderTop: '1px solid #334155', marginTop: '48px', padding: '24px 0', textAlign: 'center', color: '#94a3b8', fontSize: '14px' }}>
        <p className="footer-text" style={{ margin: 0 }}>Worker IA D1 KV - Cloudflare Workers + Next.js 16</p>
      </footer>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <MainContent />
    </Suspense>
  );
}
