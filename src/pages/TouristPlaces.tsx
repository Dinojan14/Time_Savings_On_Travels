import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Compass } from 'lucide-react';
import { getDistricts, getTouristPlaces } from '../services/api';
import type { District, TouristPlace } from '../types';
import { useLanguage } from '../hooks/useLanguage';
import { getLocalizedName } from '../utils/time';
import { PlaceCard } from '../components/PlaceCard';

export default function TouristPlaces() {
  const { t } = useTranslation();
  const { currentLanguage } = useLanguage();

  const [districts, setDistricts] = useState<District[]>([]);
  const [districtId, setDistrictId] = useState('mullaitivu');
  const [places, setPlaces] = useState<TouristPlace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    let active = true;
    setError(null);
    getDistricts()
      .then((list) => {
        if (!active) return;
        setDistricts(list);
        if (list.length > 0 && !list.some((d) => d.id === districtId)) {
          const preferred = list.find((d) => d.hasFullData) || list[0];
          setDistrictId(preferred.id);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load districts.');
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retryTick]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    getTouristPlaces(districtId)
      .then((list) => {
        if (!active) return;
        setPlaces(list);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setPlaces([]);
        setError(err instanceof Error ? err.message : 'Unable to load tourist places.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [districtId, retryTick]);

  const selectedDistrict = districts.find((d) => d.id === districtId);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      <div>
        <h1 className="flex items-center gap-2.5 text-2xl sm:text-3xl font-extrabold text-touristPurple">
          <Compass className="h-7 w-7" aria-hidden="true" />
          <span>{t('tourist.title')}</span>
        </h1>
        <p className="mt-1 text-sm text-slate-700">{t('tourist.subtitle')}</p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-900"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setRetryTick((n) => n + 1)}
            className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-800"
          >
            Retry
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-purple-200 bg-white p-4 shadow-sm">
        <label htmlFor="tp-district" className="text-sm font-bold text-slate-800">
          {t('tourist.selectDistrict')}:
        </label>
        <select
          id="tp-district"
          value={districtId}
          onChange={(e) => setDistrictId(e.target.value)}
          disabled={districts.length === 0}
          className="w-full max-w-xs rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-900 disabled:opacity-60"
        >
          {districts.length === 0 ? (
            <option value="">No districts available</option>
          ) : (
            districts.map((d) => (
              <option key={d.id} value={d.id}>
                {getLocalizedName(d, currentLanguage)}
                {!d.hasFullData ? ' (Coming soon)' : ''}
              </option>
            ))
          )}
        </select>
      </div>

      {selectedDistrict && !selectedDistrict.hasFullData && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
          {t('app.comingSoon')}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl bg-white p-10 text-center text-sm font-semibold text-slate-600">
          Loading tourist places...
        </div>
      ) : places.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-10 text-center text-sm font-medium text-slate-700">
          {error
            ? 'Could not load tourist places right now. Please try again.'
            : districts.length === 0
              ? 'No tourist place records have been seeded in the database yet.'
              : t('app.comingSoon')}
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {places.map((tp) => (
            <PlaceCard key={tp.id} place={tp} />
          ))}
        </div>
      )}
    </div>
  );
}
