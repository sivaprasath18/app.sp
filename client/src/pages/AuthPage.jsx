import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Camera, Mail, Lock, User, MapPin, Briefcase, KeyRound, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiFetch } from '../api/client';

export default function AuthPage() {
  const [params] = useSearchParams();
  const initialMode = params.get('mode') === 'register' ? 'register' : params.get('mode') === 'forgot' ? 'forgot' : 'login';
  const [mode, setMode] = useState(initialMode);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [demoResetCode, setDemoResetCode] = useState('');

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    city: '',
    occupation: '',
    reset_code: '',
    new_password: '',
  });

  const { login, register, user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) navigate('/dashboard');
  }, [user, navigate]);

  const update = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await login(form.email, form.password);
        showToast('Welcome back to PHOTORA!', 'success');
        navigate('/dashboard');
      } else if (mode === 'register') {
        if (form.full_name.trim().length < 2) throw new Error('Please enter your full name.');
        if (form.password.length < 6) throw new Error('Password must be at least 6 characters.');
        await register({
          full_name: form.full_name,
          email: form.email,
          password: form.password,
          city: form.city,
          occupation: form.occupation,
        });
        showToast('Account created! Your learning journey begins.', 'success');
        navigate('/dashboard');
      } else if (mode === 'forgot') {
        const res = await apiFetch('/api/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email: form.email }),
        });
        setSuccessMsg(res.message);
        if (res.demo_reset_code) {
          setDemoResetCode(res.demo_reset_code);
          setForm((prev) => ({ ...prev, reset_code: res.demo_reset_code }));
          setMode('reset');
        }
      } else if (mode === 'reset') {
        const res = await apiFetch('/api/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({
            email: form.email,
            reset_code: form.reset_code,
            new_password: form.new_password,
          }),
        });
        showToast(res.message, 'success');
        setSuccessMsg(res.message);
        setDemoResetCode('');
        setMode('login');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (email, password) => {
    setMode('login');
    setError('');
    setForm((prev) => ({ ...prev, email, password }));
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-5xl w-full grid lg:grid-cols-12 rounded-3xl overflow-hidden shadow-elevated border border-slate-200 bg-white">
        {/* Left Brand Panel */}
        <div className="lg:col-span-5 bg-navy-900 text-white p-8 lg:p-10 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_85%,rgba(200,162,77,0.22),transparent_55%)]" />
          <div className="relative">
            <Link to="/" className="inline-flex items-center gap-2.5 mb-8">
              <div className="w-9 h-9 rounded-xl bg-gold-500 flex items-center justify-center">
                <Camera className="w-5 h-5 text-navy-950" />
              </div>
              <span className="font-display font-bold text-xl tracking-wide">PHOTORA</span>
            </Link>
            <h1 className="font-display text-3xl font-bold leading-snug">
              Build Lasting Legal Awareness
            </h1>
            <p className="text-slate-300 text-sm mt-3 leading-relaxed">
              Save completed modules, track quiz and exam performance, bookmark key Indian statutes, and unlock verified course completion certificates.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-slate-200">
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-gold-400 shrink-0" /> Secure salted password hashing & JWT sessions
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-gold-400 shrink-0" /> Persistent progress, bookmarks & history
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-gold-400 shrink-0" /> Downloadable PDF guides & certificates
              </li>
            </ul>
          </div>

          <div className="relative mt-10 p-4 rounded-xl bg-navy-800/80 border border-navy-700">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-gold-400 mb-2">
              Quick Demo Credentials
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => fillDemo('aarav@photora.in', 'Learner@123')}
                className="text-left text-xs px-3 py-2 rounded-lg bg-navy-900 hover:bg-navy-950 border border-navy-700 transition"
              >
                <span className="font-semibold text-white">Learner:</span>{' '}
                <span className="text-slate-300">aarav@photora.in / Learner@123</span>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('admin@photora.in', 'Admin@123')}
                className="text-left text-xs px-3 py-2 rounded-lg bg-navy-900 hover:bg-navy-950 border border-navy-700 transition"
              >
                <span className="font-semibold text-gold-400">Admin:</span>{' '}
                <span className="text-slate-300">admin@photora.in / Admin@123</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-8 lg:p-10">
          {/* Tabs for Login / Register */}
          {(mode === 'login' || mode === 'register') && (
            <div className="inline-flex rounded-xl bg-slate-100 p-1 mb-6">
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); }}
                className={`px-5 py-2 rounded-lg text-sm font-semibold transition ${
                  mode === 'login' ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-500 hover:text-navy-900'
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => { setMode('register'); setError(''); }}
                className={`px-5 py-2 rounded-lg text-sm font-semibold transition ${
                  mode === 'register' ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-500 hover:text-navy-900'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          <h2 className="font-display text-2xl font-bold text-navy-900 mb-1">
            {mode === 'login' && 'Welcome back'}
            {mode === 'register' && 'Create your learner account'}
            {mode === 'forgot' && 'Forgot your password?'}
            {mode === 'reset' && 'Reset your password'}
          </h2>
          <p className="text-sm text-slate-500 mb-6">
            {mode === 'login' && 'Sign in to continue tracking your legal awareness progress.'}
            {mode === 'register' && 'Join PHOTORA in seconds — free educational access.'}
            {mode === 'forgot' && 'Enter your registered email to generate a reset code.'}
            {mode === 'reset' && 'Enter the reset code and choose a new password.'}
          </p>

          {error && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
              <p>{successMsg}</p>
              {demoResetCode && (
                <p className="mt-1 font-mono font-bold text-navy-900">
                  Demo Reset Code: {demoResetCode}
                </p>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-navy-900 mb-1.5">Full Name *</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={form.full_name}
                    onChange={update('full_name')}
                    placeholder="e.g., Priya Nair"
                    className="input-field pl-9"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-navy-900 mb-1.5">Email Address *</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={update('email')}
                  placeholder="you@example.com"
                  className="input-field pl-9"
                />
              </div>
            </div>

            {(mode === 'login' || mode === 'register') && (
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-xs font-semibold text-navy-900">Password *</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => { setMode('forgot'); setError(''); setSuccessMsg(''); }}
                      className="text-xs font-medium text-gold-700 hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={form.password}
                    onChange={update('password')}
                    placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                    className="input-field pl-9"
                  />
                </div>
              </div>
            )}

            {mode === 'register' && (
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1.5">City</label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input type="text" value={form.city} onChange={update('city')} placeholder="e.g., Pune" className="input-field pl-9" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1.5">Role / Occupation</label>
                  <div className="relative">
                    <Briefcase className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input type="text" value={form.occupation} onChange={update('occupation')} placeholder="e.g., Student / Photographer" className="input-field pl-9" />
                  </div>
                </div>
              </div>
            )}

            {mode === 'reset' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1.5">Reset Code *</label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={form.reset_code}
                      onChange={update('reset_code')}
                      placeholder="Enter reset code"
                      className="input-field pl-9 font-mono uppercase"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1.5">New Password *</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={form.new_password}
                      onChange={update('new_password')}
                      placeholder="Minimum 6 characters"
                      className="input-field pl-9"
                    />
                  </div>
                </div>
              </>
            )}

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3 mt-2">
              {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : mode === 'register' ? 'Create Account' : mode === 'forgot' ? 'Generate Reset Code' : 'Update Password'}
              <ArrowRight className="w-4 h-4" />
            </button>

            {(mode === 'forgot' || mode === 'reset') && (
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); setSuccessMsg(''); }}
                className="w-full text-center text-xs font-semibold text-navy-800 hover:underline mt-2"
              >
                ← Back to Log In
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
