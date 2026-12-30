import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Sparkles, UserPlus } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { FormField, inputBaseClass } from '../components/FormFields';

export default function Register() {
  const { t } = useTranslation();
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [authError, setAuthError] = useState<string | null>(null);

  const schema = z
    .object({
      name: z.string().min(2, t('validation.required')),
      email: z.string().email(t('validation.invalidEmail')),
      password: z.string().min(6, t('validation.minPassword')),
      confirmPassword: z.string().min(6, t('validation.minPassword')),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: t('validation.passwordMismatch'),
      path: ['confirmPassword'],
    });

  type FormValues = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (values: FormValues) => {
    setAuthError(null);
    try {
      await registerUser(values.name, values.email, values.password);
      navigate('/');
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to create your account. Please try again.'
      );
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="grid overflow-hidden rounded-3xl border border-blue-200 bg-white shadow-lg lg:grid-cols-12">
        <div className="relative hidden lg:flex lg:col-span-6 flex-col justify-end overflow-hidden bg-slate-900">
          <img
            src="/images/tourist-lighthouse-beach.jpg"
            alt="Mullaitivu beach and lighthouse"
            className="absolute inset-0 h-full w-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-touristPurple/70 via-touristPurple/35 to-white/95" />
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

        <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-center">
          <div className="mb-6 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accentPurple text-white shadow">
              <UserPlus className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">
                {t('auth.registerTitle')}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600">
                {t('auth.registerSubtitle')}
              </p>
            </div>
          </div>

          {authError && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800"
            >
              {authError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <FormField
              label={t('auth.name')}
              htmlFor="reg-name"
              error={errors.name?.message}
            >
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                placeholder="e.g. Dinojan M."
                {...register('name')}
                className={inputBaseClass}
              />
            </FormField>

            <FormField
              label={t('auth.email')}
              htmlFor="reg-email"
              error={errors.email?.message}
            >
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                {...register('email')}
                className={inputBaseClass}
              />
            </FormField>

            <FormField
              label={t('auth.password')}
              htmlFor="reg-password"
              error={errors.password?.message}
            >
              <input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                placeholder="••••••"
                {...register('password')}
                className={inputBaseClass}
              />
            </FormField>

            <FormField
              label={t('auth.confirmPassword')}
              htmlFor="reg-confirm"
              error={errors.confirmPassword?.message}
            >
              <input
                id="reg-confirm"
                type="password"
                autoComplete="new-password"
                placeholder="••••••"
                {...register('confirmPassword')}
                className={inputBaseClass}
              />
            </FormField>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-accentPurple px-5 py-3 text-sm font-bold text-white shadow hover:bg-purple-800 transition-colors disabled:opacity-60"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>{t('auth.registerBtn')}</span>
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            {t('auth.haveAccount')}{' '}
            <Link to="/login" className="font-bold text-accentPurple hover:underline">
              {t('auth.goLogin')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
