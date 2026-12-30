import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Ban,
  Bus as BusIcon,
  Car,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Eye,
  EyeOff,
  Link2,
  Lock,
  LogOut,
  MessageSquare,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Terminal,
  Trash2,
  Truck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { APP_ID } from '../config/app';
import { useAuth } from '../hooks/useAuth';
import { useLiveEvents } from '../hooks/useLiveEvents';
import {
  createFleetBus,
  createLinkedAdmin,
  createTouristPlace,
  deleteBus,
  deleteFleetBus,
  deleteLinkedAdmin,
  deleteTouristPlace,
  deleteVehicle,
  getAdminAppLinkStatus,
  getAllBusesForAdmin,
  getAllRoutes,
  getAllVehicles,
  getContactMessages,
  getDistricts,
  getFeedbackList,
  getFleet,
  getLinkedAdmins,
  getTouristPlaces,
  setBusStatus,
  updateBusLiveStatus,
  type AdminAppLinkStatus,
} from '../services/api';
import type {
  Bus,
  BusFleetItem,
  ContactMessage,
  District,
  FeedbackItem,
  Route,
  TouristPlace,
  User,
  Vehicle,
} from '../types';
import { FormField, inputBaseClass } from '../components/FormFields';

type Tab = 'timekeepers' | 'buses' | 'fleet' | 'vehicles' | 'tourist' | 'messages' | 'admins';

