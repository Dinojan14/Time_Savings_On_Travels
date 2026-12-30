import { useTranslation } from 'react-i18next';
import { Filter, RotateCcw } from 'lucide-react';
import type { District } from '../types';
import { useLanguage } from '../hooks/useLanguage';
import { getLocalizedName } from '../utils/time';
import type { VehicleFilters } from '../services/api';

type Props = {
  districts: District[];
  filters: VehicleFilters;
  onChange: (next: VehicleFilters) => void;
  onApply: () => void;
  onReset: () => void;
};

export function FilterBar({
  districts,
  filters,
  onChange,
  onApply,
  onReset,
}: Props) {
  const { t } = useTranslation();
  const { currentLanguage } = useLanguage();

  const activeDistrict = districts.find((d) => d.id === filters.districtId);

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Filter className="h-4 w-4 text-vehicleMaroon" aria-hidden="true" />
          <span>{t('vehicle.filtersTitle')}</span>
        </h2>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-vehicleMaroon"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('vehicle.resetBtn')}</span>
        </button>
      </div>

      {activeDistrict && activeDistrict.places.length > 0 && (
        <div>
          <label
            htmlFor="veh-place"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600"
          >
            {t('vehicle.selectPlace')}
          </label>
          <select
            id="veh-place"
            value={filters.placeId ?? 'all'}
            onChange={(e) => onChange({ ...filters, placeId: e.target.value })}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          >
            <option value="all">{t('vehicle.allPlaces')}</option>
            {activeDistrict.places.map((p) => (
              <option key={p.id} value={p.id}>
                {getLocalizedName(p, currentLanguage)}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
          {t('vehicle.vehicleType')}
        </span>
        <div className="grid grid-cols-2 gap-2">
          {(['all', 'car', 'van', 'bus'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => onChange({ ...filters, type })}
              className={`rounded-xl px-3 py-2 text-xs font-semibold border transition-colors ${
                (filters.type ?? 'all') === type
                  ? 'border-vehicleMaroon bg-vehicleMaroon text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {type === 'all'
                ? t('vehicle.typeAll')
                : type === 'car'
                  ? t('vehicle.typeCar')
                  : type === 'van'
                    ? t('vehicle.typeVan')
                    : t('vehicle.typeBus')}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label
          htmlFor="veh-seats"
          className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600"
        >
          {t('vehicle.seatCapacity')}
        </label>
        <select
          id="veh-seats"
          value={filters.minSeats ?? 0}
          onChange={(e) =>
            onChange({ ...filters, minSeats: Number(e.target.value) })
          }
          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
        >
          <option value={0}>{t('vehicle.anySeats')}</option>
          <option value={4}>4+</option>
          <option value={8}>8+</option>
          <option value={14}>14+</option>
          <option value={25}>25+</option>
          <option value={40}>40+</option>
        </select>
      </div>

      <div>
        <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
          {t('vehicle.acFilter')}
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {(['all', 'ac', 'non-ac'] as const).map((acOpt) => (
            <button
              key={acOpt}
              type="button"
              onClick={() => onChange({ ...filters, ac: acOpt })}
              className={`rounded-xl px-2 py-2 text-xs font-semibold border transition-colors ${
                (filters.ac ?? 'all') === acOpt
                  ? 'border-vehicleMaroon bg-vehicleMaroon text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {acOpt === 'all'
                ? t('bus.filterAll')
                : acOpt === 'ac'
                  ? t('bus.filterAC')
                  : t('bus.filterNonAC')}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label
          htmlFor="veh-price"
          className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600"
        >
          {t('vehicle.maxPrice')}
        </label>
        <input
          id="veh-price"
          type="number"
          min={0}
          step={500}
          placeholder="e.g. 20000"
          value={filters.maxPrice || ''}
          onChange={(e) =>
            onChange({
              ...filters,
              maxPrice: e.target.value ? Number(e.target.value) : undefined,
            })
          }
          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
        />
      </div>

      <button
        type="button"
        onClick={onApply}
        className="w-full rounded-xl bg-vehicleMaroon px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-red-950 transition-colors"
      >
        {t('vehicle.findBtn')}
      </button>
    </div>
  );
}
