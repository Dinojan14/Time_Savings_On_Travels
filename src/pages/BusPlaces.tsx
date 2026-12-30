import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Bus, MapPin } from 'lucide-react';
import { getDistricts } from '../services/api';
import type { District } from '../types';
import { useLanguage } from '../hooks/useLanguage';
import { getLocalizedName } from '../utils/time';

export default function BusPlaces() {
  const { t } = useTranslation();
  const { currentLanguage } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const [districts, setDistricts] = useState<District[]>([]);
  const [error, setError] = useState<string | null>(null);
  const selectedDistrictId = searchParams.get('district') || 'mullaitivu';

  useEffect(() => {
    let active = true;
    getDistricts()
      .then((list) => {
        if (active) setDistricts(list);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load districts.');
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedDistrict = districts.find((d) => d.id === selectedDistrictId);
  const gatewayDistricts = districts.filter(
    (d) => d.id === 'kilinochchi' || d.id === 'jaffna' || d.id === 'vavuniya'
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-8">
      <div>
        <h1 className="flex items-center gap-2.5 text-2xl sm:text-3xl font-extrabold text-busNavy">
          <MapPin className="h-7 w-7" aria-hidden="true" />
          <span>{t('bus.placesTitle')}</span>
        </h1>
        <p className="mt-1 text-sm text-slate-700">{t('bus.placesSubtitle')}</p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-900">
          {error}
        </div>
      )}

      <section className="rounded-2xl border border-blue-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-700">
          {t('bus.districts25')}
        </h2>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
          {districts.map((d) => {
            const active = d.id === selectedDistrictId;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setSearchParams({ district: d.id })}
                aria-pressed={active}
                className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs sm:text-sm font-bold border transition-all ${
                  active
                    ? 'bg-vehicleMaroon text-white border-vehicleMaroon shadow'
                    : d.hasFullData
                      ? 'bg-blue-50 text-busNavy border-blue-200 hover:bg-blue-100'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span className="truncate">{getLocalizedName(d, currentLanguage)}</span>
                {d.hasFullData && (
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      active ? 'bg-emerald-300' : 'bg-emerald-600'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {selectedDistrict && (
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-slate-900">
            {t('bus.mainPlacesIn', {
              district: getLocalizedName(selectedDistrict, currentLanguage),
            })}
          </h2>

          {!selectedDistrict.hasFullData && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
              {t('app.comingSoon')}
            </div>
          )}

          {selectedDistrict.places.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {selectedDistrict.places.map((place) => (
                <article
                  key={place.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-slate-900">
                        {getLocalizedName(place, currentLanguage)}
                      </h3>
                      <Bus className="h-4 w-4 shrink-0 text-busNavy" aria-hidden="true" />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {place.lat.toFixed(4)}, {place.lng.toFixed(4)}
                    </p>
                  </div>

                  <Link
                    to={`/bus-schedule?from=${place.id}`}
                    className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-busNavy px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-950 transition-colors"
                  >
                    <span>{t('bus.viewBuses')}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </article>
              ))}
            </div>
          )}

          {selectedDistrict.id === 'mullaitivu' && (
            <div className="pt-4">
              <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-600">
                {t('bus.connectedGateways')}
              </h3>
              <div className="flex flex-wrap gap-2.5">
                {gatewayDistricts
                  .flatMap((gd) => gd.places)
                  .map((gp) => (
                    <Link
                      key={gp.id}
                      to={`/bus-schedule?from=${gp.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:border-busNavy hover:text-busNavy"
                    >
                      <MapPin className="h-3.5 w-3.5 text-busNavy" aria-hidden="true" />
                      <span>{getLocalizedName(gp, currentLanguage)}</span>
                    </Link>
                  ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
