import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App.tsx';
import { AuthGate } from './components/AuthGate';
import { SettingsProvider } from './contexts/SettingsContext';
import { UIProvider } from './contexts/UIContext';
import * as Sentry from '@sentry/react';
import { initTelemetry, ErrorFallback } from './lib/telemetry';
import './index.css';

// Initialize Sentry Telemetry
initTelemetry();

// Suppress benign Vite WebSocket connection errors in the iframe and preview environment when HMR is disabled
if (typeof window !== 'undefined') {
 const isBenignViteError = (message: string) => {
 const msg = message.toLowerCase();
 return msg.includes('websocket') || 
 msg.includes('failed to connect') || 
 msg.includes('closed without opened') || 
 msg.includes('connection refused');
 };

 window.addEventListener('unhandledrejection', (event) => {
 const reason = event.reason;
 const message = reason?.message || (typeof reason === 'string' ? reason : '');
 if (isBenignViteError(message)) {
 event.preventDefault();
 event.stopPropagation();
 }
 });

 window.addEventListener('error', (event) => {
 const message = event.message || '';
 if (isBenignViteError(message)) {
 event.preventDefault();
 event.stopPropagation();
 }
 });
}


createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <SettingsProvider>
        <UIProvider>
          <AuthGate>
            <App />
          </AuthGate>
        </UIProvider>
      </SettingsProvider>
    </HashRouter>
  </StrictMode>,
);
