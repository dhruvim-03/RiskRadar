import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  Loader2,
  Menu,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { checkHealth, isColdStartOrNetworkError } from '../api/healthApi';
import { transactionApi } from '../api/transactionApi';
import { useTheme } from '../context/ThemeContext';
import { apiEvents } from '../lib/apiEvents';
import { cn } from '../lib/cn';
import { Transaction } from '../types';
import { RiskBadge, Tooltip } from './ui';

export interface TopBarProps {
  onOpenMobileMenu: () => void;
}

type SystemHealthStatus = 'checking' | 'operational' | 'degraded' | 'waking' | 'down';

interface BreadcrumbSegment {
  label: string;
  to?: string;
}

function getBreadcrumbs(pathname: string): BreadcrumbSegment[] {
  if (pathname === '/dashboard' || pathname === '/') {
    return [{ label: 'Dashboard' }];
  }
  if (pathname === '/transactions') {
    return [{ label: 'Transactions' }];
  }
  if (pathname.startsWith('/transactions/')) {
    const id = pathname.replace('/transactions/', '');
    return [
      { label: 'Transactions', to: '/transactions' },
      { label: `#${id}` },
    ];
  }
  if (pathname === '/drift') {
    return [{ label: 'Drift Monitoring' }];
  }
  if (pathname === '/admin') {
    return [{ label: 'Administration' }, { label: 'Model Management' }];
  }
  return [{ label: 'Overview' }];
}

