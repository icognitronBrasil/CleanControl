import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from './Button';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center p-8 bg-white dark:bg-slate-800/80 backdrop-blur-md rounded-2xl border border-red-200 dark:border-red-900 shadow-sm max-w-lg mx-auto mt-12 text-center">
          <AlertTriangle className="w-12 h-12 text-red-500 mb-4" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Ops, algo deu errado!</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-6">
            Ocorreu um erro inesperado ao carregar este componente. Fique tranquilo, o resto do sistema continua funcionando.
          </p>
          <div className="p-3 bg-red-50 dark:bg-red-900/20 text-left rounded-lg w-full mb-6 overflow-x-auto text-xs text-red-800 dark:text-red-300 font-mono">
            {this.state.error?.message || 'Erro desconhecido'}
          </div>
          <Button 
            onClick={() => this.setState({ hasError: false, error: null })}
            className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900"
          >
            <RotateCcw size={16} /> Tentar Novamente
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
