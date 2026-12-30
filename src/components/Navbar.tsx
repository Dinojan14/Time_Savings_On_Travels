import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LogOut, Menu, Star, User, X } from 'lucide-react';
import { LanguageSwitcher } from './LanguageSwitcher';
import { useAuth } from '../hooks/useAuth';

export function Navbar() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: '/', label: t('nav.home') },
    { to: '/about', label: t('nav.about') },
    { to: '/contact', label: t('nav.contact') },
    { to: '/feedback', label: t('nav.feedback') },
    ...(user?.role === 'admin'
      ? [
          { to: '/admin', label: t('nav.adminPanel') },
          { to: '/timekeeper', label: t('nav.timekeeperPanel') },
        ]
      : user?.role === 'timekeeper'
        ? [{ to: '/timekeeper', label: t('nav.timekeeperPanel') }]
        : user
          ? [{ to: '/vehicle-rent/manage', label: t('nav.manageVehicles') }]
          : []),
  ];

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `px-2.5 py-1.5 rounded-lg text-[13px] font-semibold transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-busNavy text-white shadow-sm'
        : 'text-slate-900 hover:bg-white/60'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-headerBg/95 backdrop-blur border-b border-blue-200/80 shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
        <Link
          to="/"
          className="flex items-center gap-2.5 group shrink-0 min-w-0"
          aria-label={t('app.name')}
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-busNavy shadow-md ring-2 ring-emerald-300/80 transition-transform group-hover:scale-105">
            <img
              src="/images/brand-logo.jpg"
              alt={t('app.name')}
              className="h-full w-full rounded-full object-cover scale-[1.32]"
            />
          </span>
          <div className="leading-tight min-w-0">
            <span className="block truncate text-sm sm:text-base xl:text-lg font-extrabold tracking-tight text-slate-900">
              {t('app.name')}
            </span>
            <span className="hidden xl:block text-[11px] font-medium text-slate-700">
              {t('app.tagline')}
            </span>
          </div>
        </Link>

        <nav
          className="hidden lg:flex items-center gap-0.5 shrink min-w-0"
          aria-label="Primary navigation"
        >
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} className={linkClass} end={item.to === '/'}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2 shrink-0">
          <LanguageSwitcher variant="compact" />
          {user ? (
            <div className="flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 shadow-sm border border-purple-200">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accentPurple text-xs font-bold text-white">
                {user.name.charAt(0).toUpperCase()}
              </span>
              <span className="hidden xl:inline max-w-[100px] truncate text-xs font-semibold text-slate-800">
                {user.name}
              </span>
              {user.role === 'admin' && (
                <span className="rounded-full bg-purple-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-accentPurple shrink-0">
                  {t('vehicle.adminBadge')}
                </span>
              )}
              {user.role === 'timekeeper' && (
                <span className="rounded-full bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-busNavy shrink-0">
                  {t('nav.timekeeperBadge')}
                </span>
              )}
              <button
                type="button"
                onClick={logout}
                aria-label={t('nav.logout')}
                title={t('nav.logout')}
                className="rounded-full p-1 text-slate-600 hover:bg-slate-100 hover:text-red-600 shrink-0"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 rounded-full bg-accentPurple px-3.5 py-1.5 text-xs xl:text-sm font-semibold text-white shadow-sm hover:bg-purple-800 transition-colors whitespace-nowrap"
            >
              <Star className="h-3.5 w-3.5 fill-white/90" aria-hidden="true" />
              <span>{t('nav.loginRegister')}</span>
            </Link>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
          className="inline-flex items-center justify-center rounded-xl bg-white/70 p-2 text-slate-900 md:hidden lg:hidden hover:bg-white"
        >
          {mobileOpen ? (
            <X className="h-6 w-6" aria-hidden="true" />
          ) : (
            <Menu className="h-6 w-6" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-blue-200 bg-white/95 px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-2" aria-label="Mobile navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={linkClass}
                end={item.to === '/'}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-3 border-t border-slate-200 pt-4">
            <LanguageSwitcher variant="compact" />
            {user ? (
              <div className="flex items-center justify-between rounded-xl bg-slate-100 px-3 py-2">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-accentPurple" aria-hidden="true" />
                  <span className="text-sm font-semibold text-slate-800">{user.name}</span>
                  {user.role === 'admin' && (
                    <span className="rounded-full bg-purple-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-accentPurple">
                      {t('vehicle.adminBadge')}
                    </span>
                  )}
                  {user.role === 'timekeeper' && (
                    <span className="rounded-full bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-busNavy">
                      {t('nav.timekeeperBadge')}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                  className="text-xs font-semibold text-red-700 hover:underline"
                >
                  {t('nav.logout')}
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-accentPurple px-4 py-2.5 text-sm font-semibold text-white"
              >
                <Star className="h-4 w-4 fill-white" aria-hidden="true" />
                <span>{t('nav.loginRegister')}</span>
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
