import React, { useState, useEffect } from 'react';
import { fetchAndVerifyLicensedUser } from '../data/licensedUsers';

interface AuthGateProps {
  children: React.ReactNode;
}

const SESSION_KEY = 'cleancontrol_web_session';
const TRIAL_START_KEY = 'cleancontrol_trial_started_at';
const TRIAL_EMAIL_KEY = 'cleancontrol_trial_email';
const DEVICE_ID_KEY = 'cleancontrol_device_id';
const TRIAL_DAYS = 7;
const TRIAL_MS = TRIAL_DAYS * 24 * 60 * 60 * 1000;
const WEB3FORMS_ACCESS_KEY = '779daa8b-6536-4e51-a2b6-856ebfc38c2c';

function getOrCreateDeviceId(): string {
  let id = localStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    const rand = Math.random().toString(36).substring(2, 10).toUpperCase();
    id = `CC-${rand.slice(0, 4)}-${rand.slice(4, 8)}`;
    localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}

export const AuthGate: React.FC<AuthGateProps> = ({ children }) => {
  const [session, setSession] = useState<{
    email: string;
    companyName: string;
    mode: 'licensed' | 'trial';
    expiresAt?: string;
  } | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showTrialEmailPrompt, setShowTrialEmailPrompt] = useState(false);
  const [trialEmail, setTrialEmail] = useState('');
  const [trialError, setTrialError] = useState('');
  const [trialSubmitting, setTrialSubmitting] = useState(false);

  const trialStartedAt = Number(localStorage.getItem(TRIAL_START_KEY) || 0);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!trialStartedAt) return;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [trialStartedAt, session]);

  const remainingMs = trialStartedAt > 0 ? Math.max(0, TRIAL_MS - (nowMs - trialStartedAt)) : TRIAL_MS;
  const isTrialExpired = trialStartedAt > 0 && remainingMs <= 0;

  const formatCountdown = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${days}d ${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  };
  const countdownText = formatCountdown(remainingMs);

  if (session) {
    return (
      <>
        {session.mode === 'trial' && (
          <div className="fixed bottom-3 left-3 z-[90] px-3 py-1.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-200 text-[11px] font-black uppercase tracking-wider tabular-nums backdrop-blur-md pointer-events-none shadow-lg">
            Teste Grátis: {countdownText}
          </div>
        )}
        {children}
      </>
    );
  }

  const isFormValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && password.length >= 4;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;
    setError('');

    const deviceId = getOrCreateDeviceId();
    const res = await fetchAndVerifyLicensedUser(email, password, deviceId);
    if (!res.valid) {
      if (res.reason === 'expired') {
        setError('Licença expirou, entre em contato para renovação.');
      } else if (res.reason === 'wrong_device') {
        setError('Esta licença está vinculada a outro computador.');
      } else {
        setError('E-mail ou senha inválidos.');
      }
      return;
    }

    if (!res.user?.deviceId) {
      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          subject: `Vincular Máquina CleanControl: ${res.user!.email}`,
          from_name: 'CleanControl Licenças',
          email: res.user!.email,
          device_id: deviceId,
          mensagem: `Primeiro login de ${res.user!.companyName} (${res.user!.email}). ID da Máquina: ${deviceId}`,
        }),
      }).catch(() => {});
    }

    document.documentElement.requestFullscreen?.().catch(() => {});
    const data = {
      email: res.user!.email,
      companyName: res.user!.companyName,
      mode: 'licensed' as const,
      expiresAt: res.user!.expiresAt,
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
    localStorage.setItem('cleancontrol_desktop_license', JSON.stringify(data));
    localStorage.setItem('cleancontrol_operator_name', res.user!.companyName);
    setSession(data);
  };

  const enterTrialSession = (userEmail: string) => {
    document.documentElement.requestFullscreen?.().catch(() => {});
    const data = {
      email: userEmail,
      companyName: 'Empresa Teste (7 Dias)',
      mode: 'trial' as const,
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
    localStorage.setItem('cleancontrol_operator_name', data.companyName);
    setSession(data);
  };

  const handleStartTrial = () => {
    if (isTrialExpired) return;
    const savedEmail = localStorage.getItem(TRIAL_EMAIL_KEY) || '';
    setTrialEmail(savedEmail);
    setTrialError('');
    setShowTrialEmailPrompt(true);
  };

  const handleConfirmTrialEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (trialSubmitting) return;
    const clean = trialEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setTrialError('Informe um e-mail válido para liberar o teste gratuito.');
      return;
    }

    setTrialError('');
    setTrialSubmitting(true);

    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          subject: `Login gratuito CleanControl (7 dias): ${clean}`,
          from_name: 'CleanControl Web',
          email: clean,
          data_hora: new Date().toLocaleString('pt-BR'),
          mensagem: `Houve login gratuito do e-mail ${clean} em ${new Date().toLocaleString('pt-BR')}.`,
        }),
      });
      const result = await response.json();
      if (!result.success) {
        setTrialError(result.message || 'Erro ao enviar notificação.');
        setTrialSubmitting(false);
        return;
      }
    } catch {
      setTrialError('Erro de conexão ao validar acesso.');
      setTrialSubmitting(false);
      return;
    }

    if (!trialStartedAt) {
      localStorage.setItem(TRIAL_START_KEY, String(Date.now()));
    }
    localStorage.setItem(TRIAL_EMAIL_KEY, clean);
    setTrialSubmitting(false);
    setShowTrialEmailPrompt(false);
    enterTrialSession(clean);
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900/90 border border-white/10 rounded-3xl p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-black uppercase tracking-tight text-white">
            Clean<span className="text-orange-500">Control</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Acesse com sua conta de assinante ou teste grátis por 7 dias
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
              E-mail
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com.br"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-sm text-white focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
              Senha
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Sua senha"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-sm text-white focus:outline-none focus:border-orange-500"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200 font-semibold">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={!isFormValid}
            className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-black text-xs uppercase tracking-wider transition cursor-pointer disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed"
          >
            Entrar no Sistema
          </button>
        </form>

        <div className="relative flex items-center justify-center my-5">
          <div className="border-t border-white/10 w-full" />
          <span className="bg-slate-900 px-3 text-[10px] font-bold uppercase text-slate-500">ou</span>
          <div className="border-t border-white/10 w-full" />
        </div>

        <button
          type="button"
          onClick={handleStartTrial}
          disabled={isTrialExpired}
          className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider transition cursor-pointer disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed"
        >
          {isTrialExpired
            ? 'Período de Teste Encerrado (0d 00:00:00)'
            : trialStartedAt > 0
              ? `Continuar Teste Grátis (${countdownText})`
              : 'Testar Grátis por 7 Dias'}
        </button>

        {isTrialExpired && (
          <p className="text-[11px] text-amber-300 text-center mt-2 font-semibold">
            Realize o pagamento para receber seu e-mail e senha de acesso.
          </p>
        )}
      </div>

      {showTrialEmailPrompt && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-white/15 rounded-2xl p-6 shadow-2xl">
            <h2 className="text-base font-black uppercase text-white mb-1">
              Liberar Teste Grátis (7 Dias)
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              Informe um e-mail válido para liberar seu acesso gratuito por 7 dias.
            </p>
            <form onSubmit={handleConfirmTrialEmail} className="space-y-3">
              <input
                type="email"
                required
                autoFocus
                value={trialEmail}
                onChange={(e) => setTrialEmail(e.target.value)}
                placeholder="seu@email.com.br"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
              {trialError && (
                <p className="text-xs text-rose-300 font-semibold">{trialError}</p>
              )}
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowTrialEmailPrompt(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs uppercase cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={trialSubmitting}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {trialSubmitting ? 'Enviando...' : 'OK'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
