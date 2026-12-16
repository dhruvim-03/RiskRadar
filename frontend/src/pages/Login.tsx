import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  BarChart3,
  Clock,
  Eye,
  EyeOff,
  Lock,
  Moon,
  Radar,
  ShieldCheck,
  Sun,
  User as UserIcon,
  Zap,
} from 'lucide-react';
import { checkHealth, isColdStartOrNetworkError } from '../api/healthApi';
import { Button, Card, CardContent, Input, ProgressBar } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { AUTH_NOTICE_STORAGE_KEY } from '../lib/apiEvents';

const MAX_WAKE_SECONDS = 180;

const featureHighlights = [
  {
    icon: Zap,
    title: 'Sub-second ML Scoring',
    description: 'Real-time inference across incoming transactions with 4-tier risk classification.',
  },
  {
    icon: BarChart3,
    title: 'SHAP Feature Attribution',
    description: 'Inspect exact feature contributions behind every flagged alert in one click.',
  },
  {
    icon: Activity,
    title: 'Automated Drift Guardrails',
    description: 'Track population stability shifts and trigger retraining before accuracy slips.',
  },
];

export const Login: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [usernameError, setUsernameError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isWakingServer, setIsWakingServer] = useState(false);
  const [wakeElapsedSeconds, setWakeElapsedSeconds] = useState(0);
  const [wakeAttempt, setWakeAttempt] = useState(0);

  const cancelledRef = useRef(false);
  const slowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wakeTickerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const reason = searchParams.get('reason');
    let storedNotice: string | null = null;
    try {
      storedNotice = sessionStorage.getItem(AUTH_NOTICE_STORAGE_KEY);
      if (storedNotice) sessionStorage.removeItem(AUTH_NOTICE_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }

    if (storedNotice) {
      setSessionNotice(storedNotice);
    } else if (reason === 'session-expired') {
      setSessionNotice('Your session has expired. Please sign in again.');
    }

    if (reason) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('reason');
      setSearchParams(nextParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const stopWakeTimers = () => {
    if (slowTimerRef.current) {
      clearTimeout(slowTimerRef.current);
      slowTimerRef.current = null;
    }
    if (wakeTickerRef.current) {
      clearInterval(wakeTickerRef.current);
      wakeTickerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      stopWakeTimers();
    };
  }, []);

  const startWakeTicker = () => {
    setIsWakingServer(true);
    if (!wakeTickerRef.current) {
      wakeTickerRef.current = setInterval(() => {
        setWakeElapsedSeconds((prev) => Math.min(prev + 1, MAX_WAKE_SECONDS));
      }, 1000);
    }
  };

  const waitForServerWakeAndRetry = async (trimmedUser: string, rawPassword: string) => {
    startWakeTicker();
    let attempt = 1;
    const startedAt = Date.now();

    while (!cancelledRef.current && Date.now() - startedAt < MAX_WAKE_SECONDS * 1000) {
      setWakeAttempt(attempt);
      const delayMs = Math.min(4000 + attempt * 1500, 10000);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      if (cancelledRef.current) return;

      try {
        const health = await checkHealth(10000);
        if (health?.status === 'UP') {
          await login(trimmedUser, rawPassword);
          if (!cancelledRef.current) {
            stopWakeTimers();
            setIsWakingServer(false);
            setIsLoading(false);
            navigate('/dashboard');
          }
          return;
        }
      } catch (retryErr: any) {
        if (retryErr?.response?.status === 401) {
          stopWakeTimers();
          setIsWakingServer(false);
          setIsLoading(false);
          setFormError('Invalid username or password.');
          return;
        }
        // Keep waiting while server is still waking up
      }
      attempt += 1;
    }

    if (!cancelledRef.current) {
      stopWakeTimers();
      setIsWakingServer(false);
      setIsLoading(false);
      setFormError('The server took too long to wake up. Please try signing in again.');
    }
  };

  const validateFields = (): boolean => {
    let valid = true;
    const trimmed = username.trim();
    if (!trimmed) {
      setUsernameError('Username is required.');
      valid = false;
    } else if (trimmed.length < 2) {
      setUsernameError('Enter a valid username.');
      valid = false;
    } else {
      setUsernameError(undefined);
    }

    if (!password) {
      setPasswordError('Password is required.');
      valid = false;
    } else {
      setPasswordError(undefined);
    }
    return valid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSessionNotice(null);

    if (!validateFields()) return;

    cancelledRef.current = false;
    setIsLoading(true);
    setIsWakingServer(false);
    setWakeElapsedSeconds(0);
    setWakeAttempt(0);

    // If initial login request takes > 3s, surface the free-tier cold-start progress UI
    slowTimerRef.current = setTimeout(() => {
      if (!cancelledRef.current) {
        startWakeTicker();
      }
    }, 3000);

    const trimmedUser = username.trim();

    try {
      await login(trimmedUser, password);
      if (!cancelledRef.current) {
        stopWakeTimers();
        setIsWakingServer(false);
        setIsLoading(false);
        navigate('/dashboard');
      }
    } catch (err: any) {
      if (cancelledRef.current) return;

      if (err?.response?.status === 401) {
        stopWakeTimers();
        setIsWakingServer(false);
        setIsLoading(false);
        setFormError('Invalid username or password.');
        return;
      }

      if (isColdStartOrNetworkError(err)) {
        await waitForServerWakeAndRetry(trimmedUser, password);
        return;
      }

      stopWakeTimers();
      setIsWakingServer(false);
      setIsLoading(false);
      setFormError(err?.response?.data?.message || 'Unable to sign in. Please try again.');
    }
  };

  const handleCancelWake = () => {
    cancelledRef.current = true;
    stopWakeTimers();
    setIsWakingServer(false);
    setIsLoading(false);
  };

  const wakeProgress = Math.min(
    Math.max(Math.round((wakeElapsedSeconds / MAX_WAKE_SECONDS) * 100), 8),
    95
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background text-text overflow-x-hidden">
      {/* Left Brand & Value Proposition Panel */}
      <div className="relative lg:w-1/2 xl:w-[54%] bg-navy-950 text-white overflow-hidden flex flex-col justify-between p-6 sm:p-10 lg:p-14">
        {/* Subtle animated grid + gradient mesh (respects prefers-reduced-motion) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(129, 140, 248, 0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(129, 140, 248, 0.16) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -left-24 w-96 h-96 rounded-full bg-indigo-500/25 blur-3xl animate-pulse"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -right-24 w-[28rem] h-[28rem] rounded-full bg-indigo-400/15 blur-3xl"
        />

        {/* Brand mark */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-lg shadow-indigo-950/50">
              <Radar className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight text-white block leading-tight">
                RiskRadar
              </span>
              <span className="text-xs text-slate-300/80 block">
                Transaction Risk Intelligence
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="lg:hidden p-2 rounded-lg border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {/* Hero Pitch + 3 Feature Highlights */}
        <div className="relative z-10 my-8 lg:my-0 space-y-6 max-w-xl animate-slide-up">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/25 text-indigo-200 text-xs font-medium">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Real-time Fraud Operations Console
            </div>
            <h1 className="text-2xl sm:text-3xl xl:text-4xl font-bold tracking-tight text-white leading-tight">
              Catch high-risk payment anomalies before settlement.
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Monitor live fraud probability scores, investigate SHAP attributions, and track model feature drift from one unified analyst workspace.
            </p>
          </div>

          <div className="hidden sm:grid grid-cols-1 gap-3.5 pt-2">
            {featureHighlights.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.08] backdrop-blur-xs"
                >
                  <div className="p-2 rounded-lg bg-indigo-500/20 text-indigo-300 shrink-0">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-white">{item.title}</h2>
                    <p className="text-xs text-slate-300/80 mt-0.5 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="relative z-10 hidden lg:block text-xs text-slate-400">
          JWT-authenticated access · Role-based controls for Analysts &amp; Administrators
        </p>
      </div>

      {/* Right Login Card Panel */}
      <div className="relative flex-1 flex flex-col justify-center items-center p-4 sm:p-8 lg:p-12">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          className="hidden lg:inline-flex absolute top-6 right-6 p-2 rounded-md border border-border bg-surface text-muted hover:text-text hover:bg-surface-muted transition-colors"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <Card variant="elevated" className="w-full max-w-md animate-fade-in">
          <CardContent className="p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <h2 className="text-2xl font-bold tracking-tight text-text">Sign in</h2>
              <p className="text-sm text-muted">
                Enter your RiskRadar credentials to access the console.
              </p>
            </div>

            {sessionNotice && !formError && (
              <div
                role="status"
                className="p-3 rounded-lg bg-risk-medium-bg border border-risk-medium-border text-risk-medium text-xs flex items-start gap-2.5 animate-fade-in"
              >
                <Clock className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{sessionNotice}</span>
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-risk-critical-bg border border-risk-critical-border text-risk-critical text-xs flex items-start gap-2.5 animate-fade-in"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            {isWakingServer && (
              <div
                role="status"
                aria-live="polite"
                className="p-4 rounded-lg bg-risk-medium-bg border border-risk-medium-border space-y-3 animate-fade-in"
              >
                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-risk-medium shrink-0 mt-0.5 animate-pulse" aria-hidden="true" />
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs font-semibold text-text">
                      Waking up the secure server, this can take up to 2-3 minutes on free hosting
                    </p>
                    <p className="text-[11px] text-text-secondary font-mono tabular-nums">
                      Elapsed: {wakeElapsedSeconds}s
                      {wakeAttempt > 0 ? ` · Auto-retry #${wakeAttempt}` : ' · Waiting for response…'}
                    </p>
                  </div>
                </div>
                <ProgressBar value={wakeProgress} variant="medium" size="sm" />
                <div className="flex justify-end">
                  <Button type="button" size="sm" variant="ghost" onClick={handleCancelWake}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <Input
                label="Username"
                type="text"
                autoComplete="username"
                monospace
                required
                placeholder="analyst_username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (usernameError) setUsernameError(undefined);
                }}
                error={usernameError}
                disabled={isLoading}
                leftIcon={<UserIcon className="w-4 h-4" />}
              />

              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (passwordError) setPasswordError(undefined);
                }}
                error={passwordError}
                disabled={isLoading}
                leftIcon={<Lock className="w-4 h-4" />}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="p-1 rounded text-muted hover:text-text transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                }
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                loading={isLoading}
                loadingText={isWakingServer ? 'Waiting for server…' : 'Signing in…'}
              >
                Sign in
              </Button>
            </form>

            <div className="pt-4 border-t border-border text-center">
              <p className="text-xs text-muted">
                Need an analyst account?{' '}
                <Link to="/register" className="text-primary font-medium hover:underline">
                  Create an account
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
