import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Ha ocurrido un error inesperado.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[var(--brand-tint)] p-6 text-[#171216]">
          <div className="w-full max-w-md border border-[var(--brand-tint-border)] bg-white p-8 shadow-sm">
            <p className="text-xs font-semibold text-[var(--brand-primary)]">
              Aviso de conexión
            </p>
            <h1 className="mt-2 font-editorial text-3xl font-medium">
              No se pudo completar la acción
            </h1>
            <p className="mt-3 text-xs leading-relaxed text-[#5C5158]">
              Se ha producido un problema al sincronizar con la nube. Puedes recargar la tienda para continuar.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 h-10 bg-[var(--brand-primary)] px-5 text-xs font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
            >
              Recargar página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
