import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ReceiptText,
  Activity,
  Cpu,
  LogOut,
  Sun,
  Moon,
  Radar,
  Menu,
  X,
  UserCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export const Sidebar: React.FC = () => {
  const { user, isAdmin, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
      isActive
        ? 'bg-white/12 text-white shadow-inner ring-1 ring-white/10'
        : 'text-slate-400 hover:text-white hover:bg-white/[0.07]'
    }`;

  const closeMobile = () => setMobileOpen(false);

  return (
    <>
      {/* Mobile top bar */}
      <div className="md:hidden flex items-center justify-between p-4 bg-surface border-b border-border sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-cyan-400/15 text-cyan-300">
            <Radar className="w-5 h-5" />
          </div>
          <span className="font-bold tracking-tight text-base text-text">RiskRadar</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg text-muted hover:text-text hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-lg text-muted hover:text-text hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
            aria-controls="primary-navigation"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Backdrop for mobile */}
      {mobileOpen && (
        <button
          type="button"
          className="md:hidden fixed inset-0 bg-black/50 z-40 cursor-default"
          onClick={closeMobile}
          aria-label="Close navigation menu"
        />
      )}

      {/* Persistent Sidebar (desktop) & Collapsible Drawer (mobile) */}
      <aside
        className={`fixed md:sticky top-0 left-0 h-screen w-64 bg-[#101a30] border-r border-white/[0.07] flex flex-col justify-between z-50 transition-transform duration-200 ease-in-out ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Brand header */}
        <div className="p-5 border-b border-white/[0.08]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-500 text-[#101a30] shadow-lg shadow-cyan-500/20">
                <Radar className="w-5 h-5" />
              </div>
              <div>
                <span className="font-bold tracking-tight text-base block text-white">RiskRadar</span>
                <span className="text-[11px] text-slate-400 block -mt-0.5">Transaction intelligence</span>
              </div>
            </div>
            {/* Desktop Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="hidden md:flex p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Navigation links */}
        <nav id="primary-navigation" aria-label="Primary navigation" className="p-3 space-y-1 flex-1 overflow-y-auto">
          <div className="px-3 py-1.5 text-[10px] font-semibold text-slate-500 uppercase tracking-[0.16em]">
            Analysis & Ops
          </div>
          <NavLink to="/dashboard" className={navLinkClass} onClick={closeMobile}>
            <LayoutDashboard className="w-4 h-4" />
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/transactions" className={navLinkClass} onClick={closeMobile}>
            <ReceiptText className="w-4 h-4" />
            <span>Transactions</span>
          </NavLink>
          <NavLink to="/drift" className={navLinkClass} onClick={closeMobile}>
            <Activity className="w-4 h-4" />
            <span>Drift Monitoring</span>
          </NavLink>

          {/* ADMIN ONLY SECTION - Never rendered for analysts */}
          {isAdmin && (
            <div className="pt-4 mt-3 border-t border-white/[0.08]">
              <div className="px-3 py-1.5 text-[10px] font-semibold text-slate-500 uppercase tracking-[0.16em]">
                Administration
              </div>
              <NavLink to="/admin" className={navLinkClass} onClick={closeMobile}>
                <Cpu className="w-4 h-4" />
                <span>Model Management</span>
              </NavLink>
            </div>
          )}
        </nav>

        {/* User profile & logout footer */}
        <div className="p-3 border-t border-white/[0.08] bg-black/10">
          <div className="flex items-center justify-between p-2 rounded-xl bg-white/[0.04] border border-white/[0.08]">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-full bg-cyan-300/15 text-cyan-200 flex items-center justify-center flex-shrink-0">
                <UserCheck className="w-4 h-4" />
              </div>
              <div className="overflow-hidden">
                <span className="font-mono text-xs font-semibold text-white truncate block">
                  {user?.username || 'User'}
                </span>
                <span
                  className={`text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.2 rounded ${
                    isAdmin
                      ? 'bg-purple-500/15 text-purple-200'
                      : 'bg-blue-500/15 text-blue-200'
                  }`}
                >
                  {user?.role || 'ANALYST'}
                </span>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-muted hover:text-red-500 hover:bg-red-500/10 transition-colors"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
