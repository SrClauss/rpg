import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Swords,
  Coins,
  Sparkles,
  Settings,
  LogOut,
  MailWarning,
  Home,
  Wand2,
  Users,
  Shield,
  Globe,
  Menu,
  X,
} from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { useBillingStore } from '../stores/useBillingStore';
import { useJourneyI18n } from '../i18n/journeyTranslations';
import type { Locale } from '../i18n/translations';

const BANNER_DISMISSED_KEY = 'loreia_unverified_banner_dismissed';

export const AppLayout: React.FC = () => {
  const { user, logout } = useAuthStore();
  const { totalBalance } = useBillingStore();
  const { locale, setLocale, jt } = useJourneyI18n();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(BANNER_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const handleDismissBanner = () => {
    setBannerDismissed(true);
    try {
      sessionStorage.setItem(BANNER_DISMISSED_KEY, '1');
    } catch {
      // Ignore storage errors in restricted environments
    }
  };

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    await logout();
    navigate('/', { replace: true });
  };

  const navLinks = [
    {
      to: '/app',
      end: true,
      label: jt('navHub'),
      icon: Home,
      activeCls: 'bg-sky-600/20 text-sky-300 border border-sky-500/40',
    },
    {
      to: '/app/global-lobby',
      end: false,
      label: jt('navGlobalLobby'),
      icon: Globe,
      activeCls: 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40',
    },
    {
      to: '/app/characters',
      end: false,
      label: jt('navCharacters'),
      icon: Users,
      activeCls: 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40',
    },
    {
      to: '/app/homebrew',
      end: false,
      label: jt('navHomebrew'),
      icon: Wand2,
      activeCls: 'bg-purple-600/20 text-purple-300 border border-purple-500/40',
    },
    {
      to: '/app/billing',
      end: false,
      label: jt('navBilling'),
      icon: Coins,
      activeCls: 'bg-amber-600/20 text-amber-300 border border-amber-500/40',
    },
    {
      to: '/app/settings',
      end: false,
      label: jt('navSettings'),
      icon: Settings,
      activeCls: 'bg-slate-800 text-slate-100 border border-slate-700',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Unverified email banner */}
      {user && !user.email_verified && !bannerDismissed && (
        <div className="bg-amber-950/80 border-b border-amber-700/60 px-4 py-2 text-xs text-amber-200 flex items-center justify-center gap-3 relative">
          <div className="flex flex-wrap items-center justify-center gap-2.5 pr-7">
            <span className="flex items-center gap-1.5">
              <MailWarning className="w-4 h-4 text-amber-400 shrink-0" />
              {jt('unverifiedBanner')}
            </span>
            <Link
              to="/verify-email"
              className="px-2.5 py-1 rounded bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 transition-colors"
            >
              {jt('unverifiedAction')}
            </Link>
          </div>
          <button
            type="button"
            onClick={handleDismissBanner}
            aria-label={jt('dismissBanner')}
            title={jt('dismissBanner')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-amber-300/80 hover:text-amber-100 hover:bg-amber-900/60 cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-4 py-2.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 md:gap-6">
            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? jt('navMenuClose') : jt('navMenuOpen')}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              className="md:hidden p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer transition-colors"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            <Link to="/app" className="flex items-center gap-2 text-sky-400 font-bold tracking-wider">
              <Swords className="w-5 h-5" />
              <span>{jt('brandName')}</span>
            </Link>

            <nav className="hidden md:flex items-center gap-1 text-xs font-medium">
              {navLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                        isActive ? item.activeCls : 'text-slate-300 hover:bg-slate-800'
                      }`
                    }
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {item.label}
                  </NavLink>
                );
              })}
              {user?.role === 'admin' && (
                <NavLink
                  to="/admin"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-rose-300 hover:bg-rose-950/50 border border-rose-800/40 transition-colors"
                >
                  <Shield className="w-3.5 h-3.5" />
                  Admin
                </NavLink>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Token balance pill */}
            <Link
              to="/app/billing"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-950/60 border border-amber-700/60 text-amber-200 text-xs font-semibold hover:bg-amber-900/60 transition-colors"
            >
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              <span>{totalBalance}</span>
              <span className="hidden sm:inline text-amber-300/80">{jt('tokensUnit')}</span>
            </Link>

            {/* Plan badge */}
            <span
              className={`hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                user?.plan === 'host_pro'
                  ? 'bg-purple-950/70 text-purple-300 border-purple-700/60'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              {user?.plan === 'host_pro' && <Sparkles className="w-3 h-3 text-purple-400" />}
              {user?.plan === 'host_pro' ? 'PRO' : 'FREE'}
            </span>

            {/* Language Switcher */}
            <div className="flex items-center bg-slate-800 rounded-md p-0.5 border border-slate-700">
              {(['pt', 'en', 'es'] as Locale[]).map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => setLocale(loc)}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase cursor-pointer transition-colors ${
                    locale === loc
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {loc}
                </button>
              ))}
            </div>

            {/* User & Logout */}
            <div className="flex items-center gap-2 pl-1 border-l border-slate-800">
              <span className="hidden md:inline text-xs text-slate-300 max-w-[120px] truncate">
                {user?.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                title={jt('navLogout')}
                aria-label={jt('navLogout')}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/50 text-slate-300 hover:text-rose-200 border border-slate-700 cursor-pointer transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <nav
            id="mobile-nav-drawer"
            aria-label={jt('brandName')}
            className="md:hidden mt-3 pt-3 border-t border-slate-800 space-y-1"
          >
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive ? item.activeCls : 'text-slate-300 hover:bg-slate-800'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
            {user?.role === 'admin' && (
              <NavLink
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-rose-950/70 text-rose-200 border border-rose-700/60'
                      : 'text-rose-300 hover:bg-rose-950/50 border border-rose-800/40'
                  }`
                }
              >
                <Shield className="w-4 h-4 shrink-0" />
                <span>Admin</span>
              </NavLink>
            )}
          </nav>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
};
