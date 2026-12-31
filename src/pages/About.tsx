import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Bus, Car, Compass, Download, FileText, Mail, MessageCircle, Phone, ShieldCheck, Users } from 'lucide-react';

export default function About() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-8">
      <section className="rounded-3xl border border-blue-200 bg-white p-6 sm:p-10 shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-busNavy shadow-md ring-2 ring-emerald-400">
            <img
              src="/images/brand-logo.jpg"
              alt={t('app.name')}
              className="h-full w-full rounded-full object-cover scale-[1.32]"
            />
          </span>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-busNavy">
              {t('pages.aboutTitle')}
            </h1>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Primary Focus: Live Bus Schedule & Dispatch · Additional: Rentals & Tourist Guides
            </p>
          </div>
        </div>
        <h2 className="mt-6 text-lg font-bold text-slate-900">
          {t('pages.aboutMission')}
        </h2>
        <p className="mt-2 text-sm sm:text-base leading-relaxed text-slate-700">
          {t('pages.aboutMissionBody')}
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-blue-50 p-5 border-2 border-busNavy/30">
            <div className="flex items-center justify-between">
              <Bus className="h-7 w-7 text-busNavy" aria-hidden="true" />
              <span className="rounded-full bg-busNavy px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                {t('home.mainFeatureBadge')}
              </span>
            </div>
            <h3 className="mt-3 text-base font-bold text-slate-900">
              {t('home.busCardTitle')}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {t('home.busCardDesc')}
            </p>
          </div>
          <div className="rounded-2xl bg-rose-50 p-5 border border-rose-100">
            <div className="flex items-center justify-between">
              <Car className="h-7 w-7 text-vehicleMaroon" aria-hidden="true" />
              <span className="rounded-full bg-rose-200 px-2 py-0.5 text-[10px] font-bold uppercase text-vehicleMaroon">
                {t('home.additionalBadge')}
              </span>
            </div>
            <h3 className="mt-3 text-base font-bold text-slate-900">
              {t('home.vehicleCardTitle')}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {t('home.vehicleCardDesc')}
            </p>
          </div>
          <div className="rounded-2xl bg-purple-50 p-5 border border-purple-100">
            <div className="flex items-center justify-between">
              <Compass className="h-7 w-7 text-touristPurple" aria-hidden="true" />
              <span className="rounded-full bg-purple-200 px-2 py-0.5 text-[10px] font-bold uppercase text-touristPurple">
                {t('home.additionalBadge')}
              </span>
            </div>
            <h3 className="mt-3 text-base font-bold text-slate-900">
              {t('home.touristCardTitle')}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {t('home.touristCardDesc')}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-blue-200 bg-white p-6 sm:p-8 shadow-sm">
        <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
          <Users className="h-5 w-5 text-busNavy" aria-hidden="true" />
          <span>{t('pages.aboutTeam')}</span>
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-busNavy text-base font-extrabold text-white">
              MD
            </span>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">M. Dinojan</h3>
              <p className="text-xs font-medium text-slate-600">
                Founder, Lead Developer & Master Admin · Mullaitivu
              </p>
              <div className="flex flex-wrap gap-3 pt-1 text-xs font-semibold text-busNavy">
                <a href="tel:0776403863" className="inline-flex items-center gap-1 hover:underline">
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  0776403863
                </a>
                <a
                  href="https://wa.me/94776403863"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-emerald-700 hover:underline"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  WhatsApp
                </a>
                <a href="mailto:dtnsiblingsdino@gmail.com" className="inline-flex items-center gap-1 hover:underline">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  dtnsiblingsdino@gmail.com
                </a>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accentPurple text-white">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Northern Transit Contributors
              </h3>
              <p className="text-xs font-medium text-slate-600">
                Local Timetable Verification & Trilingual Translations
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-blue-200 bg-gradient-to-r from-busNavy to-slate-900 p-6 sm:p-8 text-white shadow-sm">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-300">
              University of Vavuniya · Software Engineering (TICT3153)
            </p>
            <h2 className="flex items-center gap-2 text-xl font-extrabold">
              <FileText className="h-5 w-5 text-emerald-300" aria-hidden="true" />
              <span>Software Project Report (PDF)</span>
            </h2>
            <p className="text-xs sm:text-sm text-blue-100 max-w-xl">
              View or download the full 7-page academic project report by Makesvaran Dinojan (2022/ICTS/136) with architecture diagram, UI screenshots, and deployment documentation.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/report"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-busNavy shadow-sm hover:bg-blue-50 transition"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              View Report Page
            </Link>
            <a
              href="/Time_Savings_on_Travels_Project_Report.pdf"
              download="Time_Savings_on_Travels_Project_Report.pdf"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-500 transition"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download PDF
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
