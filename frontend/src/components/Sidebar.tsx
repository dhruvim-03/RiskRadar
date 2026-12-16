import React, { useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  Compass,
  Cpu,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Radar,
  ReceiptText,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { cn } from '../lib/cn';
import { Badge, Tooltip } from './ui';

export interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onStartTour?: () => void;
}

interface NavItem {
  to: string;
  label: string;
  icon: React.FC<{ className?: string }>;
}

const primaryNavItems: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', icon: ReceiptText },
  { to: '/drift', label: 'Drift Monitoring', icon: Activity },
];

const adminNavItems: NavItem[] = [
  { to: '/admin', label: 'Model Management', icon: Cpu },
];

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onStartTour,
}) => {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseMobile();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const handleLogout = () => {
    onCloseMobile();
    logout();
    navigate('/login');
  };

  const renderNavLink = (item: NavItem) => {
    const Icon = item.icon;
    const link = (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={onCloseMobile}
        className={({ isActive }) =>
          cn(
            'group flex items-center gap-3 rounded-lg text-sm font-medium transition-all duration-150',
            collapsed ? 'md:justify-center md:px-2.5 md:py-2.5 px-3 py-2.5' : 'px-3 py-2.5',
            isActive
              ? 'bg-primary/25 text-white border border-primary/40 shadow-xs'
              : 'text-slate-300/80 hover:text-white hover:bg-white/[0.07] border border-transparent'
          )
        }
      >
        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span className={cn('truncate', collapsed && 'md:hidden')}>{item.label}</span>
      </NavLink>
    );

    if (collapsed) {
      return (
        <div key={item.to} className="hidden md:block">
          <Tooltip content={item.label} placement="right">
            {link}
          </Tooltip>
        </div>
      );
    }

    return link;
  };

  return (
    <>
      {/* Mobile drawer backdrop */}
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 bg-navy-950/65 backdrop-blur-xs z-40 animate-fade-in"
          aria-hidden="true"
          onClick={onCloseMobile}
        />
      )}

      <aside
        id="primary-sidebar"
        aria-label="Main navigation"
        className={cn(
          'fixed md:sticky top-0 left-0 h-screen z-50 flex flex-col justify-between shrink-0',
          'bg-navy-900 text-white border-r border-white/[0.08]',
          'transition-all duration-200 ease-out',
          // Mobile width & drawer slide
          'w-64',
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
          // Desktop collapsible width
          collapsed ? 'md:w-[72px]' : 'md:w-64'
        )}
      >
        {/* Brand Header & Collapse Toggle */}
        <div
          className={cn(
            'flex items-center border-b border-white/[0.08] h-16 px-4 shrink-0',
            collapsed ? 'md:justify-center md:px-2 justify-between' : 'justify-between'
          )}
        >
          <NavLink
            to="/dashboard"
            onClick={onCloseMobile}
            className={cn('flex items-center gap-2.5 min-w-0', collapsed && 'md:justify-center')}
          >
            <div className="p-2 rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-sm shrink-0">
              <Radar className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className={cn('min-w-0', collapsed && 'md:hidden')}>
              <span className="font-bold tracking-tight text-sm text-white block leading-tight">
                RiskRadar
              </span>
              <span className="text-[11px] text-slate-400 block leading-tight">
                Fraud Intelligence
              </span>
            </div>
          </NavLink>

          {/* Desktop collapse toggle */}
          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              aria-expanded={true}
              className="hidden md:inline-flex p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}

          {/* Mobile close button */}
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation drawer"
            className="md:hidden p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Sections */}
        <nav
          id="primary-navigation"
          aria-label="Primary navigation"
          className="flex-1 overflow-y-auto px-3 py-4 space-y-5"
        >
          <div className="space-y-1">
            {!collapsed && (
              <div className="px-3 pb-1 text-[10px] font-semibold text-slate-400 uppercase tracking-[0.16em]">
                Analysis &amp; Ops
              </div>
            )}
            {primaryNavItems.map((item) => (
              <React.Fragment key={item.to}>
                {collapsed ? (
                  <>
                    <div className="hidden md:block">{renderNavLink(item)}</div>
                    <div className="md:hidden">
                      <NavLink
                        to={item.to}
                        onClick={onCloseMobile}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                            isActive
                              ? 'bg-primary/25 text-white border border-primary/40'
                              : 'text-slate-300/80 hover:text-white hover:bg-white/[0.07]'
                          )
                        }
                      >
                        <item.icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </NavLink>
                    </div>
                  </>
                ) : (
                  renderNavLink(item)
                )}
              </React.Fragment>
            ))}
          </div>

          {/* Admin-only navigation section */}
          {isAdmin && (
            <div className="space-y-1 pt-4 border-t border-white/[0.08]">
              {!collapsed && (
                <div className="px-3 pb-1 text-[10px] font-semibold text-slate-400 uppercase tracking-[0.16em]">
                  Administration
                </div>
              )}
              {adminNavItems.map((item) => (
                <React.Fragment key={item.to}>
                  {collapsed ? (
                    <>
                      <div className="hidden md:block">{renderNavLink(item)}</div>
                      <div className="md:hidden">
                        <NavLink
                          to={item.to}
                          onClick={onCloseMobile}
                          className={({ isActive }) =>
                            cn(
                              'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                              isActive
                                ? 'bg-primary/25 text-white border border-primary/40'
                                : 'text-slate-300/80 hover:text-white hover:bg-white/[0.07]'
                            )
                          }
                        >
                          <item.icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                        </NavLink>
                      </div>
                    </>
                  ) : (
                    renderNavLink(item)
                  )}
                </React.Fragment>
              ))}
            </div>
          )}
        </nav>

        {onStartTour && <div className="px-3 pb-3">
          <Tooltip content="Start guided tour" placement={collapsed ? 'right' : 'top'}>
            <button type="button" onClick={() => { onCloseMobile(); onStartTour(); }} className={cn('flex w-full items-center gap-3 rounded-lg border border-white/[0.08] px-3 py-2.5 text-sm font-medium text-slate-300/90 transition hover:border-primary/30 hover:bg-primary/10 hover:text-white', collapsed && 'md:justify-center md:px-2')} data-tour="start-guided-tour">
              <Compass className="h-4 w-4 shrink-0" aria-hidden="true"/><span className={cn('truncate',collapsed&&'md:hidden')}>Guided tour</span>
            </button>
          </Tooltip>
        </div>}

        {/* Expand button when collapsed on desktop */}
        {collapsed && (
          <div className="hidden md:flex justify-center pb-2 px-2">
            <Tooltip content="Expand sidebar" placement="right">
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Expand sidebar"
                aria-expanded={false}
                className="p-2 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            </Tooltip>
          </div>
        )}

        {/* User Profile & Logout Footer */}
        <div className="p-3 border-t border-white/[0.08] bg-navy-950/40 shrink-0">
          <div
            className={cn(
              'flex items-center rounded-lg bg-white/[0.05] border border-white/[0.08] p-2',
              collapsed ? 'md:flex-col md:gap-2 justify-between' : 'justify-between gap-2'
            )}
          >
            <div className={cn('flex items-center gap-2.5 min-w-0', collapsed && 'md:justify-center')}>
              <div className="w-8 h-8 rounded-full bg-indigo-500/25 border border-indigo-400/30 text-indigo-200 flex items-center justify-center shrink-0">
                <UserCheck className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className={cn('min-w-0', collapsed && 'md:hidden')}>
                <span className="font-mono text-xs font-semibold text-white truncate block">
                  {user?.username || 'User'}
                </span>
                <Badge
                  size="sm"
                  variant={isAdmin ? 'primary' : 'neutral'}
                  className="mt-0.5 text-[10px] px-1.5 py-0 border-white/15 bg-white/10 text-slate-200"
                >
                  {user?.role || 'ANALYST'}
                </Badge>
              </div>
            </div>

            <Tooltip content="Sign out" placement={collapsed ? 'right' : 'top'}>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign out"
                className="p-1.5 rounded-md text-slate-400 hover:text-red-400 hover:bg-red-500/15 transition-colors shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </Tooltip>
          </div>
        </div>
      </aside>
    </>
  );
};
