import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[ErrorBoundary] Caught render error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div className="p-4 bg-rose-950/80 border border-rose-600 rounded-lg text-rose-200 text-xs m-4">
          <p className="font-bold mb-1">Ocorreu um erro ao renderizar o componente.</p>
          <p className="font-mono text-[11px] text-rose-300">{this.state.error?.message}</p>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            className="mt-2 px-2.5 py-1 bg-rose-800 hover:bg-rose-700 text-white rounded text-xs font-semibold"
          >
            Tentar novamente
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
