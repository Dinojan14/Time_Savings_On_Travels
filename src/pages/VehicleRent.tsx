import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Car, PlusCircle, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import {
  deleteVehicle,
  getAllPlaces,
  getDistricts,
  getVehicles,
  type VehicleFilters,
} from '../services/api';
import type { District, Place, Vehicle } from '../types';
import { useLanguage } from '../hooks/useLanguage';
import { useAuth } from '../hooks/useAuth';
import { getLocalizedName } from '../utils/time';
import { FilterBar } from '../components/FilterBar';
import { VehicleCard } from '../components/VehicleCard';

export default function VehicleRent() {
  const { t } = useTranslation();
  const { currentLanguage } = useLanguage();
  const { user } = useAuth();

  const [districts, setDistricts] = useState<District[]>([]);
  const [allPlaces, setAllPlaces] = useState<Place[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [filters, setFilters] = useState<VehicleFilters>({
    districtId: 'mullaitivu',
    placeId: 'all',
    type: 'all',
    minSeats: 0,
    ac: 'all',
    maxPrice: undefined,
  });

  const loadVehicles = useCallback(async (f: VehicleFilters) => {
    setLoading(true);
    setError(null);
    try {
      const list = await getVehicles(f);
      setVehicles(list);
    } catch (err) {
      setVehicles([]);
      setError(err instanceof Error ? err.message : 'Unable to load vehicles.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMeta = useCallback(async () => {
    try {
      const [dList, pList] = await Promise.all([getDistricts(), getAllPlaces()]);
      setDistricts(dList);
      setAllPlaces(pList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load districts.');
    }
  }, []);

  useEffect(() => {
    void loadMeta();
    void loadVehicles(filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const placeMap = useMemo(() => new Map(allPlaces.map((p) => [p.id, p])), [allPlaces]);
  const selectedDistrict = districts.find((d) => d.id === filters.districtId);

  const handleDistrictChange = (districtId: string) => {
    const next = { ...filters, districtId, placeId: 'all' };
    setFilters(next);
    loadVehicles(next);
  };

  const handleReset = () => {
    const next: VehicleFilters = {
      districtId: filters.districtId,
      placeId: 'all',
      type: 'all',
      minSeats: 0,
      ac: 'all',
      maxPrice: undefined,
    };
    setFilters(next);
    loadVehicles(next);
  };

  const handleDeleteVehicle = async (vehicle: Vehicle) => {
    if (
      !window.confirm(
        t('vehicle.confirmDelete', { model: `${vehicle.brand} ${vehicle.model}` })
      )
    ) {
      return;
    }
    await deleteVehicle(vehicle.id);
    loadVehicles(filters);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl sm:text-3xl font-extrabold text-vehicleMaroon">
            <Car className="h-7 w-7" aria-hidden="true" />
            <span>{t('vehicle.title')}</span>
          </h1>
          <p className="mt-1 text-sm text-slate-700">{t('vehicle.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user && (
            <Link
              to="/vehicle-rent/manage"
              className="inline-flex items-center gap-2 rounded-xl border border-rose-300 bg-white px-4 py-2.5 text-sm font-bold text-vehicleMaroon shadow-sm hover:bg-rose-50 transition-colors"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>
                {user.role === 'admin' ? t('nav.adminPanel') : t('nav.manageVehicles')}
              </span>
            </Link>
          )}
          <Link
            to="/vehicle-rent/register"
            className="inline-flex items-center gap-2 rounded-xl bg-vehicleMaroon px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-red-950 transition-colors"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>{t('vehicle.registerCta')}</span>
          </Link>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-900"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => {
              void loadMeta();
              void loadVehicles(filters);
            }}
            className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-800"
          >
            Retry
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-white p-4 shadow-sm">
        <div className="flex flex-1 min-w-[220px] items-center gap-3">
          <label
            htmlFor="veh-district"
            className="text-sm font-bold text-slate-800 whitespace-nowrap"
          >
            {t('vehicle.selectDistrict')}:
          </label>
          <select
            id="veh-district"
            value={filters.districtId}
            onChange={(e) => handleDistrictChange(e.target.value)}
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

        <button
          type="button"
          onClick={() => setMobileFiltersOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-100 px-4 py-2 text-sm font-bold text-slate-800 lg:hidden"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>{t('vehicle.mobileFiltersBtn')}</span>
        </button>
      </div>

      {selectedDistrict && !selectedDistrict.hasFullData && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
          {t('app.comingSoon')}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <aside className="hidden lg:block lg:col-span-3">
          <FilterBar
            districts={districts}
            filters={filters}
            onChange={setFilters}
            onApply={() => loadVehicles(filters)}
            onReset={handleReset}
          />
        </aside>

        <div className="lg:col-span-9">
          {loading ? (
            <div className="rounded-2xl bg-white p-10 text-center text-sm font-semibold text-slate-600 shadow-sm">
              Loading vehicles...
            </div>
          ) : vehicles.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white/90 p-10 text-center">
              <Car className="mx-auto mb-3 h-10 w-10 text-slate-400" aria-hidden="true" />
              <h2 className="text-lg font-bold text-slate-900">
                {error
                  ? 'Could not load vehicles right now'
                  : districts.length === 0
                    ? 'Database is waiting for initial data'
                    : t('vehicle.emptyTitle')}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {error
                  ? error
                  : districts.length === 0
                    ? 'Run the seed script or sync your database to load districts and vehicles.'
                    : t('vehicle.emptyDesc')}
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {vehicles.map((v) => (
                <VehicleCard
                  key={v.id}
                  vehicle={v}
                  place={placeMap.get(v.placeId)}
                  onDelete={handleDeleteVehicle}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-slate-900/50 backdrop-blur-sm lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={t('vehicle.filtersTitle')}
        >
          <div className="max-h-[85vh] w-full overflow-y-auto rounded-t-3xl bg-appBg p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-base font-bold text-slate-900">
                {t('vehicle.filtersTitle')}
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="rounded-full bg-white p-2 text-slate-700 shadow"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <FilterBar
              districts={districts}
              filters={filters}
              onChange={setFilters}
              onApply={() => {
                loadVehicles(filters);
                setMobileFiltersOpen(false);
              }}
              onReset={() => {
                handleReset();
                setMobileFiltersOpen(false);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
