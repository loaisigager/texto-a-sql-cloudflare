'use client';

import { Component, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: { componentStack: string }) {
    // Log error to API
    fetch('/api/logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        level: 'error',
        source: 'frontend',
        message: error.message,
        stack_trace: error.stack,
        metadata: { componentStack: errorInfo.componentStack },
      }),
    }).catch(() => {}); // Silently fail if logging fails

    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh',
          background: 'linear-gradient(to bottom right, #0f172a, #1e293b, #0f172a)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '32px',
        }}>
          <div style={{
            backgroundColor: '#1e293b',
            borderRadius: '16px',
            border: '1px solid #ef4444',
            padding: '32px',
            maxWidth: '600px',
            width: '100%',
          }}>
            <h2 style={{ color: '#ef4444', fontSize: '20px', marginBottom: '16px' }}>
              ⚠️ Error en la aplicación
            </h2>
            <p style={{ color: '#cbd5e1', marginBottom: '16px' }}>
              Ha ocurrido un error inesperado.
            </p>
            <details style={{ marginBottom: '16px' }}>
              <summary style={{ color: '#94a3b8', cursor: 'pointer' }}>
                Ver detalles del error
              </summary>
              <pre style={{
                backgroundColor: '#0f172a',
                color: '#f87171',
                padding: '16px',
                borderRadius: '8px',
                overflow: 'auto',
                fontSize: '12px',
                marginTop: '8px',
              }}>
                {this.state.error?.message}
                {'\n\n'}
                {this.state.error?.stack}
              </pre>
            </details>
            <button
              onClick={() => this.setState({ hasError: false, error: null })}
              style={{
                padding: '12px 24px',
                backgroundColor: '#0891b2',
                color: 'white',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 500,
              }}
            >
              Reintentar
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
