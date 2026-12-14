import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldAlert, Eye, EyeOff, Lock, User as UserIcon, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Login: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const demoUsername = import.meta.env.VITE_DEMO_ANALYST_USERNAME;
  const demoPassword = import.meta.env.VITE_DEMO_ANALYST_PASSWORD;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Please fill in all fields');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await login(username, password);
      navigate('/dashboard');
    } catch (err: any) {
      if (err.response?.status === 401) {
        setError('Invalid username or password.');
      } else {
        setError(err.response?.data?.message || 'Unable to connect to authentication service.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    if (!demoUsername || !demoPassword) return;
    setIsLoading(true);
    setError(null);
    try {
      await login(demoUsername, demoPassword);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to sign in to the demo account.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-center items-center p-4 bg-[#f3f6fc] dark:bg-[#0d1423] selection:bg-primary/20 overflow-hidden">
      <div className="absolute -top-40 -right-28 w-[32rem] h-[32rem] rounded-full bg-indigo-400/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-48 -left-24 w-[30rem] h-[30rem] rounded-full bg-cyan-400/10 blur-3xl pointer-events-none" />
      <div className="relative w-full max-w-[430px] bg-surface/95 backdrop-blur border border-border rounded-3xl p-8 sm:p-10 shadow-[0_24px_80px_rgba(27,45,78,0.12)]">
        {/* Logo and product name */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-[#2949b8] to-[#6685ff] text-white shadow-lg shadow-primary/25 mb-4">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-primary mb-2">Risk intelligence platform</span>
          <h1 className="text-2xl font-bold tracking-tight text-text">Welcome to RiskRadar</h1>
          <p className="text-sm text-muted mt-2">Transaction risk intelligence, at a glance.</p>
        </div>

        {/* Inline error banner on 401 */}
        {error && (
          <div className="mb-5 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-center gap-2 animate-fade-in">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-text mb-1.5" htmlFor="username">
              Username
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted">
                <UserIcon className="w-4 h-4" />
              </div>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Your username"
                required
                className="w-full pl-9 pr-3 py-2 text-sm bg-background border border-border rounded-lg text-text focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-text mb-1.5" htmlFor="password">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted">
                <Lock className="w-4 h-4" />
              </div>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full pl-9 pr-10 py-2 text-sm bg-background border border-border rounded-lg text-text focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-muted hover:text-text"
                tabIndex={-1}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 py-2.5 px-4 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all flex items-center justify-center gap-2 disabled:opacity-60 shadow-sm"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>Signing in...</span>
              </>
            ) : (
              'Sign in'
            )}
          </button>
        </form>

        {demoUsername && demoPassword && (
          <div className="mt-4">
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={isLoading}
              className="w-full py-2.5 px-4 bg-surface border border-border text-text text-sm font-semibold rounded-lg hover:bg-background transition-colors disabled:opacity-60"
            >
              {isLoading ? 'Signing in…' : 'Continue as demo Analyst'}
            </button>
            <p className="mt-2 text-center text-[11px] text-muted">Shared read/write demo account. Do not store personal data.</p>
          </div>
        )}

        <div className="mt-6 pt-5 border-t border-border text-center">
          <p className="text-xs text-muted">
            Don't have an account?{' '}
            <Link to="/register" className="text-primary font-medium hover:underline">
              Register
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
