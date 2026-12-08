import { useState } from 'react';
import { Lock, Mail, Phone, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function CustomerLoginPage() {
  const { navigate, setAuthSession, apiFetch, showToast } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Forgot password modal state
  const [forgotMode, setForgotMode] = useState(false);
  const [resetStep, setResetStep] = useState<'request' | 'confirm'>('request');
  const [resetEmail, setResetEmail] = useState('');
  const [demoCode, setDemoCode] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetMessage, setResetMessage] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, rememberMe }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid email or password.');
      } else {
        setAuthSession(data.user, data.token);
        showToast(`Welcome back, ${data.user.fullName}!`);
        navigate('/profile');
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
    setResetMessage('');
    const res = await apiFetch('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email: resetEmail, role: 'customer' }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Could not request reset.');
      return;
    }
    if (data.demoResetCode) {
      setDemoCode(data.demoResetCode);
    }
    setResetMessage(data.message);
    setResetStep('confirm');
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = await apiFetch('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({
        email: resetEmail,
        role: 'customer',
        code: resetCode,
        newPassword,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Reset failed.');
      return;
    }
    showToast('Password updated! Please sign in.');
    setForgotMode(false);
    setResetStep('request');
    setEmail(resetEmail);
  };

  return (
    <div className="min-h-[82vh] bg-[#FAF6EE] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#1C1A17]/10 shadow-sm p-7 sm:p-9 space-y-6">
        <div className="text-center">
          <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#9F7825] mb-1.5">
            Guest Account
          </p>
          <h1 className="font-display text-3xl font-bold text-[#1C1A17]">
            {forgotMode ? 'Reset Your Password' : 'Sign In to Spice Garden'}
          </h1>
          <p className="text-xs text-[#665E53] mt-1">
            {forgotMode
              ? 'Recover access to your customer orders and reservations.'
              : 'Access your order history, live tracking, and table bookings.'}
          </p>
        </div>

        {error && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
            {error}
          </p>
        )}

        {!forgotMode ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#1C1A17] mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#665E53] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1A17] mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#665E53] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 text-[#665E53] cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="accent-[#C89B3C]"
                />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => {
                  setForgotMode(true);
                  setError('');
                  setResetEmail(email);
                }}
                className="text-[#9F7825] font-semibold hover:underline cursor-pointer"
              >
                Forgot Password?
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-lg bg-[#141311] hover:bg-[#26231F] text-[#E2BA63] font-semibold text-sm cursor-pointer"
            >
              {submitting ? 'Signing In...' : 'Sign In'}
            </button>
          </form>
        ) : resetStep === 'request' ? (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#1C1A17] mb-1.5">Registered Email</label>
              <input
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-lg bg-[#141311] text-[#E2BA63] font-semibold text-sm cursor-pointer"
            >
              Send Verification Code
            </button>
            <button
              type="button"
              onClick={() => setForgotMode(false)}
              className="w-full py-2 text-xs text-[#665E53] hover:text-[#1C1A17] cursor-pointer"
            >
              Back to Sign In
            </button>
          </form>
        ) : (
          <form onSubmit={handleConfirmReset} className="space-y-4">
            {resetMessage && (
              <div className="p-3 rounded-lg bg-[#EFE8D8] text-xs text-[#1C1A17]">
                <p>{resetMessage}</p>
                {demoCode && (
                  <p className="mt-1 font-mono font-bold text-[#9F7825]">
                    Demo Verification Code: {demoCode}
                  </p>
                )}
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-[#1C1A17] mb-1.5">6-Digit Code</label>
              <input
                type="text"
                required
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value)}
                placeholder="123456"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm font-mono focus:outline-none focus:border-[#C89B3C]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C1A17] mb-1.5">New Password (8+ chars)</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-lg bg-[#141311] text-[#E2BA63] font-semibold text-sm cursor-pointer"
            >
              Update Password
            </button>
          </form>
        )}

        <div className="pt-4 border-t border-[#1C1A17]/10 text-center text-xs text-[#665E53]">
          New to Spice Garden?{' '}
          <button
            type="button"
            onClick={() => navigate('/register')}
            className="text-[#9F7825] font-semibold hover:underline cursor-pointer"
          >
            Create Customer Account
          </button>
        </div>
      </div>
    </div>
  );
}

export function CustomerRegisterPage() {
  const { navigate, setAuthSession, apiFetch, showToast } = useStore();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, phone, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not create account.');
      } else {
        setAuthSession(data.user, data.token);
        showToast('Account created! Welcome to Spice Garden.');
        navigate('/profile');
      }
    } catch {
      setError('Network error creating account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[82vh] bg-[#FAF6EE] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#1C1A17]/10 shadow-sm p-7 sm:p-9 space-y-6">
        <div className="text-center">
          <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#9F7825] mb-1.5">
            Join Spice Garden
          </p>
          <h1 className="font-display text-3xl font-bold text-[#1C1A17]">Create Customer Account</h1>
          <p className="text-xs text-[#665E53] mt-1">
            Save delivery addresses, track live orders, and manage table bookings.
          </p>
        </div>

        {error && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
            {error}
          </p>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#1C1A17] mb-1.5">Full Name</label>
            <div className="relative">
              <User className="w-4 h-4 text-[#665E53] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Meera Krishnan"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1A17] mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#665E53] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="meera@example.com"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1A17] mb-1.5">Phone Number</label>
            <div className="relative">
              <Phone className="w-4 h-4 text-[#665E53] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98450 12345"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1A17] mb-1.5">Password (8+ characters)</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#665E53] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1A17] mb-1.5">Confirm Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#665E53] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-lg bg-[#C89B3C] hover:bg-[#E2BA63] text-[#141311] font-semibold text-sm cursor-pointer"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="pt-4 border-t border-[#1C1A17]/10 text-center text-xs text-[#665E53]">
          Already registered?{' '}
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="text-[#9F7825] font-semibold hover:underline cursor-pointer"
          >
            Sign In
          </button>
        </div>
      </div>
    </div>
  );
}