export const TopBar: React.FC<TopBarProps> = ({ onOpenMobileMenu }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  // Live /health polling state
  const [healthStatus, setHealthStatus] = useState<SystemHealthStatus>('checking');
  const [healthChecking, setHealthChecking] = useState(false);

  // Global search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Transaction[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const breadcrumbs = useMemo(() => getBreadcrumbs(pathname), [pathname]);

  const pollHealth = useCallback(async () => {
    if (document.hidden) return;
    setHealthChecking(true);
    try {
      const data = await checkHealth(12000);
      if (data?.status === 'UP' && data.mlService !== 'DOWN') {
        setHealthStatus('operational');
      } else if (data?.status === 'DEGRADED' || (data?.status === 'UP' && data.mlService === 'DOWN')) {
        setHealthStatus('degraded');
      } else {
        setHealthStatus('down');
      }
    } catch (err: any) {
      // Timeouts / 502 / 503 on Render free tier mean server is waking up; explicit 503 DOWN or repeated hard errors show Down
      if (err?.response?.status === 503 && err?.response?.data?.status === 'DOWN') {
        setHealthStatus('down');
      } else if (isColdStartOrNetworkError(err)) {
        setHealthStatus('waking');
      } else {
        setHealthStatus('down');
      }
    } finally {
      setHealthChecking(false);
    }
  }, []);

  useEffect(() => {
    let interval: number | undefined;
    const startPolling = () => {
      if (document.hidden) return;
      void pollHealth();
      if (interval === undefined) interval = window.setInterval(() => void pollHealth(), 60000);
    };
    const stopPolling = () => {
      if (interval !== undefined) window.clearInterval(interval);
      interval = undefined;
    };
    const onVisibilityChange = () => document.hidden ? stopPolling() : startPolling();
    startPolling();
    document.addEventListener('visibilitychange', onVisibilityChange);

    const offWaking = apiEvents.on('waking', () => setHealthStatus('waking'));
    const offAwake = apiEvents.on('awake', () => void pollHealth());

    return () => {
      stopPolling();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      offWaking();
      offAwake();
    };
  }, [pollHealth]);

  // Ctrl/Cmd+K opens the assistant; use Ctrl/Cmd+Shift+F for global search.
  useEffect(() => {
    const handleGlobalKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'f') {
        event.preventDefault();
        setMobileSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 0);
      }
    };
    document.addEventListener('keydown', handleGlobalKey);
    return () => document.removeEventListener('keydown', handleGlobalKey);
  }, []);

  // Close search dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced quick lookup against /api/transactions?search=...
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setSearchLoading(false);
      return;
    }

    let cancelled = false;
    setSearchLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await transactionApi.getTransactions({
          search: trimmed,
          page: 0,
          size: 5,
        });
        if (!cancelled) {
          setSearchResults(res.content || []);
          setDropdownOpen(true);
        }
      } catch {
        if (!cancelled) {
          setSearchResults([]);
        }
      } finally {
        if (!cancelled) {
          setSearchLoading(false);
        }
      }
    }, 260);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    setDropdownOpen(false);
    setMobileSearchOpen(false);
    navigate(`/transactions?search=${encodeURIComponent(trimmed)}`);
  };

  const handleSelectTransaction = (tx: Transaction) => {
    setDropdownOpen(false);
    setMobileSearchOpen(false);
    setSearchQuery('');
    navigate(`/transactions/${tx.transactionId}`);
  };

  const statusMeta = {
    checking: {
      label: 'Checking status',
      shortLabel: 'Checking',
      dotClass: 'bg-slate-400 animate-pulse',
      pillClass: 'border-border bg-surface-muted text-muted',
    },
    operational: {
      label: 'All systems operational',
      shortLabel: 'Operational',
      dotClass: 'bg-risk-low',
      pillClass: 'border-risk-low-border bg-risk-low-bg text-risk-low',
    },
    degraded: {
      label: 'Partially available · ML service unreachable',
      shortLabel: 'Degraded',
      dotClass: 'bg-risk-medium',
      pillClass: 'border-risk-medium-border bg-risk-medium-bg text-risk-medium',
    },
    waking: {
      label: 'Waking up server… this can take up to a minute',
      shortLabel: 'Waking up',
      dotClass: 'bg-slate-400 animate-pulse',
      pillClass: 'border-border bg-surface-muted text-muted',
    },
    down: {
      label: 'Server offline · retry health check',
      shortLabel: 'Offline',
      dotClass: 'bg-slate-400',
      pillClass: 'border-border bg-surface-muted text-muted',
    },
  }[healthStatus];

  return (
    <header className="sticky top-0 z-30 bg-surface/90 backdrop-blur-md border-b border-border shrink-0">
      <div className="h-16 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 max-w-[1720px] mx-auto">
        {/* Left: Mobile Menu + Breadcrumb */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            aria-controls="primary-sidebar"
            className="md:hidden p-2 -ml-1 rounded-md text-muted hover:text-text hover:bg-surface-muted transition-colors shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>

          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
            <Link
              to="/dashboard"
              className="hidden sm:inline text-muted hover:text-text font-medium transition-colors shrink-0"
            >
              RiskRadar
            </Link>
            {breadcrumbs.map((crumb, idx) => (
              <React.Fragment key={`${crumb.label}-${idx}`}>
                <ChevronRight
                  className={cn(
                    'w-3.5 h-3.5 text-muted/70 shrink-0',
                    idx === 0 && 'hidden sm:inline'
                  )}
                  aria-hidden="true"
                />
                {crumb.to ? (
                  <Link
                    to={crumb.to}
                    className="text-muted hover:text-text font-medium transition-colors truncate"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="font-semibold text-text truncate">{crumb.label}</span>
                )}
              </React.Fragment>
            ))}
          </nav>
        </div>

        {/* Right: Global Search + System Status + Theme Toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Desktop Global Search */}
          <div ref={searchContainerRef} className="relative hidden md:block w-64 lg:w-80">
            <form onSubmit={handleSearchSubmit}>
              <div className="relative flex items-center">
                <Search
                  className="w-4 h-4 text-muted absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (e.target.value.trim().length >= 2) {
                      setDropdownOpen(true);
                    }
                  }}
                  onFocus={() => {
                    if (searchQuery.trim().length >= 2) setDropdownOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setDropdownOpen(false);
                  }}
                  placeholder="Jump to ref or account…"
                  aria-label="Global transaction search"
                  className="w-full h-9 pl-9 pr-14 rounded-md bg-background border border-border text-sm text-text placeholder:text-muted/75 focus:outline-none focus:ring-2 focus:ring-primary/35 focus:border-primary transition-colors"
                />
                <span className="absolute right-2.5 inline-flex items-center gap-1 pointer-events-none">
                  {searchLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-muted" />
                  ) : (
                    <kbd className="hidden lg:inline-flex px-1.5 py-0.5 text-[10px] font-mono text-muted bg-surface-muted border border-border rounded">
                      ⌘K
                    </kbd>
                  )}
                </span>
              </div>
            </form>

            {dropdownOpen && searchQuery.trim().length >= 2 && (
              <div
                role="listbox"
                aria-label="Matching transactions"
                className="absolute right-0 mt-1.5 w-80 rounded-lg border border-border bg-surface-elevated shadow-popover overflow-hidden z-50 animate-fade-in"
              >
                {searchLoading ? (
                  <div className="p-3 text-xs text-muted flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Searching transactions…
                  </div>
                ) : searchResults.length > 0 ? (
                  <div className="divide-y divide-border">
                    {searchResults.map((tx) => (
                      <button
                        key={tx.transactionId}
                        type="button"
                        role="option"
                        onClick={() => handleSelectTransaction(tx)}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-surface-muted transition-colors flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-mono text-xs font-semibold text-text truncate">
                            {tx.transactionRef}
                          </p>
                          <p className="font-mono text-[11px] text-muted truncate">
                            {tx.accountId} · ${Number(tx.amount).toFixed(2)}
                          </p>
                        </div>
                        <RiskBadge riskTier={tx.riskTier} size="sm" />
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={handleSearchSubmit}
                      className="w-full px-3.5 py-2 text-xs font-medium text-primary hover:bg-primary-subtle/50 text-left transition-colors"
                    >
                      View all results for “{searchQuery.trim()}” →
                    </button>
                  </div>
                ) : (
                  <div className="p-3 text-xs text-muted">
                    No direct matches. Press Enter to search all transactions.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Mobile Search Trigger */}
          <button
            type="button"
            onClick={() => {
              setMobileSearchOpen((prev) => !prev);
              setTimeout(() => searchInputRef.current?.focus(), 50);
            }}
            aria-label={mobileSearchOpen ? 'Close search' : 'Search transactions'}
            aria-expanded={mobileSearchOpen}
            className="md:hidden p-2 rounded-md text-muted hover:text-text hover:bg-surface-muted transition-colors"
          >
            {mobileSearchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
          </button>

          {/* Live System Status Pill */}
          <Tooltip
            content={`Backend health (${healthChecking ? 'checking…' : 'polls every 60s'}). Click to re-check.`}
            placement="bottom"
          >
            <button
              type="button"
              onClick={() => void pollHealth()}
              aria-label={`System status: ${statusMeta.label}`}
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium transition-colors whitespace-nowrap',
                statusMeta.pillClass
              )}
            >
              <span
                aria-hidden="true"
                className={cn('w-2 h-2 rounded-full shrink-0', statusMeta.dotClass)}
              />
              <span className="hidden lg:inline">{statusMeta.label}</span>
              <span className="lg:hidden">{statusMeta.shortLabel}</span>
            </button>
          </Tooltip>

          {/* Theme Toggle */}
          <Tooltip
            content={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            placement="bottom"
          >
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="p-2 rounded-md border border-border bg-surface text-muted hover:text-text hover:bg-surface-muted transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Mobile expandable search row (fits 360px cleanly with zero horizontal scroll) */}
      {mobileSearchOpen && (
        <div className="md:hidden px-3 pb-3 pt-1 border-t border-border bg-surface animate-slide-down">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Transaction ref or account ID…"
                aria-label="Search transactions by ref or account"
                className="w-full h-9 pl-9 pr-3 rounded-md bg-background border border-border text-sm text-text placeholder:text-muted/75 focus:outline-none focus:ring-2 focus:ring-primary/35 focus:border-primary"
              />
            </div>
            <button
              type="submit"
              className="h-9 px-3 rounded-md bg-primary text-primary-foreground text-xs font-medium shrink-0"
            >
              Go
            </button>
          </form>
        </div>
      )}
    </header>
  );
};
