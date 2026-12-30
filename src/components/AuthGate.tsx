import React, { useState } from 'react';
import { verifyLicensedUser } from '../data/licensedUsers';

interface AuthGateProps {
  children: React.ReactNode;
}

const SESSION_KEY = 'cleancontrol_web_session';
const TRIAL_START_KEY = 'cleancontrol_trial_started_at';
const TRIAL_DAYS = 7;
const TRIAL_MS = TRIAL_DAYS * 24 * 60 * 60 * 1000;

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

  const trialStartedAt = Number(localStorage.getItem(TRIAL_START_KEY) || 0);
  const isTrialExpired = trialStartedAt > 0 && Date.now() - trialStartedAt > TRIAL_MS;
  const trialDaysLeft =
    trialStartedAt > 0 && !isTrialExpired
      ? Math.max(1, Math.ceil((TRIAL_MS - (Date.now() - trialStartedAt)) / (24 * 60 * 60 * 1000)))
      : TRIAL_DAYS;

  if (session) {
    return (
      <>
        {session.mode === 'trial' && (
          <div className="fixed bottom-3 left-3 z-[90] px-3 py-1.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-200 text-[11px] font-black uppercase tracking-wider backdrop-blur-md pointer-events-none shadow-lg">
            Teste Grátis: {trialDaysLeft} {trialDaysLeft === 1 ? 'dia restante' : 'dias restantes'}
          </div>
        )}
        {children}
      </>
    );
  }

  const isFormValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && password.length >= 4;

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;
    setError('');

    const res = verifyLicensedUser(email, password);
    if (!res.valid) {
      if (res.reason === 'expired') {
        setError('Seu contrato expirou. Entre em contato para renovar e continuar usando.');
      } else {
        setError('E-mail ou senha inválidos.');
      }
      return;
    }

    document.documentElement.requestFullscreen?.().catch(() => {});
    const data = {
      email: res.user!.email,
      companyName: res.user!.companyName,
      mode: 'licensed' as const,
      expiresAt: res.user!.expiresAt,
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
    localStorage.setItem('cleancontrol_operator_name', res.user!.companyName);
    setSession(data);
  };

  const handleStartTrial = () => {
    if (isTrialExpired) return;
    if (!trialStartedAt) {
      localStorage.setItem(TRIAL_START_KEY, String(Date.now()));
    }
    document.documentElement.requestFullscreen?.().catch(() => {});
    const data = {
      email: 'teste@cleancontrol.com.br',
      companyName: 'Empresa Teste (7 Dias)',
      mode: 'trial' as const,
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
    localStorage.setItem('cleancontrol_operator_name', data.companyName);
    setSession(data);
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
            ? 'Período de Teste Encerrado (0 dias restantes)'
            : trialStartedAt > 0
              ? `Continuar Teste Grátis (${trialDaysLeft} ${trialDaysLeft === 1 ? 'dia restante' : 'dias restantes'})`
              : 'Testar Grátis por 7 Dias'}
        </button>

        {isTrialExpired && (
          <p className="text-[11px] text-amber-300 text-center mt-2 font-semibold">
            Realize o pagamento para receber seu e-mail e senha de acesso.
          </p>
        )}
      </div>
    </div>
  );
};
