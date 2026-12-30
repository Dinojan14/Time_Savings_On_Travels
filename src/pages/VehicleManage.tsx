import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Car,
  CheckCircle2,
  Eye,
  Lock,
  LogIn,
  Pencil,
  PlusCircle,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  deleteVehicle,
  getAllPlaces,
  getAllVehicles,
  getVehiclesByOwner,
} from '../services/api';
import type { Place, Vehicle } from '../types';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { getLocalizedName } from '../utils/time';

export default function VehicleManage() {
  const { t } = useTranslation();
  const { currentLanguage } = useLanguage();
  const { user } = useAuth();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const isAdmin = user?.role === 'admin';

  const loadData = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [list, placeList] = await Promise.all([
      isAdmin ? getAllVehicles() : getVehiclesByOwner(user.id, user.email),
      getAllPlaces(),
    ]);
    setVehicles(list);
    setPlaces(placeList);
    setLoading(false);
  }, [user, isAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const placeMap = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return vehicles;
    return vehicles.filter(
      (v) =>
        v.brand.toLowerCase().includes(q) ||
        v.model.toLowerCase().includes(q) ||
        v.ownerName.toLowerCase().includes(q) ||
        v.ownerEmail.toLowerCase().includes(q) ||
        v.type.toLowerCase().includes(q)
    );
  }, [vehicles, search]);

  const handleDelete = async (v: Vehicle) => {
    if (
      !window.confirm(
        t('vehicle.confirmDelete', { model: `${v.brand} ${v.model}` })
      )
    ) {
      return;
    }
    const ok = await deleteVehicle(v.id);
    if (ok) {
      setToast(t('vehicle.deletedMsg'));
      await loadData();
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-14">
        <div className="rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-md space-y-4">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-vehicleMaroon">
            <Lock className="h-7 w-7" aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {t('vehicle.loginRequiredTitle')}
          </h1>
          <p className="text-sm text-slate-600">{t('vehicle.loginRequiredDesc')}</p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-full bg-accentPurple px-6 py-2.5 text-sm font-bold text-white hover:bg-purple-800"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>{t('auth.loginBtn')}</span>
            </Link>
            <Link
              to="/register"
              className="rounded-full border border-slate-300 bg-slate-50 px-6 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-100"
            >
              {t('auth.registerBtn')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-vehicleMaroon">
              {isAdmin ? t('vehicle.adminTitle') : t('vehicle.manageTitle')}
            </h1>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                isAdmin
                  ? 'bg-purple-100 text-accentPurple'
                  : 'bg-blue-100 text-busNavy'
              }`}
            >
              {isAdmin && <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />}
              {isAdmin ? t('vehicle.adminBadge') : t('vehicle.ownerBadge')}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-700">
            {user.email} · {filtered.length} vehicles
          </p>
        </div>

        <Link
          to="/vehicle-rent/register"
          className="inline-flex items-center gap-2 rounded-xl bg-vehicleMaroon px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-red-950"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          <span>{t('vehicle.addNewVehicle')}</span>
        </Link>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* Search bar */}
      <div className="relative max-w-md">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('vehicle.searchManagePlaceholder')}
          className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 shadow-sm focus:border-vehicleMaroon focus:outline-none"
        />
      </div>

      {loading ? (
        <div className="rounded-2xl bg-white p-10 text-center text-sm font-semibold text-slate-600">
          Loading listings...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/90 p-10 text-center space-y-3">
          <Car className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-700">
            {t('vehicle.noOwnedVehicles')}
          </p>
          <Link
            to="/vehicle-rent/register"
            className="inline-flex items-center gap-2 rounded-xl bg-vehicleMaroon px-4 py-2 text-xs font-bold text-white"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>{t('vehicle.addNewVehicle')}</span>
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-100 text-xs font-bold uppercase tracking-wider text-slate-700">
              <tr>
                <th className="px-4 py-3.5">Vehicle</th>
                <th className="px-4 py-3.5">Type / AC</th>
                <th className="px-4 py-3.5">Owner</th>
                <th className="px-4 py-3.5">Location</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((v) => {
                const place = placeMap.get(v.placeId);
                return (
                  <tr key={v.id} className="hover:bg-rose-50/30 transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={v.photos[0] || '/images/vehicle-car-sedan.jpg'}
                          alt={v.model}
                          className="h-12 w-16 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                        <div>
                          <p className="text-xs font-bold uppercase text-vehicleMaroon">
                            {v.brand} · {v.year}
                          </p>
                          <p className="font-bold text-slate-900">{v.model}</p>
                          <p className="text-xs text-slate-500">
                            {t('vehicle.photosCount', { count: v.photos.length })} ·{' '}
                            {t('vehicle.seatsCount', { count: v.seats })}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-block rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold uppercase text-vehicleMaroon">
                        {v.type}
                      </span>{' '}
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-xs font-bold ${
                          v.isAC
                            ? 'bg-sky-100 text-sky-900'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {v.isAC ? 'AC' : 'Non-AC'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{v.ownerName}</p>
                      <p className="text-xs text-slate-500">{v.ownerEmail}</p>
                      <p className="text-xs text-slate-600">{v.contact}</p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      {place ? getLocalizedName(place, currentLanguage) : v.placeId}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-vehicleMaroon whitespace-nowrap">
                      LKR {v.price.toLocaleString()} / {v.priceUnit ?? 'day'}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/vehicle-rent/${v.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
                          title={t('vehicle.viewFullDetails')}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        <Link
                          to={`/vehicle-rent/edit/${v.id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-200"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('vehicle.editBtn')}</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(v)}
                          className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('vehicle.deleteBtn')}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
