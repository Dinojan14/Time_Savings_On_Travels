import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Ban,
  Bus as BusIcon,
  Car,
  Check,
  CheckCircle2,
  Compass,
  Lock,
  Pencil,
  PlusCircle,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  createTouristPlace,
  deleteBus,
  deleteTouristPlace,
  deleteVehicle,
  getAllBusesForAdmin,
  getAllRoutes,
  getAllVehicles,
  getDistricts,
  getTouristPlaces,
  setBusStatus,
  updateBusLiveStatus,
} from '../services/api';
import type { Bus, District, Route, TouristPlace, Vehicle } from '../types';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { useLiveEvents } from '../hooks/useLiveEvents';
import { getLocalizedName } from '../utils/time';
import { FormField, inputBaseClass } from '../components/FormFields';

type Tab = 'timekeepers' | 'buses' | 'vehicles' | 'tourist';

export default function AdminPanel() {
  const { t } = useTranslation();
  const { user, allUsers, refreshUsers, updateTimekeeperStatus } = useAuth();
  const { currentLanguage } = useLanguage();

  const [tab, setTab] = useState<Tab>('timekeepers');
  const [districts, setDistricts] = useState<District[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [buses, setBuses] = useState<Bus[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [touristPlaces, setTouristPlaces] = useState<TouristPlace[]>([]);
  const [busFilter, setBusFilter] = useState<'all' | 'pending' | 'approved'>('all');
  const [liveNote, setLiveNote] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  // Add tourist place mini-form
  const [tpName, setTpName] = useState('');
  const [tpDistrict, setTpDistrict] = useState('mullaitivu');
  const [tpCategory, setTpCategory] = useState('Nature & Lagoon');
  const [tpDesc, setTpDesc] = useState('');
  const [tpLat, setTpLat] = useState('9.2671');
  const [tpLng, setTpLng] = useState('80.8142');

  const loadAll = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    const [dList, rList, bList, vList, tpList] = await Promise.all([
      getDistricts(),
      getAllRoutes(),
      getAllBusesForAdmin(),
      getAllVehicles(),
      getTouristPlaces(),
      refreshUsers(),
    ]);
    setDistricts(dList);
    setRoutes(rList);
    setBuses(bList);
    setVehicles(vList);
    setTouristPlaces(tpList);
  }, [user, refreshUsers]);

  useEffect(() => {
    if (user?.role === 'admin') {
      void loadAll();
    }
  }, [user?.role, loadAll]);

  useLiveEvents(
    ['buses:live', 'buses:changed', 'users:changed', 'vehicles:changed', 'tourist:changed'],
    () => {
      if (user?.role === 'admin') {
        void loadAll();
      }
    }
  );

  if (!user || user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-xl px-4 py-14">
        <div className="rounded-3xl border border-purple-200 bg-white p-8 text-center shadow-md space-y-4">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-purple-100 text-accentPurple">
            <Lock className="h-7 w-7" aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {t('admin.accessTitle')}
          </h1>
          <p className="text-sm text-slate-600">
            Authorized Master Admin access only. Please sign in through the private administrator portal.
          </p>
          <Link
            to="/admin-portal"
            className="inline-flex rounded-full bg-slate-900 px-6 py-2.5 text-sm font-bold text-white hover:bg-black"
          >
            {t('admin.goLogin')}
          </Link>
        </div>
      </div>
    );
  }

  const timekeepers = allUsers.filter((u) => u.role === 'timekeeper');
  const pendingTkCount = timekeepers.filter((t) => t.verificationStatus === 'pending').length;
  const pendingBusCount = buses.filter((b) => b.status === 'pending').length;
  const routeMap = new Map(routes.map((r) => [r.id, r]));

  const visibleBuses =
    busFilter === 'all'
      ? buses
      : buses.filter((b) => (b.status ?? 'approved') === busFilter);

  const handleAddTouristPlace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tpName.trim() || !tpDesc.trim()) return;
    await createTouristPlace({
      districtId: tpDistrict,
      name_en: tpName.trim(),
      name_ta: tpName.trim(),
      name_si: tpName.trim(),
      shortDesc_en: tpDesc.trim().slice(0, 110),
      description_en: tpDesc.trim(),
      category: tpCategory,
      lat: Number(tpLat) || 9.2671,
      lng: Number(tpLng) || 80.8142,
      photos: ['/images/hero-mullaitivu-coast.jpg', '/images/tourist-lighthouse-beach.jpg'],
      submittedBy: user.id,
    });
    setTpName('');
    setTpDesc('');
    setToast(t('admin.toastPlaceAdded'));
    await loadAll();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-busNavy via-accentPurple to-vehicleMaroon p-6 text-white shadow-lg">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl sm:text-3xl font-extrabold">
            <ShieldCheck className="h-7 w-7 text-emerald-300" aria-hidden="true" />
            <span>{t('admin.panelTitle')}</span>
          </h1>
          <p className="mt-1 text-sm text-white/90">
            {t('admin.panelSubtitle')}
          </p>
        </div>
        <div className="flex gap-3 text-center">
          <div className="rounded-xl bg-white/15 px-4 py-2 backdrop-blur">
            <p className="text-xl font-black">{pendingTkCount}</p>
            <p className="text-[11px] font-semibold">{t('admin.statPendingDrivers')}</p>
          </div>
          <div className="rounded-xl bg-white/15 px-4 py-2 backdrop-blur">
            <p className="text-xl font-black">{pendingBusCount}</p>
            <p className="text-[11px] font-semibold">{t('admin.statPendingBuses')}</p>
          </div>
          <div className="rounded-xl bg-white/15 px-4 py-2 backdrop-blur">
            <p className="text-xl font-black">{vehicles.length}</p>
            <p className="text-[11px] font-semibold">{t('admin.statVehicles')}</p>
          </div>
        </div>
      </div>

      {toast && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-900">
          {toast}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-300 pb-3">
        {[
          { id: 'timekeepers' as const, label: t('admin.tabTimekeepers', { count: timekeepers.length }), icon: Users },
          { id: 'buses' as const, label: t('admin.tabBuses', { count: buses.length }), icon: BusIcon },
          { id: 'vehicles' as const, label: t('admin.tabVehicles', { count: vehicles.length }), icon: Car },
          { id: 'tourist' as const, label: t('admin.tabTourist', { count: touristPlaces.length }), icon: Compass },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors ${
              tab === id
                ? 'bg-busNavy text-white shadow'
                : 'bg-white text-slate-800 border border-slate-300 hover:bg-slate-100'
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: Timekeepers Approval */}
      {tab === 'timekeepers' && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-100 text-xs font-bold uppercase text-slate-700">
              <tr>
                <th className="px-4 py-3">{t('admin.colApplicant')}</th>
                <th className="px-4 py-3">{t('admin.colStation')}</th>
                <th className="px-4 py-3">{t('admin.colOpRef')}</th>
                <th className="px-4 py-3">{t('timekeeper.colStatus')}</th>
                <th className="px-4 py-3 text-right">{t('admin.colVerify')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {timekeepers.map((tk) => (
                <tr key={tk.id}>
                  <td className="px-4 py-3.5">
                    <p className="font-bold text-slate-900">{tk.name}</p>
                    <p className="text-xs text-slate-500">{tk.email} · {tk.phone || '—'}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-semibold capitalize">{tk.districtId}</p>
                    <p className="text-xs text-slate-600">{tk.stationName}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="uppercase text-xs font-bold text-busNavy">{tk.operatorType}</span>
                    <p className="text-xs text-slate-600 font-mono">{tk.licenseRef}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${
                        tk.verificationStatus === 'approved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : tk.verificationStatus === 'rejected'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {tk.verificationStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          updateTimekeeperStatus(tk.id, 'approved');
                          setToast(t('admin.toastApproved', { name: tk.name }));
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('admin.approveBtn')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateTimekeeperStatus(tk.id, 'rejected');
                          setToast(t('admin.toastRejected', { name: tk.name }));
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('admin.rejectBtn')}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 2: Bus Timings */}
      {tab === 'buses' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex gap-2">
              {(['all', 'pending', 'approved'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setBusFilter(f)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize ${
                    busFilter === f ? 'bg-busNavy text-white' : 'bg-white border border-slate-300 text-slate-700'
                  }`}
                >
                  {f === 'all' ? t('admin.filterAll') : f === 'pending' ? t('admin.filterPending') : t('admin.filterApproved')}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={liveNote}
              onChange={(e) => setLiveNote(e.target.value)}
              placeholder={t('live.reasonPlaceholder')}
              className="flex-1 min-w-[200px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
            />
            <Link
              to="/timekeeper"
              className="inline-flex items-center gap-1.5 rounded-xl bg-busNavy px-4 py-2 text-xs font-bold text-white"
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              {t('admin.addBusTime')}
            </Link>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-100 text-xs font-bold uppercase text-slate-700">
                <tr>
                  <th className="px-4 py-3">{t('timekeeper.colRoute')}</th>
                  <th className="px-4 py-3">{t('timekeeper.colOperator')}</th>
                  <th className="px-4 py-3">{t('timekeeper.colTime')}</th>
                  <th className="px-4 py-3">{t('live.colLiveStatus')}</th>
                  <th className="px-4 py-3 text-right">{t('timekeeper.colAction')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleBuses.slice(0, 60).map((b) => {
                  const live = b.liveStatus ?? 'scheduled';
                  return (
                  <tr
                    key={b.id}
                    className={
                      live === 'cancelled'
                        ? 'bg-red-50/55'
                        : live === 'departed'
                          ? 'bg-emerald-50/45'
                          : ''
                    }
                  >
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-slate-900">
                        {routeMap.get(b.routeId)?.label_en ?? b.routeId}
                      </p>
                      <p className="text-xs text-slate-500">
                        {b.depot || '—'} {b.submittedByName ? `· by ${b.submittedByName}` : ''}
                        {b.liveReason ? ` · ${b.liveReason}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 text-xs font-bold uppercase">
                      {b.operator} {b.isAC ? '· AC' : ''}
                    </td>
                    <td className="px-4 py-2.5 font-bold tabular-nums">{b.departure}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-wrap items-center gap-1">
                        {b.status === 'pending' && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                            Pending
                          </span>
                        )}
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            live === 'departed'
                              ? 'bg-emerald-600 text-white'
                              : live === 'cancelled'
                                ? 'bg-red-600 text-white'
                                : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {live === 'departed'
                            ? t('live.departed')
                            : live === 'cancelled'
                              ? t('live.cancelled')
                              : t('live.scheduled')}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex justify-end gap-1.5 flex-wrap">
                        {b.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await setBusStatus(b.id, 'approved');
                              await loadAll();
                            }}
                            className="rounded-lg bg-purple-700 px-2 py-1 text-xs font-bold text-white"
                          >
                            {t('admin.approveBtn')}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            await updateBusLiveStatus(b.id, 'departed', user.name, liveNote);
                            setLiveNote('');
                            setToast(t('live.toastDeparted'));
                            await loadAll();
                          }}
                          title={t('live.travelOnBtn')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2 py-1 text-[11px] font-bold text-white hover:bg-emerald-800"
                        >
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          {t('live.travelOnBtn')}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await updateBusLiveStatus(b.id, 'cancelled', user.name, liveNote);
                            setLiveNote('');
                            setToast(t('live.toastCancelled'));
                            await loadAll();
                          }}
                          title={t('live.cancelTripBtn')}
                          className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-red-700"
                        >
                          <Ban className="h-3 w-3" aria-hidden="true" />
                          {t('live.cancelTripBtn')}
                        </button>
                        {live !== 'scheduled' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await updateBusLiveStatus(b.id, 'scheduled', user.name);
                              setToast(t('live.toastReset'));
                              await loadAll();
                            }}
                            aria-label={t('live.resetBtn')}
                            className="rounded-lg border border-slate-300 bg-white p-1 text-slate-700"
                          >
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteBus(b.id);
                            setToast(t('admin.toastBusDeleted'));
                            await loadAll();
                          }}
                          className="rounded-lg bg-slate-800 p-1.5 text-white hover:bg-black"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Vehicles */}
      {tab === 'vehicles' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <Link
              to="/vehicle-rent/register"
              className="inline-flex items-center gap-1.5 rounded-xl bg-vehicleMaroon px-4 py-2 text-xs font-bold text-white"
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              {t('admin.addVehicle')}
            </Link>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-100 text-xs font-bold uppercase text-slate-700">
                <tr>
                  <th className="px-4 py-3">{t('admin.colVehicle')}</th>
                  <th className="px-4 py-3">{t('admin.colOwner')}</th>
                  <th className="px-4 py-3">{t('admin.colPrice')}</th>
                  <th className="px-4 py-3 text-right">{t('timekeeper.colAction')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {vehicles.map((v) => (
                  <tr key={v.id}>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      {v.brand} {v.model} ({v.year}) · {v.type.toUpperCase()}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-semibold text-slate-800">{v.ownerName}</p>
                      <p className="text-slate-500">{v.ownerEmail}</p>
                    </td>
                    <td className="px-4 py-3 font-bold text-vehicleMaroon">
                      LKR {v.price.toLocaleString()} / {v.priceUnit ?? 'day'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Link
                          to={`/vehicle-rent/edit/${v.id}`}
                          className="rounded-lg bg-amber-100 p-1.5 text-amber-900"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteVehicle(v.id);
                            setToast(t('admin.toastVehicleDeleted'));
                            await loadAll();
                          }}
                          className="rounded-lg bg-red-600 p-1.5 text-white"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: Tourist Places */}
      {tab === 'tourist' && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddTouristPlace}
            className="rounded-2xl border border-purple-200 bg-white p-5 shadow-sm space-y-4"
          >
            <h2 className="text-base font-bold text-touristPurple">
              {t('admin.addTouristHeading')}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <FormField label={t('admin.placeName')} htmlFor="adm-tp-name">
                <input id="adm-tp-name" value={tpName} onChange={(e) => setTpName(e.target.value)} className={inputBaseClass} placeholder="e.g. Chundikulam Sanctuary" />
              </FormField>
              <FormField label={t('timekeeper.district')} htmlFor="adm-tp-dist">
                <select id="adm-tp-dist" value={tpDistrict} onChange={(e) => setTpDistrict(e.target.value)} className={inputBaseClass}>
                  {districts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {getLocalizedName(d, currentLanguage)}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label={t('admin.category')} htmlFor="adm-tp-cat">
                <input id="adm-tp-cat" value={tpCategory} onChange={(e) => setTpCategory(e.target.value)} className={inputBaseClass} />
              </FormField>
              <div className="grid grid-cols-2 gap-2">
                <FormField label="Lat" htmlFor="adm-tp-lat">
                  <input id="adm-tp-lat" value={tpLat} onChange={(e) => setTpLat(e.target.value)} className={inputBaseClass} />
                </FormField>
                <FormField label="Lng" htmlFor="adm-tp-lng">
                  <input id="adm-tp-lng" value={tpLng} onChange={(e) => setTpLng(e.target.value)} className={inputBaseClass} />
                </FormField>
              </div>
            </div>
            <FormField label={t('admin.description')} htmlFor="adm-tp-desc">
              <textarea id="adm-tp-desc" rows={2} value={tpDesc} onChange={(e) => setTpDesc(e.target.value)} className={inputBaseClass} />
            </FormField>
            <button type="submit" className="rounded-xl bg-touristPurple px-5 py-2 text-sm font-bold text-white hover:bg-purple-900">
              {t('admin.addTouristBtn')}
            </button>
          </form>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {touristPlaces.map((tp) => (
              <div
                key={tp.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={tp.photos[0]}
                    alt={tp.name_en}
                    className="h-12 w-16 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {getLocalizedName(tp, currentLanguage)}
                    </p>
                    <p className="text-xs text-slate-500 capitalize">{tp.districtId} · {tp.photos.length} photos</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteTouristPlace(tp.id);
                    setToast(t('admin.toastPlaceRemoved'));
                    await loadAll();
                  }}
                  className="rounded-lg bg-red-50 p-2 text-red-700 hover:bg-red-100 shrink-0"
                  aria-label="Delete tourist place"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
