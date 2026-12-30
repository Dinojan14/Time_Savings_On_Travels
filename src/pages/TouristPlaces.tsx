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

  useEffect(() => {
    getDistricts().then(setDistricts);
  }, []);

  useEffect(() => {
    setLoading(true);
    getTouristPlaces(districtId).then((list) => {
      setPlaces(list);
      setLoading(false);
    });
  }, [districtId]);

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

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-purple-200 bg-white p-4 shadow-sm">
        <label htmlFor="tp-district" className="text-sm font-bold text-slate-800">
          {t('tourist.selectDistrict')}:
        </label>
        <select
          id="tp-district"
          value={districtId}
          onChange={(e) => setDistrictId(e.target.value)}
          className="w-full max-w-xs rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-900"
        >
          {districts.map((d) => (
            <option key={d.id} value={d.id}>
              {getLocalizedName(d, currentLanguage)}
              {!d.hasFullData ? ' (Coming soon)' : ''}
            </option>
          ))}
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
          {t('app.comingSoon')}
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
