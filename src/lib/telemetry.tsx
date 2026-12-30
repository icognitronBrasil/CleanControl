import * as Sentry from "@sentry/react";

/**
 * Inicializa a telemetria e o monitoramento de erros em Produção.
 * Requer que a variável de ambiente VITE_SENTRY_DSN seja definida.
 */
export function initTelemetry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN;

  if (!dsn) {
    console.warn("Telemetria não inicializada: VITE_SENTRY_DSN não encontrado no .env.");
    return;
  }

  Sentry.init({
    dsn: dsn,
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.replayIntegration({
        maskAllText: false,
        blockAllMedia: false,
      }),
    ],
    // Tracing
    tracesSampleRate: 1.0, //  Capture 100% of the transactions
    // Set 'tracePropagationTargets' to control for which URLs distributed tracing should be enabled
    tracePropagationTargets: ["localhost", /^https:\/\/yourserver\.io\/api/],
    // Session Replay
    replaysSessionSampleRate: 0.1, // This sets the sample rate at 10%. You may want to change it to 100% while in development and then sample at a lower rate in production.
    replaysOnErrorSampleRate: 1.0, // If you're not already sampling the entire session, change the sample rate to 100% when sampling sessions where errors occur.
  });

  console.info("Telemetria do Sentry inicializada com sucesso.");
}

/**
 * Função de fallback genérica para exibição amigável de tela branca da morte.
 */
export const ErrorFallback = ({ error, resetErrorBoundary }: { error: Error, resetErrorBoundary: () => void }) => {
  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="bg-slate-800 rounded-2xl p-8 max-w-lg w-full text-center border border-red-500/30">
        <div className="w-16 h-16 bg-red-500/20 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-white mb-4">Ops! Algo deu errado.</h1>
        <p className="text-slate-500 dark:text-slate-400 mb-6 text-sm">
          A aplicação encontrou um erro inesperado. Nossa equipe técnica já foi notificada silenciosamente.
        </p>
        <div className="bg-slate-900 rounded p-4 mb-6 text-left overflow-auto max-h-32">
          <p className="text-red-400 font-mono text-xs">{error.message}</p>
        </div>
        <button
          onClick={resetErrorBoundary}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-xl transition-colors w-full"
        >
          Tentar Novamente
        </button>
      </div>
    </div>
  );
};
