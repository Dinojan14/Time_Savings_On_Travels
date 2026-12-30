import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { FormField, inputBaseClass } from '../components/FormFields';

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type FormValues = z.infer<typeof schema>;

export default function AdminLogin() {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: 'admin@travels.lk',
      password: 'password123',
    },
  });

  const onSubmit = async (values: FormValues) => {
    setAuthError(null);
    try {
      const signed = await login(values.email, values.password);
      if (signed.role !== 'admin') {
        await logout();
        setAuthError('Restricted area: Master Admin credentials required.');
        return;
      }
      navigate('/admin');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed');
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="rounded-3xl border border-slate-300 bg-slate-900 p-8 text-white shadow-xl space-y-6">
        <div className="flex flex-col items-center text-center gap-3">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-purple-600/30 ring-2 ring-purple-400">
            <ShieldCheck className="h-7 w-7 text-purple-200" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-extrabold">Private Administrator Sign In</h1>
            <p className="mt-1 text-xs text-slate-300">
              Authorized Master Admin access only. This page is not listed publicly.
            </p>
          </div>
        </div>

        {authError && (
          <div
            role="alert"
            className="rounded-xl border border-red-400/50 bg-red-950/70 px-4 py-2.5 text-xs font-semibold text-red-200"
          >
            {authError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="[&_label]:text-slate-200">
            <FormField label="Admin Email" htmlFor="adm-email" error={errors.email?.message}>
              <input
                id="adm-email"
                type="email"
                autoComplete="username"
                placeholder="admin@travels.lk"
                {...register('email')}
                className={inputBaseClass}
              />
            </FormField>
          </div>

          <div className="[&_label]:text-slate-200">
            <FormField label="Password" htmlFor="adm-pass" error={errors.password?.message}>
              <input
                id="adm-pass"
                type="password"
                autoComplete="current-password"
                placeholder="••••••"
                {...register('password')}
                className={inputBaseClass}
              />
            </FormField>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-accentPurple px-5 py-3 text-sm font-bold text-white shadow hover:bg-purple-700 disabled:opacity-60"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>Sign In to Admin Panel</span>
          </button>
        </form>
      </div>
    </div>
  );
}
