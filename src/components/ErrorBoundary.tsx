import React, { ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  public override state: State = {
    hasError: false,
    error: null,
    errorInfo: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
    this.setState({ errorInfo });
  }

  public override render() {
    if (this.state.hasError) {
      const { error, errorInfo } = this.state;
      return (
        <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center justify-center p-6 font-sans">
          <div className="w-full max-w-2xl bg-slate-800 border border-red-500/30 rounded-lg p-6 shadow-xl space-y-4">
            <div className="flex items-center space-x-3 text-red-500">
              <span className="text-2xl">⚠️</span>
              <h1 className="text-xl font-bold font-sans">Ocorreu um erro na aplicação</h1>
            </div>
            
            <p className="text-sm text-slate-400">
              Ocorreu um erro inesperado ao renderizar a interface. Abaixo estão os detalhes técnicos para depuração:
            </p>

            <div className="bg-slate-950 p-4 rounded border border-slate-700/50 font-mono text-xs overflow-auto max-h-60 text-red-400 space-y-2">
              <div className="font-semibold">{error?.name}: {error?.message}</div>
              {error?.stack && (
                <pre className="whitespace-pre-wrap opacity-80 mt-1">{error.stack}</pre>
              )}
            </div>

            {errorInfo && (
              <div className="bg-slate-950 p-4 rounded border border-slate-700/50 font-mono text-xs overflow-auto max-h-40 text-slate-400">
                <div className="font-semibold text-slate-300">Component Stack:</div>
                <pre className="whitespace-pre-wrap mt-1">{errorInfo.componentStack}</pre>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                id="btn_error_boundary_reload"
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 active:scale-95 text-white text-sm font-medium rounded transition duration-150 shadow-md cursor-pointer"
              >
                Recarregar Página
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
