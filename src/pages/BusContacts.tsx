import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Building2,
  Bus,
  Phone,
  PhoneCall,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { getStationContacts } from '../services/api';
import type { BusStationContact } from '../types';
import { useLanguage } from '../hooks/useLanguage';

export default function BusContacts() {
  const { t } = useTranslation();
  const { currentLanguage } = useLanguage();

  const [contacts, setContacts] = useState<BusStationContact[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [districtFilter, setDistrictFilter] = useState('all');
  const [opFilter, setOpFilter] = useState<'all' | 'sltb' | 'private' | 'hotline'>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    getStationContacts()
      .then((list) => {
        if (active) setContacts(list);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load station contacts.');
      });
    return () => {
      active = false;
    };
  }, []);

  const districts = useMemo(() => {
    const map = new Map<string, { id: string; en: string; ta: string; si: string }>();
    for (const c of contacts) {
      if (c.districtId === 'all') continue;
      if (!map.has(c.districtId)) {
        map.set(c.districtId, {
          id: c.districtId,
          en: c.district_en,
          ta: c.district_ta,
          si: c.district_si,
        });
      }
    }
    return Array.from(map.values());
  }, [contacts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return contacts.filter((c) => {
      if (districtFilter !== 'all' && c.districtId !== districtFilter && c.districtId !== 'all') {
        return false;
      }
      if (opFilter === 'hotline') {
        if (c.operator !== 'hotline' && c.operator !== 'authority') return false;
      } else if (opFilter !== 'all' && c.operator !== opFilter) {
        return false;
      }
      if (q) {
        const hay = `${c.name_en} ${c.name_ta} ${c.name_si} ${c.district_en} ${c.district_ta} ${c.phone} ${c.altPhone ?? ''} ${c.address ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [contacts, districtFilter, opFilter, query]);

  const getName = (c: BusStationContact) =>
    currentLanguage === 'ta' ? c.name_ta : currentLanguage === 'si' ? c.name_si : c.name_en;
  const getDist = (c: BusStationContact) =>
    currentLanguage === 'ta'
      ? c.district_ta
      : currentLanguage === 'si'
        ? c.district_si
        : c.district_en;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/bus-schedule"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-busNavy hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t('nav.busSchedule')}</span>
          </Link>
          <h1 className="mt-1 flex items-center gap-2.5 text-2xl sm:text-3xl font-extrabold text-busNavy">
            <PhoneCall className="h-7 w-7 text-emerald-700" aria-hidden="true" />
            <span>{t('contacts.title')}</span>
          </h1>
          <p className="mt-1 text-sm text-slate-700">{t('contacts.subtitle')}</p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1.5 text-xs font-bold text-emerald-900">
          <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          <span>{t('contacts.verifiedSource')}</span>
        </span>
      </div>

      {/* Filters */}
      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-900">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-blue-200 bg-white p-4 shadow-sm grid gap-3 md:grid-cols-12 items-center">
        <div className="md:col-span-5 relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('contacts.searchPlaceholder')}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-3 text-sm text-slate-900"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            aria-label={t('bus.selectDistrict')}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-900"
          >
            <option value="all">{t('contacts.allDistricts')}</option>
            {districts.map((d) => (
              <option key={d.id} value={d.id}>
                {currentLanguage === 'ta' ? d.ta : currentLanguage === 'si' ? d.si : d.en}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-4 flex flex-wrap gap-1.5">
          {[
            { id: 'all' as const, label: t('bus.filterAll') },
            { id: 'sltb' as const, label: t('bus.filterSltb') },
            { id: 'private' as const, label: t('bus.filterPrivate') },
            { id: 'hotline' as const, label: t('contacts.hotlines') },
          ].map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setOpFilter(b.id)}
              className={`rounded-lg px-3 py-2 text-xs font-bold border transition-colors ${
                opFilter === b.id
                  ? 'bg-busNavy text-white border-busNavy'
                  : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-blue-50'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      {/* Contact Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm font-semibold text-slate-600">
          {t('contacts.empty')}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => {
            const isSltb = c.operator === 'sltb';
            const isPrivate = c.operator === 'private';
            const isHotline = c.operator === 'hotline' || c.operator === 'authority';
            const badgeClass = isSltb
              ? 'bg-vehicleMaroon text-white'
              : isPrivate
                ? 'bg-busNavy text-white'
                : 'bg-emerald-700 text-white';
            const badgeText = isSltb
              ? t('bus.filterSltb')
              : isPrivate
                ? t('bus.filterPrivate')
                : c.operator === 'authority'
                  ? 'RPTA'
                  : t('contacts.hotlineBadge');

            return (
              <article
                key={c.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${badgeClass}`}>
                      {isHotline ? (
                        <Building2 className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <Bus className="h-3 w-3" aria-hidden="true" />
                      )}
                      {badgeText}
                    </span>
                    <span className="text-xs font-bold text-slate-500">{getDist(c)}</span>
                  </div>

                  <h2 className="text-base font-extrabold text-slate-900 leading-snug">
                    {getName(c)}
                  </h2>

                  {c.address && (
                    <p className="text-xs text-slate-600">{c.address}</p>
                  )}

                  <div className="pt-1 space-y-1">
                    <p className="text-lg font-black text-busNavy tabular-nums tracking-tight">
                      {c.phone}
                    </p>
                    {c.altPhone && (
                      <p className="text-xs font-semibold text-slate-600 tabular-nums">
                        Alt: {c.altPhone}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <a
                    href={`tel:${c.phone.replace(/[^+\d]/g, '')}`}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 transition-colors"
                  >
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    <span>{t('contacts.callNow')}</span>
                  </a>
                  {c.altPhone && (
                    <a
                      href={`tel:${c.altPhone.replace(/[^+\d]/g, '')}`}
                      className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100"
                    >
                      {t('contacts.altBtn')}
                    </a>
                  )}
                </div>
                {c.source && (
                  <p className="mt-2 text-[10px] font-medium text-slate-400">
                    Source: {c.source}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}

      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
        {t('contacts.disclaimer')}
      </div>
    </div>
  );
}
