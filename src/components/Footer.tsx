import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Mail, MapPin, Phone, Globe, MessageCircle } from 'lucide-react';

export function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="mt-16 border-t border-slate-300/80 bg-slate-200/85 text-slate-800">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-busNavy shadow-sm ring-2 ring-emerald-400/70">
              <img
                src="/images/brand-logo.jpg"
                alt={t('app.name')}
                className="h-full w-full rounded-full object-cover scale-[1.32]"
              />
            </span>
            <h2 className="text-lg font-bold text-slate-900">{t('app.name')}</h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-700">
            {t('app.shortDesc')}
          </p>
          <p className="mt-2 text-xs font-semibold text-busNavy">
            Founded & Managed by M. Dinojan
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
            {t('nav.home')}
          </h3>
          <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
            <li>
              <Link to="/" className="hover:text-busNavy hover:underline">
                {t('nav.home')}
              </Link>
            </li>
            <li>
              <Link to="/bus-schedule" className="hover:text-busNavy hover:underline">
                {t('nav.busSchedule')}
              </Link>
            </li>
            <li>
              <Link to="/vehicle-rent" className="hover:text-busNavy hover:underline">
                {t('nav.vehicleRent')}
              </Link>
            </li>
            <li>
              <Link to="/tourist-places" className="hover:text-busNavy hover:underline">
                {t('nav.touristPlaces')}
              </Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-busNavy hover:underline">
                {t('nav.about')}
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-busNavy hover:underline">
                {t('nav.contact')}
              </Link>
            </li>
            <li>
              <Link to="/bus-schedule/contacts" className="hover:text-busNavy hover:underline">
                {t('nav.stationContacts')}
              </Link>
            </li>
            <li>
              <Link to="/feedback" className="hover:text-busNavy hover:underline">
                {t('nav.feedback')}
              </Link>
            </li>
            <li>
              <Link to="/report" className="font-semibold text-busNavy hover:underline">
                Project Report (PDF)
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
            {t('nav.contact')}
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-700">
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-busNavy" aria-hidden="true" />
              <span>Central Bus Stand Road, Mullaitivu, Northern Province</span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-busNavy" aria-hidden="true" />
              <a href="tel:0776403863" className="hover:underline font-semibold">
                +94 77 640 3863 (0776403863)
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-busNavy" aria-hidden="true" />
              <a href="mailto:dtnsiblingsdino@gmail.com" className="hover:underline break-all">
                dtnsiblingsdino@gmail.com
              </a>
            </li>
          </ul>
          <div className="mt-4 flex items-center gap-3">
            <a
              href="https://wa.me/94776403863"
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 transition-colors"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href="mailto:dtnsiblingsdino@gmail.com"
              aria-label="Email support"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-busNavy shadow-sm hover:bg-busNavy hover:text-white transition-colors"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href="#top"
              aria-label="Website"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-busNavy shadow-sm hover:bg-busNavy hover:text-white transition-colors"
            >
              <Globe className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-300/80 bg-slate-300/50 py-4 text-center text-xs font-medium text-slate-700">
        {t('app.copyright')}
      </div>
    </footer>
  );
}
