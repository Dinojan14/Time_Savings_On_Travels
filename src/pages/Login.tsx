import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Bus, Car, LogIn, ShieldCheck, Sparkles, User } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ADMIN_LINK_ROUTE } from '../config/app';
import { FormField, inputBaseClass } from '../components/FormFields';

type PortalTab = 'owner' | 'timekeeper';

const STATION_DEMOS = [
  { label: 'Mullaitivu Private', email: 'mtv.private@travels.lk', color: 'border-busNavy/30 bg-blue-50 text-busNavy' },
  { label: 'Mullaitivu SLTB', email: 'mtv.sltb@travels.lk', color: 'border-rose-300 bg-rose-50 text-vehicleMaroon' },
  { label: 'Vavuniya Private', email: 'vav.private@travels.lk', color: 'border-busNavy/30 bg-blue-50 text-busNavy' },
  { label: 'Vavuniya SLTB', email: 'vav.sltb@travels.lk', color: 'border-rose-300 bg-rose-50 text-vehicleMaroon' },
];

export default function Login() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const [authError, setAuthError] = useState<string | null>(null);
  const [portal, setPortal] = useState<PortalTab>('timekeeper');

  const schema = z.object({
    email: z.string().email(t('validation.invalidEmail')),
    password: z.string().min(6, t('validation.minPassword')),
  });

  type FormValues = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: 'mtv.private@travels.lk',
      password: 'password123',
    },
  });

  const onSubmit = async (values: FormValues) => {
    setAuthError(null);
    try {
      const signed = await login(values.email, values.password);
      if (signed.role === 'admin') navigate('/admin');
      else if (signed.role === 'timekeeper') navigate('/timekeeper');
      else navigate('/vehicle-rent/manage');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed');
    }
  };

  const selectPortal = (tab: PortalTab) => {
    setPortal(tab);
    setAuthError(null);
    if (tab === 'owner') {
      setValue('email', 'demo@travels.lk');
      setValue('password', 'password123');
    } else {
      setValue('email', 'mtv.private@travels.lk');
      setValue('password', 'password123');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="grid overflow-hidden rounded-3xl border border-blue-200 bg-white shadow-lg lg:grid-cols-12">
        <div className="relative hidden lg:flex lg:col-span-5 flex-col justify-end overflow-hidden bg-slate-900">
          <img
            src="/images/hero-mullaitivu-coast.jpg"
            alt="Mullaitivu travel road"
            className="absolute inset-0 h-full w-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-busNavy/80 via-busNavy/45 to-white/95" />
          <div className="relative z-10 p-8 text-white">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('app.name')}</span>
            </span>
            <p className="mt-3 max-w-xs text-lg font-bold leading-snug drop-shadow">
              {t('auth.photoCaption')}
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center space-y-5">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accentPurple text-white shadow">
              <User className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">
                {t('auth.loginTitle')}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600">
                {t('auth.portalSubtitle')}
              </p>
            </div>
          </div>

          {/* 2 Public Role Portal Tabs ONLY — Admin login is private & hidden */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { id: 'timekeeper' as const, label: t('auth.portalTimekeeper'), icon: Bus },
              { id: 'owner' as const, label: t('auth.portalOwner'), icon: Car },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => selectPortal(id)}
                className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs sm:text-sm font-bold transition-all ${
                  portal === id
                    ? 'border-busNavy bg-blue-50 text-busNavy shadow-sm'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Separate Private & SLTB Station Demo Logins */}
          {portal === 'timekeeper' && (
            <div className="rounded-xl border border-blue-100 bg-slate-50 p-3 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                Quick Station Login (Private / SLTB Separate)
              </p>
              <div className="grid grid-cols-2 gap-2">
                {STATION_DEMOS.map((st) => (
                  <button
                    key={st.email}
                    type="button"
                    onClick={() => {
                      setValue('email', st.email);
                      setValue('password', 'password123');
                      setAuthError(null);
                    }}
                    className={`rounded-lg border px-2.5 py-1.5 text-left text-xs font-bold hover:opacity-90 ${st.color}`}
                  >
                    <span className="block">{st.label}</span>
                    <span className="block text-[10px] font-normal opacity-80">{st.email}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {authError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800"
            >
              {authError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <FormField
              label={t('auth.email')}
              htmlFor="login-email"
              error={errors.email?.message}
            >
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="station@travels.lk"
                {...register('email')}
                className={inputBaseClass}
              />
            </FormField>

            <FormField
              label={t('auth.password')}
              htmlFor="login-password"
              error={errors.password?.message}
            >
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••"
                {...register('password')}
                className={inputBaseClass}
              />
            </FormField>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-accentPurple px-5 py-3 text-sm font-bold text-white shadow hover:bg-purple-800 transition-colors disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>{t('auth.loginBtn')}</span>
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 border-t border-slate-100 pt-4">
            <p>
              {t('auth.noAccount')}{' '}
              <Link to="/register" className="font-bold text-accentPurple hover:underline">
                {t('auth.vehicleTouristRegister')}
              </Link>
            </p>
            <Link to="/timekeeper" className="font-bold text-busNavy hover:underline">
              {t('auth.applyTimekeeperLink')}
            </Link>
          </div>

          <div className="flex justify-center pt-1">
            <Link
              to={ADMIN_LINK_ROUTE}
              className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 px-3.5 py-1.5 text-xs font-bold text-accentPurple hover:bg-purple-100 transition-colors"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Admin Login</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