const loginSchema = z.object({
  email: z.string().email('Enter a valid admin email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const createAdminSchema = z.object({
  name: z.string().min(2, 'Admin name must be at least 2 characters'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  phone: z.string().optional(),
  stationName: z.string().optional(),
  licenseRef: z.string().optional(),
});

type CreateAdminFormValues = z.infer<typeof createAdminSchema>;

export default function AdminPortalLink() {
  const { user, allUsers, login, logout, refreshUsers, updateTimekeeperStatus } = useAuth();
  const [tab, setTab] = useState<Tab>('timekeepers');
  const [linkStatus, setLinkStatus] = useState<AdminAppLinkStatus | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [admins, setAdmins] = useState<User[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [buses, setBuses] = useState<Bus[]>([]);
  const [fleet, setFleet] = useState<BusFleetItem[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [touristPlaces, setTouristPlaces] = useState<TouristPlace[]>([]);
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [busFilter, setBusFilter] = useState<'all' | 'pending' | 'approved'>('all');
  const [liveReason, setLiveReason] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(null);
  const [copied, setCopied] = useState(false);
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Fleet form state
  const [fltName, setFltName] = useState('');
  const [fltNumber, setFltNumber] = useState('');
  const [fltOwner, setFltOwner] = useState('');
  const [fltPermit, setFltPermit] = useState('');
  const [fltOp, setFltOp] = useState<'private' | 'sltb'>('private');

  // Tourist place form state
  const [tpName, setTpName] = useState('');
  const [tpDistrict, setTpDistrict] = useState('mullaitivu');
  const [tpCategory, setTpCategory] = useState('Nature & Lagoon');
  const [tpDesc, setTpDesc] = useState('');

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: 'admin@travels.lk',
      password: 'password123',
    },
  });
  const createForm = useForm<CreateAdminFormValues>({
    resolver: zodResolver(createAdminSchema),
    defaultValues: { stationName: 'Master Admin Desk' },
  });

  const flash = useCallback((msg: string, isError = false) => {
    setToast({ msg, isError });
  }, []);

  const loadLinkStatus = useCallback(async () => {
    try {
      const status = await getAdminAppLinkStatus(APP_ID);
      setLinkStatus(status);
      setLinkError(null);
    } catch (err) {
      setLinkStatus(null);
      setLinkError(err instanceof Error ? err.message : 'Unable to verify app link.');
    }
  }, []);

  const loadAll = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    try {
      const [
        admData,
        status,
        dList,
        rList,
        bList,
        fList,
        vList,
        tpList,
        fbList,
        msgList,
      ] = await Promise.all([
        getLinkedAdmins(APP_ID),
        getAdminAppLinkStatus(APP_ID),
        getDistricts(),
        getAllRoutes(),
        getAllBusesForAdmin(),
        getFleet(),
        getAllVehicles(),
        getTouristPlaces(),
        getFeedbackList(),
        getContactMessages(),
        refreshUsers(),
      ]);
      setAdmins(admData.admins);
      setLinkStatus(status);
      setLinkError(null);
      setDistricts(dList);
      setRoutes(rList);
      setBuses(bList);
      setFleet(fList);
      setVehicles(vList);
      setTouristPlaces(tpList);
      setFeedback(fbList);
      setMessages(msgList);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Failed to load admin data.', true);
    }
  }, [user, refreshUsers, flash]);

  useEffect(() => {
    void loadLinkStatus();
  }, [loadLinkStatus]);

  useEffect(() => {
    if (user?.role === 'admin') {
      void loadAll();
    }
  }, [user?.role, loadAll]);

  useLiveEvents(
    ['buses:live', 'buses:changed', 'users:changed', 'vehicles:changed', 'tourist:changed'],
    () => {
      void loadLinkStatus();
      if (user?.role === 'admin') void loadAll();
    }
  );

  const routeMap = useMemo(() => new Map(routes.map((r) => [r.id, r])), [routes]);
  const timekeepers = useMemo(() => allUsers.filter((u) => u.role === 'timekeeper'), [allUsers]);
  const filteredBuses = useMemo(
    () => (busFilter === 'all' ? buses : buses.filter((b) => (b.status || 'approved') === busFilter)),
    [buses, busFilter]
  );

  const handleCopyAppId = async () => {
    try {
      await navigator.clipboard.writeText(APP_ID);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const runAction = async (fn: () => Promise<unknown>, okMsg: string) => {
    try {
      await fn();
      flash(okMsg);
      await loadAll();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Action failed.', true);
    }
  };

  const onLoginSubmit = async (values: LoginFormValues) => {
    setAuthError(null);
    try {
      const signed = await login(values.email, values.password);
      if (signed.role !== 'admin') {
        await logout();
        setAuthError('Restricted area: Admin role credentials are required.');
        return;
      }
      await loadLinkStatus();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign in failed.');
    }
  };

  const onCreateAdminSubmit = async (values: CreateAdminFormValues) => {
    try {
      const res = await createLinkedAdmin(APP_ID, {
        name: values.name,
        email: values.email,
        password: values.password,
        phone: values.phone || undefined,
        stationName: values.stationName || undefined,
        licenseRef: values.licenseRef || undefined,
      });
      flash(`Created admin "${res.user.name}" (${res.user.email}).`);
      createForm.reset({ stationName: 'Master Admin Desk' });
      await loadAll();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Could not create admin account.', true);
    }
  };

  const handleDeleteAdmin = async (target: User) => {
    setDeletingId(target.id);
    try {
      await deleteLinkedAdmin(APP_ID, target.id);
      flash(`Removed admin "${target.name}".`);
      await loadAll();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Could not remove admin account.', true);
    } finally {
      setDeletingId(null);
    }
  };

  const handleAddFleet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fltName.trim() || !fltNumber.trim() || !fltOwner.trim()) return;
    await runAction(
      () =>
        createFleetBus({
          busName: fltName.trim(),
          busNumber: fltNumber.trim(),
          ownerName: fltOwner.trim(),
          operator: fltOp,
          isAC: false,
          routePermitNo: fltPermit.trim() || undefined,
          stationDistrictId: user?.districtId || 'mullaitivu',
        }),
      'Bus added to Fleet Registry!'
    );
    setFltName('');
    setFltNumber('');
    setFltOwner('');
    setFltPermit('');
  };

  const handleAddTouristPlace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tpName.trim() || !tpDesc.trim()) return;
    await runAction(
      () =>
        createTouristPlace({
          districtId: tpDistrict,
          name_en: tpName.trim(),
          name_ta: tpName.trim(),
          name_si: tpName.trim(),
          description_en: tpDesc.trim(),
          category: tpCategory.trim() || 'Nature & Lagoon',
          photos: ['/images/hero-mullaitivu-coast.jpg'],
          lat: 9.2671,
          lng: 80.8142,
        }),
      'Tourist place added!'
    );
    setTpName('');
    setTpDesc('');
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <div className="rounded-3xl border border-slate-700 bg-slate-900 p-8 text-white shadow-2xl space-y-6">
          <div className="flex flex-col items-center text-center gap-3">
            <span className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-busNavy ring-2 ring-emerald-400 shadow-lg">
              <img
                src="/images/brand-logo.jpg"
                alt="Time Savings on Travels"
                className="h-full w-full rounded-full object-cover scale-[1.32]"
              />
            </span>
            <div>
              <h1 className="text-xl font-extrabold">Master Admin Control Portal</h1>
              <p className="mt-1 text-xs text-slate-300">
                Private Linked Admin Dashboard · M. Dinojan
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/90 px-3 py-1 text-[11px] font-mono text-purple-200 break-all">
                <Link2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {APP_ID}
              </span>
              {linkStatus?.linked ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Linked ({linkStatus.adminCount} admin{linkStatus.adminCount === 1 ? '' : 's'})
                </span>
              ) : linkError ? (
                <span className="rounded-full bg-red-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-red-300">
                  {linkError}
                </span>
              ) : null}
            </div>
          </div>

          {authError && (
            <div
              role="alert"
              className="rounded-xl border border-red-400/50 bg-red-950/70 px-4 py-2.5 text-xs font-semibold text-red-200"
            >
              {authError}
            </div>
          )}

          <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} noValidate className="space-y-4">
            <div className="[&_label]:text-slate-200">
              <FormField
                label="Admin Email"
                htmlFor="linked-adm-email"
                error={loginForm.formState.errors.email?.message}
              >
                <input
                  id="linked-adm-email"
                  type="email"
                  autoComplete="username"
                  placeholder="admin@travels.lk"
                  {...loginForm.register('email')}
                  className={inputBaseClass}
                />
              </FormField>
            </div>

            <div className="[&_label]:text-slate-200">
              <FormField
                label="Password"
                htmlFor="linked-adm-pass"
                error={loginForm.formState.errors.password?.message}
              >
                <input
                  id="linked-adm-pass"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••"
                  {...loginForm.register('password')}
                  className={inputBaseClass}
                />
              </FormField>
            </div>

            <button
              type="submit"
              disabled={loginForm.formState.isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-accentPurple px-5 py-3 text-sm font-bold text-white shadow hover:bg-purple-700 disabled:opacity-60"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>Sign In to Master Admin</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  const pendingTk = timekeepers.filter((u) => u.verificationStatus === 'pending').length;
  const pendingBus = buses.filter((b) => b.status === 'pending').length;
  const cancelledToday = buses.filter((b) => b.liveStatus === 'cancelled').length;

  const statCards = [
    { label: 'Pending Stations', count: pendingTk, cls: 'bg-amber-50 border-amber-300 text-amber-900' },
    { label: 'Pending Buses', count: pendingBus, cls: 'bg-purple-50 border-purple-200 text-purple-900' },
    { label: 'Cancelled Today', count: cancelledToday, cls: 'bg-red-50 border-red-200 text-red-900' },
    { label: 'Fleet Buses', count: fleet.length, cls: 'bg-blue-50 border-blue-200 text-busNavy' },
    { label: 'Rent Vehicles', count: vehicles.length, cls: 'bg-rose-50 border-rose-200 text-vehicleMaroon' },
    { label: 'Tourist Places', count: touristPlaces.length, cls: 'bg-emerald-50 border-emerald-200 text-emerald-900' },
    { label: 'Admins', count: admins.length, cls: 'bg-indigo-50 border-indigo-200 text-indigo-900' },
  ];

  const tabs: Array<{ id: Tab; label: string; icon: typeof Users }> = [
    { id: 'timekeepers', label: `Stations (${timekeepers.length})`, icon: Users },
    { id: 'buses', label: `Buses & Live (${buses.length})`, icon: BusIcon },
    { id: 'fleet', label: `Fleet (${fleet.length})`, icon: Truck },
    { id: 'vehicles', label: `Vehicles (${vehicles.length})`, icon: Car },
    { id: 'tourist', label: `Tourist (${touristPlaces.length})`, icon: Compass },
    { id: 'messages', label: `Messages (${messages.length + feedback.length})`, icon: MessageSquare },
    { id: 'admins', label: `Admins & App Link (${admins.length})`, icon: ShieldCheck },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      {/* Header / Linked App Status */}
      <div className="rounded-3xl border border-slate-700 bg-busNavy p-6 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 overflow-hidden rounded-full ring-2 ring-emerald-400">
              <img
                src="/images/brand-logo.jpg"
                alt="Logo"
                className="h-full w-full rounded-full object-cover scale-[1.32]"
              />
            </span>
            <div className="space-y-1">
              <h1 className="text-lg sm:text-2xl font-extrabold leading-tight">
                Master Admin Dashboard{' '}
                <span className="text-emerald-300 text-xs font-bold">(Linked Control)</span>
              </h1>
              <p className="text-xs text-blue-200">
                {user.name} ({user.email})
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[11px] text-purple-100">
                  <Link2 className="h-3 w-3" aria-hidden="true" />
                  {APP_ID}
                </span>
                <button
                  type="button"
                  onClick={handleCopyAppId}
                  className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold hover:bg-white/25"
                >
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  {copied ? 'Copied' : 'Copy ID'}
                </button>
                {linkStatus?.linked && (
                  <span className="rounded-full bg-emerald-500/20 border border-emerald-300/40 px-2 py-0.5 text-[11px] font-bold text-emerald-200">
                    ● Live Sync
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadAll()}
              className="inline-flex items-center gap-1 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-bold hover:bg-white/25"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh
            </button>
            <Link
              to="/admin"
              className="rounded-xl bg-accentPurple px-3 py-1.5 text-xs font-bold hover:bg-purple-700"
            >
              Standard Panel
            </Link>
            <Link
              to="/timekeeper"
              className="rounded-xl bg-white/15 px-3 py-1.5 text-xs font-bold hover:bg-white/25"
            >
              Timekeeper Desk
            </Link>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold hover:bg-red-700"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      </div>

      {toast && (
        <div
          role={toast.isError ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-sm font-bold shadow-sm ${
            toast.isError
              ? 'border-red-300 bg-red-50 text-red-900'
              : 'border-emerald-300 bg-emerald-50 text-emerald-900'
          }`}
        >
          <span>{toast.msg}</span>
          <button type="button" onClick={() => setToast(null)} aria-label="Dismiss notification">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* STATS GRID */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
        {statCards.map((c) => (
          <div key={c.label} className={`rounded-2xl border p-4 shadow-sm ${c.cls}`}>
            <p className="text-2xl font-black tabular-nums">{c.count}</p>
            <p className="mt-0.5 text-xs font-bold">{c.label}</p>
          </div>
        ))}
      </div>

      {/* TABS */}
      <div className="flex flex-wrap gap-2 border-b border-slate-300 pb-3">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors ${
              tab === id
                ? 'bg-busNavy text-white shadow'
                : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB: TIMEKEEPERS */}
      {tab === 'timekeepers' && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-100 text-xs font-bold uppercase text-slate-700">
              <tr>
                <th className="px-4 py-3">Station / Name</th>
                <th className="px-4 py-3">District</th>
                <th className="px-4 py-3">Type & Permit Ref</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {timekeepers.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{u.name}</p>
                    <p className="text-xs text-slate-500">
                      {u.email} · {u.phone || '—'}
                    </p>
                  </td>
                  <td className="px-4 py-3 capitalize font-semibold">
                    {u.districtId || '—'}
                    <p className="text-xs font-normal text-slate-500">{u.stationName || ''}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs font-bold uppercase text-busNavy">
                      {u.operatorType || 'both'}
                    </span>
                    <p className="font-mono text-xs text-slate-600">{u.licenseRef || '—'}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${
                        u.verificationStatus === 'approved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : u.verificationStatus === 'rejected'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {u.verificationStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() =>
                        void runAction(
                          () => updateTimekeeperStatus(u.id, 'approved'),
                          'Station / Timekeeper APPROVED!'
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void runAction(
                          () => updateTimekeeperStatus(u.id, 'rejected'),
                          'Station / Timekeeper rejected.'
                        )
                      }
                      className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                    >
                      Reject
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB: BUSES & LIVE */}
      {tab === 'buses' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'pending', 'approved'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setBusFilter(f)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize ${
                  busFilter === f
                    ? 'bg-busNavy text-white'
                    : 'border border-slate-300 bg-white text-slate-700'
                }`}
              >
                {f}
              </button>
            ))}
            <input
              value={liveReason}
              onChange={(e) => setLiveReason(e.target.value)}
              placeholder="Optional Travel On / Cancel note..."
              className="flex-1 min-w-[200px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
            />
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-100 text-xs font-bold uppercase text-slate-700">
                <tr>
                  <th className="px-4 py-3">Route & Bus Name</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">Live Status</th>
                  <th className="px-4 py-3 text-right">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBuses.map((b) => {
                  const live = b.liveStatus || 'scheduled';
                  const rowCls =
                    live === 'cancelled'
                      ? 'bg-red-50/70'
                      : live === 'departed'
                        ? 'bg-emerald-50/60'
                        : '';
                  return (
                    <tr key={b.id} className={rowCls}>
                      <td className="px-4 py-2.5">
                        <p className="font-bold text-slate-900">
                          {routeMap.get(b.routeId)?.label_en || b.routeId}
                        </p>
                        <p className="text-xs text-slate-600">
                          {b.busName || '—'}
                          {b.ownerName ? ` · Owner: ${b.ownerName}` : ''}
                          {b.liveReason ? ` · ${b.liveReason}` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-2.5 text-xs font-bold uppercase">
                        {b.operator} {b.isAC ? '· AC' : ''}
                      </td>
                      <td className="px-4 py-2.5 font-bold tabular-nums">
                        {b.actualDeparture || b.departure}
                      </td>
                      <td className="px-4 py-2.5">
                        {b.status === 'pending' && (
                          <span className="mr-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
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
                          {live}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap space-x-1">
                        {b.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() =>
                              void runAction(
                                () => setBusStatus(b.id, 'approved'),
                                'Bus timing approved & live!'
                              )
                            }
                            className="rounded-lg bg-purple-700 px-2 py-1 text-[11px] font-bold text-white"
                          >
                            Approve
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const reason = liveReason;
                            setLiveReason('');
                            void runAction(
                              () => updateBusLiveStatus(b.id, 'departed', user.name, reason),
                              'Live status updated to: departed'
                            );
                          }}
                          className="rounded-lg bg-emerald-700 px-2 py-1 text-[11px] font-bold text-white"
                        >
                          Travel On
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const reason = liveReason;
                            setLiveReason('');
                            void runAction(
                              () => updateBusLiveStatus(b.id, 'cancelled', user.name, reason),
                              'Live status updated to: cancelled'
                            );
                          }}
                          className="inline-flex items-center gap-0.5 rounded-lg bg-red-600 px-2 py-1 text-[11px] font-bold text-white"
                        >
                          <Ban className="h-3 w-3" aria-hidden="true" />
                          Cancel
                        </button>
                        {live !== 'scheduled' && (
                          <button
                            type="button"
                            onClick={() =>
                              void runAction(
                                () => updateBusLiveStatus(b.id, 'scheduled', user.name, ''),
                                'Live status reset to scheduled.'
                              )
                            }
                            className="inline-flex items-center gap-0.5 rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold text-slate-700"
                          >
                            <RotateCcw className="h-3 w-3" aria-hidden="true" />
                            Reset
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            void runAction(() => deleteBus(b.id), 'Bus timing deleted.')
                          }
                          className="rounded-lg bg-slate-800 px-2 py-1 text-[11px] font-bold text-white"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: FLEET REGISTRY */}
      {tab === 'fleet' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddFleet}
            className="grid gap-3 rounded-2xl border border-blue-200 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-6 items-end"
          >
            <input
              required
              value={fltName}
              onChange={(e) => setFltName(e.target.value)}
              placeholder="Bus Name (DTN Travels)"
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              required
              value={fltNumber}
              onChange={(e) => setFltNumber(e.target.value)}
              placeholder="Number (NP NC-4521)"
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              required
              value={fltOwner}
              onChange={(e) => setFltOwner(e.target.value)}
              placeholder="Owner Name"
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              value={fltPermit}
              onChange={(e) => setFltPermit(e.target.value)}
              placeholder="Permit No"
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <select
              value={fltOp}
              onChange={(e) => setFltOp(e.target.value === 'sltb' ? 'sltb' : 'private')}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
            >
              <option value="private">Private</option>
              <option value="sltb">SLTB / CTB</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-busNavy px-4 py-2 text-xs font-bold text-white hover:bg-blue-950"
            >
              <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Add Bus
            </button>
          </form>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-100 text-xs font-bold uppercase text-slate-700">
                <tr>
                  <th className="px-4 py-3">Bus Name</th>
                  <th className="px-4 py-3">Number</th>
                  <th className="px-4 py-3">Owner</th>
                  <th className="px-4 py-3">Permit & Validity</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {fleet.map((f) => (
                  <tr key={f.id}>
                    <td className="px-4 py-3 font-bold">
                      {f.busName}{' '}
                      <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] uppercase">
                        {f.operator}
                        {f.isAC ? ' · AC' : ''}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-busNavy">
                      {f.busNumber}
                    </td>
                    <td className="px-4 py-3">{f.ownerName}</td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {f.routePermitNo || '—'}{' '}
                      <span className="font-sans text-slate-500">
                        ({f.permitValidUntil || '—'})
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          void runAction(() => deleteFleetBus(f.id), 'Fleet bus removed.')
                        }
                        className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-bold text-white"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: VEHICLES */}
      {tab === 'vehicles' && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-100 text-xs font-bold uppercase text-slate-700">
              <tr>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vehicles.map((v) => (
                <tr key={v.id}>
                  <td className="px-4 py-3 font-bold">
                    {v.brand} {v.model} ({v.year}) · {v.type.toUpperCase()}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {v.ownerName}
                    <p className="text-slate-500">{v.ownerEmail}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{v.contact}</td>
                  <td className="px-4 py-3 font-bold text-vehicleMaroon">
                    LKR {Number(v.price).toLocaleString()} / {v.priceUnit || 'day'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        void runAction(() => deleteVehicle(v.id), 'Vehicle deleted.')
                      }
                      className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-bold text-white"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB: TOURIST PLACES */}
      {tab === 'tourist' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddTouristPlace}
            className="grid gap-3 rounded-2xl border border-purple-200 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4"
          >
            <input
              required
              value={tpName}
              onChange={(e) => setTpName(e.target.value)}
              placeholder="Place Name"
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <select
              value={tpDistrict}
              onChange={(e) => setTpDistrict(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
            >
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name_en}
                </option>
              ))}
            </select>
            <input
              value={tpCategory}
              onChange={(e) => setTpCategory(e.target.value)}
              placeholder="Category"
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="rounded-xl bg-touristPurple px-4 py-2 text-xs font-bold text-white"
            >
              + Add Place
            </button>
            <textarea
              required
              rows={2}
              value={tpDesc}
              onChange={(e) => setTpDesc(e.target.value)}
              placeholder="Short description..."
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:col-span-2 lg:col-span-4"
            />
          </form>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {touristPlaces.map((tp) => (
              <div
                key={tp.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={tp.photos?.[0] || '/images/hero-mullaitivu-coast.jpg'}
                    className="h-12 w-16 shrink-0 rounded-lg bg-slate-100 object-cover"
                    alt=""
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{tp.name_en}</p>
                    <p className="text-xs capitalize text-slate-500">
                      {tp.districtId} · {tp.photos?.length || 0} photos
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void runAction(() => deleteTouristPlace(tp.id), 'Tourist place removed.')
                  }
                  className="rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: MESSAGES & FEEDBACK */}
      {tab === 'messages' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <h2 className="text-base font-bold text-busNavy">
              Contact Messages ({messages.length})
            </h2>
            {messages.length === 0 ? (
              <p className="text-xs text-slate-500">No messages yet.</p>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                >
                  <p className="font-bold text-slate-900">
                    {m.subject} — {m.name}
                  </p>
                  <p className="text-slate-500">{m.email}</p>
                  <p className="text-slate-700">{m.message}</p>
                </div>
              ))
            )}
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <h2 className="text-base font-bold text-accentPurple">
              Passenger Feedback ({feedback.length})
            </h2>
            {feedback.length === 0 ? (
              <p className="text-xs text-slate-500">No feedback yet.</p>
            ) : (
              feedback.map((f) => (
                <div
                  key={f.id}
                  className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                >
                  <p className="font-bold text-slate-900">
                    ★ {f.rating}/5 · <span className="uppercase">{f.category}</span>
                  </p>
                  <p className="text-slate-700">{f.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB: ADMINS & APP LINK */}
      {tab === 'admins' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="lg:col-span-5 rounded-3xl border border-blue-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100 text-accentPurple">
                <UserPlus className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Create New Admin</h2>
                <p className="text-xs text-slate-500">
                  Adds an admin to SQLite without replacing{' '}
                  <span className="font-mono">admin@travels.lk</span>.
                </p>
              </div>
            </div>

            <form
              onSubmit={createForm.handleSubmit(onCreateAdminSubmit)}
              noValidate
              className="space-y-3.5"
            >
              <FormField
                label="Full Name"
                htmlFor="new-adm-name"
                error={createForm.formState.errors.name?.message}
              >
                <input
                  id="new-adm-name"
                  type="text"
                  placeholder="e.g. App Admin"
                  {...createForm.register('name')}
                  className={inputBaseClass}
                />
              </FormField>

              <FormField
                label="Email Address"
                htmlFor="new-adm-email"
                error={createForm.formState.errors.email?.message}
              >
                <input
                  id="new-adm-email"
                  type="email"
                  placeholder="newadmin@travels.lk"
                  {...createForm.register('email')}
                  className={inputBaseClass}
                />
              </FormField>

              <FormField
                label="Password"
                htmlFor="new-adm-pass"
                error={createForm.formState.errors.password?.message}
              >
                <div className="relative">
                  <input
                    id="new-adm-pass"
                    type={showCreatePassword ? 'text' : 'password'}
                    placeholder="Min 6 characters"
                    {...createForm.register('password')}
                    className={`${inputBaseClass} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCreatePassword((v) => !v)}
                    aria-label={showCreatePassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
                  >
                    {showCreatePassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </FormField>

              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label="Phone (optional)" htmlFor="new-adm-phone">
                  <input
                    id="new-adm-phone"
                    type="tel"
                    placeholder="0770000000"
                    {...createForm.register('phone')}
                    className={inputBaseClass}
                  />
                </FormField>
                <FormField label="License Ref (optional)" htmlFor="new-adm-lic">
                  <input
                    id="new-adm-lic"
                    type="text"
                    placeholder="ADMIN-002"
                    {...createForm.register('licenseRef')}
                    className={inputBaseClass}
                  />
                </FormField>
              </div>

              <FormField label="Desk / Station Name" htmlFor="new-adm-desk">
                <input
                  id="new-adm-desk"
                  type="text"
                  placeholder="Master Admin Desk"
                  {...createForm.register('stationName')}
                  className={inputBaseClass}
                />
              </FormField>

              <button
                type="submit"
                disabled={createForm.formState.isSubmitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-accentPurple px-5 py-2.5 text-sm font-bold text-white shadow hover:bg-purple-800 disabled:opacity-60"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                <span>Create Admin Account</span>
              </button>
            </form>
          </section>

          <section className="lg:col-span-7 space-y-6">
            <div className="rounded-3xl border border-blue-200 bg-white p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-slate-900">
                  Registered Admin Accounts ({admins.length})
                </h2>
                {linkStatus?.envAdminConfigured && (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
                    Env Admin Active
                  </span>
                )}
              </div>

              <div className="divide-y divide-slate-100">
                {admins.map((adm) => {
                  const isSelf = adm.id === user.id;
                  const isPrimary = adm.id === 'usr-admin';
                  return (
                    <div
                      key={adm.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">{adm.name}</span>
                          {isPrimary && (
                            <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-bold uppercase text-accentPurple">
                              Primary
                            </span>
                          )}
                          {isSelf && (
                            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold uppercase text-busNavy">
                              You
                            </span>
                          )}
                        </div>
                        <p className="break-all font-mono text-xs text-slate-600">{adm.email}</p>
                        <p className="text-[11px] text-slate-500">
                          {[adm.stationName, adm.phone, adm.licenseRef].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                      {!isPrimary && !isSelf && (
                        <button
                          type="button"
                          disabled={deletingId === adm.id}
                          onClick={() => void handleDeleteAdmin(adm)}
                          className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Terminal className="h-4 w-4 text-busNavy" aria-hidden="true" />
                <span>Standalone Server & CLI Setup</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Run{' '}
                <code className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[11px]">
                  admin/start-admin.bat
                </code>{' '}
                or{' '}
                <code className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[11px]">
                  npm run admin
                </code>{' '}
                for the standalone dashboard on port 3002, or{' '}
                <code className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[11px]">
                  npm run admin:create
                </code>{' '}
                to create an admin via CLI.
              </p>
              <pre className="overflow-x-auto rounded-xl bg-slate-900 p-3 text-[11px] leading-relaxed text-slate-100">
{`APP_ID=${APP_ID}
ADMIN_PORT=3002
ADMIN_NAME="Your Admin Name"
ADMIN_EMAIL="you@example.com"
ADMIN_PASSWORD="strong-password"`}
              </pre>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
