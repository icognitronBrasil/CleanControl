import React, { useEffect, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import { runDatabaseMigrations } from './lib/migrations';
import { useSettings } from './contexts/SettingsContext';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { PageLoader } from './components/ui/PageLoader';

// Lazy loaded Pages
const Dashboard = React.lazy(() => import('./pages/Dashboard'));
const Orcamentos = React.lazy(() => import('./pages/Orcamentos'));
const Agenda = React.lazy(() => import('./pages/Agenda'));
const Tapetes = React.lazy(() => import('./pages/Tapetes'));
const Clientes = React.lazy(() => import('./pages/Clientes'));
const Financeiro = React.lazy(() => import('./pages/Financeiro'));
const Relatorios = React.lazy(() => import('./pages/Relatorios'));
const Estoque = React.lazy(() => import('./pages/Estoque'));
const Equipe = React.lazy(() => import('./pages/Equipe'));
const Configs = React.lazy(() => import('./pages/Configuracoes'));
const Auditoria = React.lazy(() => import('./pages/Auditoria'));
const CRM = React.lazy(() => import('./pages/CRM'));
const Equipamentos = React.lazy(() => import('./pages/Equipamentos'));
const Frota = React.lazy(() => import('./pages/Frota'));
const Fornecedores = React.lazy(() => import('./pages/Fornecedores'));
const Ajuda = React.lazy(() => import('./pages/Ajuda'));

export default function App() {
  const { settings } = useSettings();

  useEffect(() => {
    document.documentElement.classList.add('dark');
    document.body.classList.add('dark');
    runDatabaseMigrations();
  }, []);

  useEffect(() => {
    const rootSize =
      settings.fontSize === 'small' ? '14px' : settings.fontSize === 'large' ? '18px' : '16px';
    document.documentElement.style.fontSize = rootSize;
  }, [settings.fontSize]);

  return (
    <AppLayout>
      <ErrorBoundary>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/orcamento" element={<Navigate to="/orcamentos" replace />} />
            <Route path="/orcamentos" element={<Orcamentos />} />
            <Route path="/agenda" element={<Agenda />} />
            <Route path="/tapetes" element={<Tapetes />} />
            <Route path="/clientes" element={<Clientes />} />
            <Route path="/financeiro" element={<Financeiro />} />
            <Route path="/relatorios" element={<Relatorios />} />
            <Route path="/estoque" element={<Estoque />} />
            <Route path="/equipe" element={<Equipe />} />
            <Route path="/configuracoes" element={<Configs />} />
            <Route path="/auditoria" element={<Auditoria />} />
            <Route path="/crm" element={<CRM />} />
            <Route path="/equipamentos" element={<Equipamentos />} />
            <Route path="/frota" element={<Frota />} />
            <Route path="/fornecedores" element={<Fornecedores />} />
            <Route path="/ajuda" element={<Ajuda />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </AppLayout>
  );
}
