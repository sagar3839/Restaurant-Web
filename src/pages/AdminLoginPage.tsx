import { useEffect, useState } from 'react';
import { KeyRound, Lock, Mail, ShieldCheck, UserCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function AdminLoginPage() {
  const { user, navigate, setAuthSession, apiFetch, showToast } = useStore();
  const [checking, setChecking] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);

  // Setup state
  const [fullName, setFullName] = useState('Spice Garden Owner');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Forgot password state
  const [forgotMode, setForgotMode] = useState(false);
  const [resetStep, setResetStep] = useState<'request' | 'confirm'>('request');
  const [resetEmail, setResetEmail] = useState('');
  const [demoCode, setDemoCode] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user?.role === 'admin') {
      navigate('/admin');
      return;
    }
    fetch('/api/admin/bootstrap-status')
      .then((r) => r.json())
      .then((data) => {
        setNeedsSetup(Boolean(data.needsSetup));
      })
      .catch(() => {})
      .finally(() => setChecking(false));
  }, [user, navigate]);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Owner password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/admin/setup', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not complete owner setup.');
      } else {
        setAuthSession(data.admin, data.token);
        showToast('Owner administrator account configured!');
        navigate('/admin');
      }
    } catch {
      setError('Network error completing owner setup.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid administrator credentials.');
      } else {
        setAuthSession(data.admin, data.token);
        showToast('Signed in to Spice Garden Admin Portal.');
        navigate('/admin');
      }
    } catch {
      setError('Network error signing in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = await apiFetch('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email: resetEmail, role: 'admin' }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Could not request reset.');
      return;
    }
    if (data.demoResetCode) setDemoCode(data.demoResetCode);
    setResetStep('confirm');
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = await apiFetch('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({
        email: resetEmail,
        role: 'admin',
        code: resetCode,
        newPassword,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Reset failed.');
      return;
    }
    showToast('Owner password updated. Please sign in.');
    setForgotMode(false);
    setResetStep('request');
    setEmail(resetEmail);
  };

  return (
    <div className="min-h-screen bg-[#141311] text-[#FAF6EE] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-[#1F1D1A] rounded-2xl border border-[#C89B3C]/30 p-7 sm:p-9 space-y-6 shadow-2xl">
        <div className="text-center space-y-1.5">
          <div className="w-12 h-12 rounded-full bg-[#C89B3C]/15 border border-[#C89B3C]/40 text-[#E2BA63] flex items-center justify-center mx-auto mb-3">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#E2BA63]">
            Spice Garden Management
          </p>
          <h1 className="font-display text-3xl font-bold">
            {needsSetup
              ? 'First-Run Owner Setup'
              : forgotMode
              ? 'Recover Admin Access'
              : 'Administrator Sign In'}
          </h1>
          <p className="text-xs text-[#FAF6EE]/65 leading-relaxed">
            {needsSetup
              ? 'Create the website owner’s administrator account. This setup locks permanently once claimed.'
              : 'Restricted to authorized Spice Garden owners and managers.'}
          </p>
        </div>

        {error && (
          <p className="text-xs text-red-200 bg-red-950/60 border border-red-500/40 rounded-lg px-3.5 py-2.5">
            {error}
          </p>
        )}

        {checking ? (
          <p className="text-center text-xs text-[#FAF6EE]/60 py-6">Checking owner configuration...</p>
        ) : needsSetup ? (
          <form onSubmit={handleSetup} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Owner Name</label>
              <div className="relative">
                <UserCheck className="w-4 h-4 text-[#E2BA63] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-lg bg-[#141311] border border-white/15 text-sm focus:outline-none focus:border-[#C89B3C]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Owner Admin Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#E2BA63] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@spicegarden.in"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-lg bg-[#141311] border border-white/15 text-sm focus:outline-none focus:border-[#C89B3C]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Admin Password (8+ chars)</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#E2BA63] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-lg bg-[#141311] border border-white/15 text-sm focus:outline-none focus:border-[#C89B3C]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Confirm Admin Password</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#E2BA63] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-lg bg-[#141311] border border-white/15 text-sm focus:outline-none focus:border-[#C89B3C]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-lg bg-[#C89B3C] hover:bg-[#E2BA63] text-[#141311] font-semibold text-sm cursor-pointer"
            >
              {submitting ? 'Configuring...' : 'Claim Owner Admin Account'}
            </button>
          </form>
        ) : !forgotMode ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Admin Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#E2BA63] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@spicegarden.in"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-lg bg-[#141311] border border-white/15 text-sm focus:outline-none focus:border-[#C89B3C]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Admin Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#E2BA63] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-lg bg-[#141311] border border-white/15 text-sm focus:outline-none focus:border-[#C89B3C]"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setForgotMode(true);
                  setError('');
                  setResetEmail(email);
                }}
                className="text-xs text-[#E2BA63] hover:underline cursor-pointer"
              >
                Forgot Password?
              </button>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-lg bg-[#C89B3C] hover:bg-[#E2BA63] text-[#141311] font-semibold text-sm cursor-pointer"
            >
              {submitting ? 'Authenticating...' : 'Login to Dashboard'}
            </button>
          </form>
        ) : resetStep === 'request' ? (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Admin Email</label>
              <input
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#141311] border border-white/15 text-sm focus:outline-none focus:border-[#C89B3C]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-lg bg-[#C89B3C] text-[#141311] font-semibold text-sm cursor-pointer"
            >
              Send Recovery Code
            </button>
            <button
              type="button"
              onClick={() => setForgotMode(false)}
              className="w-full py-2 text-xs text-[#FAF6EE]/70 hover:text-white cursor-pointer"
            >
              Back to Admin Login
            </button>
          </form>
        ) : (
          <form onSubmit={handleConfirmReset} className="space-y-4">
            {demoCode && (
              <div className="p-3 rounded-lg bg-[#141311] border border-[#C89B3C]/40 text-xs">
                Demo Verification Code: <strong className="font-mono text-[#E2BA63]">{demoCode}</strong>
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold mb-1.5">6-Digit Code</label>
              <input
                type="text"
                required
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#141311] border border-white/15 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">New Password (8+ chars)</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#141311] border border-white/15 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-lg bg-[#C89B3C] text-[#141311] font-semibold text-sm cursor-pointer"
            >
              Update Admin Password
            </button>
          </form>
        )}

        <div className="pt-4 border-t border-white/10 text-center">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-xs text-[#FAF6EE]/65 hover:text-[#E2BA63] cursor-pointer"
          >
            ← Return to Spice Garden Website
          </button>
        </div>
      </div>
    </div>
  );
}
