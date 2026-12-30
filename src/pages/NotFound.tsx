import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Home } from 'lucide-react';

export default function NotFound() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
      <p className="text-6xl font-black text-busNavy">404</p>
      <h1 className="text-2xl font-extrabold text-slate-900">
        {t('pages.notFoundTitle')}
      </h1>
      <p className="text-sm text-slate-600">{t('pages.notFoundDesc')}</p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 rounded-xl bg-busNavy px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-950"
      >
        <Home className="h-4 w-4" aria-hidden="true" />
        <span>{t('pages.goHome')}</span>
      </Link>
    </div>
  );
}
