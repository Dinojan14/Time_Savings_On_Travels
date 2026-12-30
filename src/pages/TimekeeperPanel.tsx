import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Ban,
  Bus as BusIcon,
  CheckCircle2,
  Clock,
  ListChecks,
  Lock,
  PlusCircle,
  Radio,
  RotateCcw,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  createBus,
  createFleetBus,
  deleteBus,
  deleteFleetBus,
  getAllBusesForAdmin,
  getAllRoutes,
  getBusesBySubmitter,
  getDistricts,
  getFleet,
  updateBusLiveStatus,
} from '../services/api';
import type { Bus, BusFleetItem, District, Route } from '../types';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { useLiveEvents } from '../hooks/useLiveEvents';
import { getLocalizedField, getLocalizedName } from '../utils/time';
import { FormField, inputBaseClass } from '../components/FormFields';

type TkTab = 'dispatch' | 'fleet' | 'schedule';

export default function TimekeeperPanel() {
  const { currentLanguage } = useLanguage();
  const { t } = useTranslation();
  const { user, registerTimekeeper } = useAuth();

  const [tab, setTab] = useState<TkTab>('dispatch');
  const [districts, setDistricts] = useState<District[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [myBuses, setMyBuses] = useState<Bus[]>([]);
  const [dispatchBuses, setDispatchBuses] = useState<Bus[]>([]);
  const [fleet, setFleet] = useState<BusFleetItem[]>([]);

  // Turn Dispatch Controls
  const [dispatchRouteFilter, setDispatchRouteFilter] = useState('mtv-jaf-ptk');
  const [dispatchReason, setDispatchReason] = useState('');
  const [selectedFleetByBus, setSelectedFleetByBus] = useState<Record<string, string>>({});
  const [actualTimeByBus, setActualTimeByBus] = useState<Record<string, string>>({});

  const [notice, setNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Guest Station Application Form
  const [appName, setAppName] = useState('');
  const [appEmail, setAppEmail] = useState('');
  const [appPassword, setAppPassword] = useState('');
  const [appPhone, setAppPhone] = useState('');
  const [appDistrict, setAppDistrict] = useState('mullaitivu');
  const [appStation, setAppStation] = useState('');
  const [appOpType, setAppOpType] = useState<'private' | 'sltb'>('private');
  const [appLicense, setAppLicense] = useState('');
  const [appSubmittedOk, setAppSubmittedOk] = useState(false);

  // Fleet Form
  const [fltName, setFltName] = useState('');
  const [fltNumber, setFltNumber] = useState('');
  const [fltOwner, setFltOwner] = useState('');
  const [fltPermit, setFltPermit] = useState('');
  const [fltValid, setFltValid] = useState('2027-12-31');
  const [fltAC, setFltAC] = useState(false);
  const [fltOp, setFltOp] = useState<'private' | 'sltb'>('private');

  // Add Timetable Form
  const [routeId, setRouteId] = useState('mtv-jaf-ptk');
  const [operator, setOperator] = useState<'private' | 'sltb'>('private');
  const [departure, setDeparture] = useState('09:50');
  const [returnDeparture, setReturnDeparture] = useState('');
  const [isAC, setIsAC] = useState(false);
  const [tolerance, setTolerance] = useState(10);
  const [busName, setBusName] = useState('');
  const [busNumber, setBusNumber] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [routePermitNo, setRoutePermitNo] = useState('');
  const [permitValidUntil, setPermitValidUntil] = useState('2027-12-31');
  const [depot, setDepot] = useState('');
  const [note, setNote] = useState('');

  const loadData = useCallback(async () => {
    const [dList, rList] = await Promise.all([getDistricts(), getAllRoutes()]);
    setDistricts(dList);
    setRoutes(rList);
    if (user && (user.role === 'timekeeper' || user.role === 'admin')) {
      const [allB, submitted, flt] = await Promise.all([
        getAllBusesForAdmin(),
        getBusesBySubmitter(user.id),
        getFleet(),
      ]);
      const stationOp = user.operatorType;
      const approved = allB.filter((b) => {
        if ((b.status ?? 'approved') !== 'approved') return false;
        if (user.role === 'timekeeper' && stationOp && stationOp !== 'both') {
          return b.operator === stationOp;
        }
        return true;
      });
      setDispatchBuses(approved);
      setMyBuses(submitted);
      setFleet(flt);
      if (stationOp === 'sltb') {
        setOperator('sltb');
        setFltOp('sltb');
      } else if (stationOp === 'private') {
        setOperator('private');
        setFltOp('private');
      }
    } else {
      setDispatchBuses([]);
      setMyBuses([]);
      setFleet([]);
    }
  }, [user]);

  useEffect(() => {
    if (user?.stationName) setDepot(user.stationName);
  }, [user?.id, user?.stationName]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useLiveEvents(['buses:live', 'buses:changed'], () => {
    if (user && (user.role === 'timekeeper' || user.role === 'admin')) {
      void loadData();
    }
  });

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setAppSubmittedOk(false);
    if (!appName || !appEmail || appPassword.length < 6 || !appStation || !appLicense) {
      setFormError(t('timekeeper.appMissing'));
      return;
    }
    try {
      await registerTimekeeper({
        name: appName,
        email: appEmail,
        password: appPassword,
        phone: appPhone,
        districtId: appDistrict,
        stationName: appStation,
        operatorType: appOpType,
        licenseRef: appLicense,
      });
      setAppSubmittedOk(true);
      setAppName('');
      setAppEmail('');
      setAppPassword('');
      setAppPhone('');
      setAppStation('');
      setAppLicense('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Application failed.');
    }
  };

  const handleLiveDispatch = async (
    bus: Bus,
    status: 'departed' | 'cancelled' | 'scheduled'
  ) => {
    if (!user) return;
    setNotice(null);
    setFormError(null);
    const chosenFleetId = selectedFleetByBus[bus.id] || bus.assignedBusId;
    const chosenActual = actualTimeByBus[bus.id] || bus.actualDeparture || bus.departure;
    await updateBusLiveStatus(bus.id, status, user.name, dispatchReason, {
      assignedBusId: chosenFleetId || undefined,
      actualDeparture: status === 'departed' ? chosenActual : undefined,
    });
    const fltItem = fleet.find((f) => f.id === chosenFleetId);
    setNotice(
      status === 'departed'
        ? `Confirmed Travel On: ${fltItem?.busName ?? bus.busName ?? 'Bus'} @ ${chosenActual}`
        : status === 'cancelled'
          ? t('live.toastCancelled')
          : t('live.toastReset')
    );
    setDispatchReason('');
    await loadData();
  };

  const handleAddFleet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !fltName.trim() || !fltNumber.trim() || !fltOwner.trim()) {
      setFormError('Bus name, bus number, and owner name are required.');
      return;
    }
    setFormError(null);
    await createFleetBus({
      busName: fltName.trim(),
      busNumber: fltNumber.trim(),
      ownerName: fltOwner.trim(),
      operator:
        user.role === 'timekeeper' && user.operatorType && user.operatorType !== 'both'
          ? user.operatorType
          : fltOp,
      isAC: fltAC,
      routePermitNo: fltPermit.trim() || undefined,
      permitValidUntil: fltValid || undefined,
      stationDistrictId: user.districtId || 'mullaitivu',
      routeId: dispatchRouteFilter !== 'all' ? dispatchRouteFilter : undefined,
    });
    setNotice(`Added "${fltName.trim()}" (${fltNumber.trim()}) to Fleet Registry.`);
    setFltName('');
    setFltNumber('');
    setFltOwner('');
    setFltPermit('');
    await loadData();
  };

  const handleSubmitBus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setNotice(null);
    setFormError(null);
    if (!departure) {
      setFormError(t('timekeeper.selectDepError'));
      return;
    }
    await createBus({
      routeId,
      operator:
        user.role === 'timekeeper' && user.operatorType && user.operatorType !== 'both'
          ? user.operatorType
          : operator,
      departure,
      returnDeparture: returnDeparture.trim() || undefined,
      isAC,
      toleranceMinutes: tolerance,
      busName: busName.trim() || undefined,
      busNumber: busNumber.trim() || undefined,
      ownerName: ownerName.trim() || undefined,
      routePermitNo: routePermitNo.trim() || undefined,
      permitValidUntil: permitValidUntil || undefined,
      depot: depot.trim() || user.stationName || undefined,
      note: note.trim() || undefined,
      specialDayNote: true,
      submittedBy: user.id,
      submittedByName: user.name,
      status: 'approved',
    });
    setNotice(t('timekeeper.publishedLive'));
    setBusName('');
    setBusNumber('');
    setOwnerName('');
    setRoutePermitNo('');
    setReturnDeparture('');
    setNote('');
    await loadData();
  };

  // Guest / non-timekeeper view -> Apply or Sign In (Strict Approval Gate!)
  if (!user || (user.role !== 'timekeeper' && user.role !== 'admin')) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
        <div className="rounded-3xl bg-busNavy p-6 sm:p-8 text-white shadow-lg">
          <h1 className="flex items-center gap-2.5 text-2xl sm:text-3xl font-extrabold">
            <BusIcon className="h-7 w-7 text-emerald-300" aria-hidden="true" />
            <span>{t('timekeeper.guestTitle')}</span>
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-blue-100">
            Separate login portals for <strong>Private Bus Stands</strong> and <strong>SLTB / CTB Depots</strong> across Mullaitivu, Vavuniya, Jaffna, and all 25 districts. New station accounts must be approved by the administrator before signing in.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-busNavy hover:bg-blue-50"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>{t('timekeeper.signInBtn')}</span>
            </Link>
          </div>
        </div>

        {appSubmittedOk && (
          <div
            role="status"
            className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-5 text-sm font-bold text-emerald-950 space-y-1"
          >
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" aria-hidden="true" />
              <span>Station / Timekeeper application submitted successfully!</span>
            </p>
            <p className="text-xs font-medium text-emerald-800">
              Your account is locked in <strong>Pending Approval</strong> status. Once the Master Admin verifies your station details &amp; permit reference, you can sign in using your email and password.
            </p>
          </div>
        )}

        <form
          onSubmit={handleApply}
          className="rounded-2xl border border-blue-200 bg-white p-6 shadow-sm space-y-4"
        >
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <UserPlus className="h-5 w-5 text-busNavy" aria-hidden="true" />
            <span>Register New Bus Station / Timekeeper (Private or SLTB)</span>
          </h2>
          {formError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800">
              {formError}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={t('timekeeper.fullName')} htmlFor="tk-name">
              <input id="tk-name" value={appName} onChange={(e) => setAppName(e.target.value)} className={inputBaseClass} placeholder="e.g. R. Kannan (Mullaitivu Stand)" />
            </FormField>
            <FormField label={t('timekeeper.phone')} htmlFor="tk-phone">
              <input id="tk-phone" value={appPhone} onChange={(e) => setAppPhone(e.target.value)} className={inputBaseClass} placeholder="0771234567" />
            </FormField>
            <FormField label="Station Login Email" htmlFor="tk-email">
              <input id="tk-email" type="email" value={appEmail} onChange={(e) => setAppEmail(e.target.value)} className={inputBaseClass} placeholder="station.private@travels.lk" />
            </FormField>
            <FormField label="Unique Station Password" htmlFor="tk-pass">
              <input id="tk-pass" type="password" value={appPassword} onChange={(e) => setAppPassword(e.target.value)} className={inputBaseClass} placeholder="Min 6 characters" />
            </FormField>
            <FormField label={t('timekeeper.district')} htmlFor="tk-dist">
              <select id="tk-dist" value={appDistrict} onChange={(e) => setAppDistrict(e.target.value)} className={inputBaseClass}>
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {getLocalizedName(d, currentLanguage)}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label={t('timekeeper.stationDepot')} htmlFor="tk-station">
              <input id="tk-station" value={appStation} onChange={(e) => setAppStation(e.target.value)} className={inputBaseClass} placeholder="e.g. Mullaitivu Private Stand" />
            </FormField>
            <FormField label="Separate Station Type" htmlFor="tk-op">
              <select id="tk-op" value={appOpType} onChange={(e) => setAppOpType(e.target.value as 'private' | 'sltb')} className={inputBaseClass}>
                <option value="private">Private Bus Stand Account</option>
                <option value="sltb">SLTB / CTB Depot Account</option>
              </select>
            </FormField>
            <FormField label="Route Permit / Depot ID Ref" htmlFor="tk-lic">
              <input id="tk-lic" value={appLicense} onChange={(e) => setAppLicense(e.target.value)} className={inputBaseClass} placeholder="e.g. RPTA-NP-MTV-PVT-02" />
            </FormField>
          </div>
          <button type="submit" className="w-full rounded-xl bg-busNavy px-5 py-3 text-sm font-bold text-white hover:bg-blue-950">
            Submit Station Account for Admin Approval
          </button>
        </form>
      </div>
    );
  }

  const routeMap = new Map(routes.map((r) => [r.id, r]));
  const filteredDispatch =
    dispatchRouteFilter === 'all'
      ? dispatchBuses
      : dispatchBuses.filter((b) => b.routeId === dispatchRouteFilter);

  const isLockedOp =
    user.role === 'timekeeper' && user.operatorType && user.operatorType !== 'both';

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-busNavy p-6 text-white shadow-md">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold">{user.stationName || t('timekeeper.panelTitle')}</h1>
            <span
              className={`rounded-full px-3 py-0.5 text-xs font-extrabold uppercase ${
                user.operatorType === 'sltb'
                  ? 'bg-rose-500 text-white'
                  : user.operatorType === 'private'
                    ? 'bg-indigo-400 text-slate-950'
                    : 'bg-emerald-400 text-slate-950'
              }`}
            >
              {user.operatorType === 'sltb'
                ? 'SLTB / CTB Station'
                : user.operatorType === 'private'
                  ? 'Private Bus Stand'
                  : 'All Stations'}
            </span>
          </div>
          <p className="mt-1 text-sm text-blue-100">
            {user.name} · District: <strong className="capitalize">{user.districtId || 'mullaitivu'}</strong> · {fleet.length} Fleet Buses
          </p>
        </div>

        {user.role === 'admin' && (
          <Link
            to="/admin"
            className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-busNavy hover:bg-blue-50"
          >
            {t('timekeeper.openAdminBtn')}
          </Link>
        )}
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}
      {formError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
          {formError}
        </div>
      )}

      {/* 3 Station Control Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-300 pb-3">
        {[
          { id: 'dispatch' as const, label: `Live Turn Dispatch (${filteredDispatch.length})`, icon: Radio },
          { id: 'fleet' as const, label: `Bus Fleet Registry (${fleet.length})`, icon: ListChecks },
          { id: 'schedule' as const, label: 'Add New Timetable Turn', icon: PlusCircle },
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

      {/* TAB 1: LIVE TURN DISPATCH */}
      {tab === 'dispatch' && (
        <section className="rounded-2xl border-2 border-emerald-300 bg-white p-5 sm:p-6 shadow-md space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-busNavy">
                Select Route → Pick Today&apos;s Bus Turn → Confirm Travel On
              </h2>
              <p className="text-xs text-slate-600">
                Passengers immediately see the <strong>Bus Name</strong> (e.g. DTN Travels) &amp; departure status without exposing owner name.
              </p>
            </div>
            <select
              value={dispatchRouteFilter}
              onChange={(e) => setDispatchRouteFilter(e.target.value)}
              aria-label={t('timekeeper.route')}
              className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800"
            >
              <option value="all">All Routes</option>
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  {getLocalizedField(r, 'label', currentLanguage) || r.label_en}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            value={dispatchReason}
            onChange={(e) => setDispatchReason(e.target.value)}
            placeholder="Optional note (e.g. Left stand 5 min late / Breakdown — trip cancelled)"
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900"
          />

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2.5">Turn Time</th>
                  <th className="px-3 py-2.5">Assign Today&apos;s Bus (Fleet)</th>
                  <th className="px-3 py-2.5">Actual Start</th>
                  <th className="px-3 py-2.5">Live Status</th>
                  <th className="px-3 py-2.5 text-right">Dispatch</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDispatch.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-sm text-slate-500">
                      No scheduled turns found for this route and station type. Try switching route filter to &quot;All Routes&quot;.
                    </td>
                  </tr>
                ) : (
                  filteredDispatch.map((b) => {
                    const live = b.liveStatus ?? 'scheduled';
                    const opFleet = fleet.filter((f) => f.operator === b.operator);
                    const pickedId = selectedFleetByBus[b.id] ?? b.assignedBusId ?? '';
                    const actualTime = actualTimeByBus[b.id] ?? b.actualDeparture ?? b.departure;
                    return (
                      <tr
                        key={`disp-${b.id}`}
                        className={
                          live === 'cancelled'
                            ? 'bg-red-50/60'
                            : live === 'departed'
                              ? 'bg-emerald-50/50'
                              : ''
                        }
                      >
                        <td className="px-3 py-2.5">
                          <p className="text-base font-black text-busNavy tabular-nums">{b.departure}</p>
                          <p className="text-[11px] text-slate-500">
                            {routeMap.get(b.routeId)?.label_en.split('(')[0]}
                          </p>
                          <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                            {b.operator} {b.isAC ? '· AC' : ''}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 min-w-[200px]">
                          <select
                            value={pickedId}
                            onChange={(e) =>
                              setSelectedFleetByBus((prev) => ({ ...prev, [b.id]: e.target.value }))
                            }
                            aria-label="Assign bus turn"
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900"
                          >
                            <option value="">
                              {b.busName ? `${b.busName} (${b.busNumber || '—'})` : 'Select Bus...'}
                            </option>
                            {opFleet.map((f) => (
                              <option key={f.id} value={f.id}>
                                {f.busName} ({f.busNumber})
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-2.5">
                          <input
                            type="time"
                            value={actualTime}
                            onChange={(e) =>
                              setActualTimeByBus((prev) => ({ ...prev, [b.id]: e.target.value }))
                            }
                            aria-label="Actual starting time"
                            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-bold tabular-nums"
                          />
                        </td>
                        <td className="px-3 py-2.5">
                          {live === 'departed' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-bold text-white">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Travel On
                            </span>
                          ) : live === 'cancelled' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-bold text-white">
                              <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                              Cancelled
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                              <Clock className="h-3 w-3" aria-hidden="true" />
                              Scheduled
                            </span>
                          )}
                          {b.liveReason && (
                            <span className="mt-1 block text-[11px] text-slate-600">{b.liveReason}</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex justify-end gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => handleLiveDispatch(b, 'departed')}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Travel On
                            </button>
                            <button
                              type="button"
                              onClick={() => handleLiveDispatch(b, 'cancelled')}
                              className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                            >
                              <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                              Cancel
                            </button>
                            {live !== 'scheduled' && (
                              <button
                                type="button"
                                onClick={() => handleLiveDispatch(b, 'scheduled')}
                                title="Reset"
                                className="inline-flex items-center rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-100"
                              >
                                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 2: BUS FLEET REGISTRY (Bus Name, Number, Owner, Permit, Validity) */}
      {tab === 'fleet' && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddFleet}
            className="rounded-2xl border border-blue-200 bg-white p-6 shadow-sm space-y-4"
          >
            <h2 className="text-lg font-bold text-busNavy">
              Register Bus in Station Fleet Database
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FormField label="Bus Name (shown to passengers)" htmlFor="flt-name">
                <input id="flt-name" value={fltName} onChange={(e) => setFltName(e.target.value)} className={inputBaseClass} placeholder="e.g. DTN Travels" />
              </FormField>
              <FormField label="Bus Number" htmlFor="flt-num">
                <input id="flt-num" value={fltNumber} onChange={(e) => setFltNumber(e.target.value)} className={inputBaseClass} placeholder="e.g. NP NC-4521" />
              </FormField>
              <FormField label="Owner Name (private)" htmlFor="flt-own">
                <input id="flt-own" value={fltOwner} onChange={(e) => setFltOwner(e.target.value)} className={inputBaseClass} placeholder="e.g. M. Dinojan" />
              </FormField>
              <FormField label="Route Permit Number" htmlFor="flt-perm">
                <input id="flt-perm" value={fltPermit} onChange={(e) => setFltPermit(e.target.value)} className={inputBaseClass} placeholder="e.g. RPTA-NP-MTV-099" />
              </FormField>
              <FormField label="Permit Valid Until" htmlFor="flt-val">
                <input id="flt-val" type="date" value={fltValid} onChange={(e) => setFltValid(e.target.value)} className={inputBaseClass} />
              </FormField>
              {!isLockedOp && (
                <FormField label="Operator Type" htmlFor="flt-op">
                  <select id="flt-op" value={fltOp} onChange={(e) => setFltOp(e.target.value as 'private' | 'sltb')} className={inputBaseClass}>
                    <option value="private">Private</option>
                    <option value="sltb">SLTB / CTB</option>
                  </select>
                </FormField>
              )}
            </div>
            <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-800 cursor-pointer">
              <input type="checkbox" checked={fltAC} onChange={(e) => setFltAC(e.target.checked)} className="h-4 w-4 rounded" />
              <span>Air Conditioned (AC)</span>
            </label>
            <button type="submit" className="block rounded-xl bg-busNavy px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-950">
              Save Bus to Fleet Database
            </button>
          </form>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-100 text-xs font-bold uppercase text-slate-700">
                <tr>
                  <th className="px-4 py-3">Bus Name</th>
                  <th className="px-4 py-3">Number</th>
                  <th className="px-4 py-3">Owner (Private)</th>
                  <th className="px-4 py-3">Permit &amp; Validity</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {fleet.map((f) => (
                  <tr key={f.id}>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      {f.busName}
                      <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] uppercase font-bold text-slate-700">
                        {f.operator} {f.isAC ? '· AC' : ''}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-busNavy">{f.busNumber}</td>
                    <td className="px-4 py-3 text-slate-700">{f.ownerName}</td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-mono font-semibold text-slate-800">{f.routePermitNo || '—'}</p>
                      <p className="text-slate-500">Valid: {f.permitValidUntil || '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteFleetBus(f.id);
                          setNotice(`Removed ${f.busName} from fleet.`);
                          await loadData();
                        }}
                        className="rounded-lg bg-red-50 p-1.5 text-red-700 hover:bg-red-100"
                        aria-label="Delete fleet bus"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: ADD NEW TIMETABLE TURN */}
      {tab === 'schedule' && (
        <div className="space-y-6">
          <form
            onSubmit={handleSubmitBus}
            className="rounded-2xl border border-blue-200 bg-white p-6 shadow-sm space-y-4"
          >
            <h2 className="flex items-center gap-2 text-lg font-bold text-busNavy">
              <PlusCircle className="h-5 w-5" aria-hidden="true" />
              <span>{t('timekeeper.addBusHeading')}</span>
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FormField label={t('timekeeper.route')} htmlFor="tb-route">
                <select id="tb-route" value={routeId} onChange={(e) => setRouteId(e.target.value)} className={inputBaseClass}>
                  {routes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {getLocalizedField(r, 'label', currentLanguage) || r.label_en}
                    </option>
                  ))}
                </select>
              </FormField>
              {!isLockedOp && (
                <FormField label={t('timekeeper.operator')} htmlFor="tb-op">
                  <select id="tb-op" value={operator} onChange={(e) => setOperator(e.target.value as 'private' | 'sltb')} className={inputBaseClass}>
                    <option value="private">{t('bus.filterPrivate')}</option>
                    <option value="sltb">{t('bus.filterSltb')}</option>
                  </select>
                </FormField>
              )}
              <FormField label="Start Departure Time" htmlFor="tb-dep">
                <input id="tb-dep" type="time" value={departure} onChange={(e) => setDeparture(e.target.value)} className={inputBaseClass} />
              </FormField>
              <FormField label="Return Departure Time (Optional)" htmlFor="tb-ret">
                <input id="tb-ret" type="time" value={returnDeparture} onChange={(e) => setReturnDeparture(e.target.value)} className={inputBaseClass} />
              </FormField>
              <FormField label="Bus Name (e.g. DTN Travels)" htmlFor="tb-bname">
                <input id="tb-bname" value={busName} onChange={(e) => setBusName(e.target.value)} className={inputBaseClass} placeholder="e.g. Dino Travels" />
              </FormField>
              <FormField label="Bus Number" htmlFor="tb-num">
                <input id="tb-num" value={busNumber} onChange={(e) => setBusNumber(e.target.value)} className={inputBaseClass} placeholder="e.g. NP NC-4521" />
              </FormField>
              <FormField label="Owner Name (Private)" htmlFor="tb-own">
                <input id="tb-own" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} className={inputBaseClass} />
              </FormField>
              <FormField label="Route Permit No" htmlFor="tb-perm">
                <input id="tb-perm" value={routePermitNo} onChange={(e) => setRoutePermitNo(e.target.value)} className={inputBaseClass} />
              </FormField>
              <FormField label="Permit Valid Until" htmlFor="tb-val">
                <input id="tb-val" type="date" value={permitValidUntil} onChange={(e) => setPermitValidUntil(e.target.value)} className={inputBaseClass} />
              </FormField>
              <FormField label={t('timekeeper.depot')} htmlFor="tb-depot">
                <input id="tb-depot" value={depot} onChange={(e) => setDepot(e.target.value)} className={inputBaseClass} />
              </FormField>
              <FormField label={t('timekeeper.tolerance')} htmlFor="tb-tol">
                <input id="tb-tol" type="number" min={0} max={30} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} className={inputBaseClass} />
              </FormField>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-800 cursor-pointer">
                <input type="checkbox" checked={isAC} onChange={(e) => setIsAC(e.target.checked)} className="h-4 w-4 rounded" />
                <span>{t('timekeeper.acCheckbox')}</span>
              </label>
              <input
                type="text"
                placeholder={t('timekeeper.notePlaceholder')}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="flex-1 min-w-[220px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
              />
            </div>
            <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-busNavy px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-950">
              <Clock className="h-4 w-4" aria-hidden="true" />
              <span>{t('timekeeper.submitBusBtn')}</span>
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <h2 className="text-base font-bold text-slate-900">
              {t('timekeeper.myTimings', { count: myBuses.length })}
            </h2>
            {myBuses.length === 0 ? (
              <p className="text-sm text-slate-600">{t('timekeeper.emptyTimings')}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600">
                    <tr>
                      <th className="px-3 py-2">{t('timekeeper.colRoute')}</th>
                      <th className="px-3 py-2">Bus Name</th>
                      <th className="px-3 py-2">{t('timekeeper.colTime')}</th>
                      <th className="px-3 py-2 text-right">{t('timekeeper.colAction')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {myBuses.map((b) => (
                      <tr key={b.id}>
                        <td className="px-3 py-2.5 font-semibold text-slate-800">
                          {routeMap.get(b.routeId)?.label_en ?? b.routeId}
                          {b.note && <span className="block text-xs text-slate-500">{b.note}</span>}
                        </td>
                        <td className="px-3 py-2.5 font-bold text-busNavy">{b.busName || b.operator.toUpperCase()}</td>
                        <td className="px-3 py-2.5 font-bold tabular-nums">{b.departure}</td>
                        <td className="px-3 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteBus(b.id);
                              await loadData();
                            }}
                            className="rounded-lg bg-red-50 p-1.5 text-red-700 hover:bg-red-100"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
