import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { DayPicker } from 'react-day-picker';
import { format } from 'date-fns';
import {
  ArrowLeftRight,
  Ban,
  Bus as BusIcon,
  Calendar,
  CheckCircle2,
  Clock,
  List,
  LocateFixed,
  MapPin,
  Navigation,
  PhoneCall,
  Route as RouteIcon,
} from 'lucide-react';
import {
  estimateStopTime,
  getAllPlaces,
  getAllRoutes,
  getBusesByDistrict,
  getBusesByPlace,
  getBusesByRoute,
  getDistricts,
  getRoutesBetween,
} from '../services/api';
import type { Bus, District, Place, Route } from '../types';
import { useLanguage } from '../hooks/useLanguage';
import { useGeolocation } from '../hooks/useGeolocation';
import { useLiveEvents } from '../hooks/useLiveEvents';
import { findNearestPlace } from '../utils/distance';
import { getLocalizedField, getLocalizedName, timeToMinutes } from '../utils/time';
import { BusTable, type BusWithRoute } from '../components/BusTable';
import { ErrorBoundary } from '../components/ErrorBoundary';

const RouteMap = lazy(() => import('../components/RouteMap'));

export default function BusSchedule() {
  const { t } = useTranslation();
  const { currentLanguage } = useLanguage();
  const [searchParams] = useSearchParams();
  const geo = useGeolocation();

  const [districts, setDistricts] = useState<District[]>([]);
  const [allPlaces, setAllPlaces] = useState<Place[]>([]);
  const [allRoutes, setAllRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [preferredTime, setPreferredTime] = useState('');
  const [showFullList, setShowFullList] = useState(false);
  const [locationBanner, setLocationBanner] = useState<string | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [startDistrictId, setStartDistrictId] = useState('mullaitivu');
  const [startPlaceId, setStartPlaceId] = useState('mullaitivu');
  const [endDistrictId, setEndDistrictId] = useState('jaffna');
  const [endPlaceId, setEndPlaceId] = useState('jaffna');

  const [matchingRoutes, setMatchingRoutes] = useState<Route[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string>('');
  const [routeBuses, setRouteBuses] = useState<Bus[]>([]);
  const [fullDistrictBuses, setFullDistrictBuses] = useState<Array<Bus & { route: Route }>>([]);
  const [stopArrivalMode, setStopArrivalMode] = useState(false);
  const [filterStopByDest, setFilterStopByDest] = useState(false);
  const [stopArrivals, setStopArrivals] = useState<
    Array<Bus & { route: Route; passingTime: string; isEstimated: boolean }>
  >([]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [dList, pList, rList] = await Promise.all([
          getDistricts(),
          getAllPlaces(),
          getAllRoutes(),
        ]);
        if (!active) return;
        setDistricts(dList);
        setAllPlaces(pList);
        setAllRoutes(rList);

        const paramFrom = searchParams.get('from');
        if (paramFrom) {
          const found = pList.find((p) => p.id === paramFrom);
          if (found) {
            setStartDistrictId(found.districtId);
            setStartPlaceId(found.id);
          }
        }
        setLoadError(null);
      } catch (err) {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Unable to load schedule data.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    async function loadRoutes() {
      const routes = await getRoutesBetween(startPlaceId, endPlaceId);
      if (!active) return;
      setMatchingRoutes(routes);
      if (routes.length > 0) {
        setSelectedRouteId((prev) =>
          routes.some((r) => r.id === prev) ? prev : routes[0].id
        );
      } else {
        setSelectedRouteId('');
        setRouteBuses([]);
      }
    }
    loadRoutes();
    return () => {
      active = false;
    };
  }, [startPlaceId, endPlaceId]);

  useEffect(() => {
    let active = true;
    async function loadBuses() {
      if (!selectedRouteId) {
        setRouteBuses([]);
        return;
      }
      const list = await getBusesByRoute(selectedRouteId);
      if (!active) return;
      setRouteBuses(list);
    }
    loadBuses();
    return () => {
      active = false;
    };
  }, [selectedRouteId]);

  useEffect(() => {
    if (!showFullList) return;
    let active = true;
    getBusesByDistrict(startDistrictId).then((list) => {
      if (active) setFullDistrictBuses(list);
    });
    return () => {
      active = false;
    };
  }, [showFullList, startDistrictId]);

  useEffect(() => {
    if (!startPlaceId) {
      setStopArrivals([]);
      return;
    }
    let active = true;
    getBusesByPlace(startPlaceId).then((list) => {
      if (active) setStopArrivals(list);
    });
    return () => {
      active = false;
    };
  }, [startPlaceId]);

  // Real-time SSE sync: instant Travel On / Cancel Trip updates without refresh
  useLiveEvents(['buses:live', 'buses:changed'], () => {
    if (selectedRouteId) {
      void getBusesByRoute(selectedRouteId).then(setRouteBuses);
    }
    if (showFullList) {
      void getBusesByDistrict(startDistrictId).then(setFullDistrictBuses);
    }
    if (startPlaceId) {
      void getBusesByPlace(startPlaceId).then(setStopArrivals);
    }
  });

  const startDistrict = districts.find((d) => d.id === startDistrictId);
  const endDistrict = districts.find((d) => d.id === endDistrictId);
  const startPlace = allPlaces.find((p) => p.id === startPlaceId);
  const endPlace = allPlaces.find((p) => p.id === endPlaceId);

  const handleUseLocation = async () => {
    setLocationError(null);
    setLocationBanner(null);
    const coords = await geo.requestLocation();
    if (!coords) {
      setLocationError(t('bus.locationError'));
      return;
    }
    const nearest = findNearestPlace(coords.lat, coords.lng, allPlaces);
    if (nearest) {
      setStartDistrictId(nearest.place.districtId);
      setStartPlaceId(nearest.place.id);
      if (!preferredTime) {
        const now = new Date();
        setPreferredTime(
          `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
        );
      }
      setStopArrivalMode(true);
      setShowFullList(false);
      setLocationBanner(
        t('bus.nearestStopFound', {
          place: getLocalizedName(nearest.place, currentLanguage),
          km: nearest.distanceKm,
        })
      );
    }
  };

  const handleSwap = () => {
    setStartDistrictId(endDistrictId);
    setStartPlaceId(endPlaceId);
    setEndDistrictId(startDistrictId);
    setEndPlaceId(startPlaceId);
  };

  const isSunday = selectedDate.getDay() === 0;

  const operatorSplitSummary = useMemo(() => {
    const privateList = routeBuses.filter((b) => b.operator === 'private');
    const sltbList = routeBuses.filter((b) => b.operator === 'sltb');
    return { privateList, sltbList };
  }, [routeBuses]);

  const placeMap = useMemo(() => new Map(allPlaces.map((p) => [p.id, p])), [allPlaces]);

  const upcomingAtStop = useMemo(() => {
    const refTime = preferredTime || '00:00';
    const refMins = timeToMinutes(refTime);
    return stopArrivals
      .filter((b) => {
        if (timeToMinutes(b.passingTime) < refMins) return false;
        if (filterStopByDest && endPlaceId) {
          return b.route.to === endPlaceId || b.route.stopIds.includes(endPlaceId);
        }
        return true;
      })
      .sort((a, b) => timeToMinutes(a.passingTime) - timeToMinutes(b.passingTime));
  }, [stopArrivals, preferredTime, filterStopByDest, endPlaceId]);

  const displayedStopArrivals = useMemo(() => {
    if (!filterStopByDest || !endPlaceId) return stopArrivals;
    return stopArrivals.filter(
      (b) => b.route.to === endPlaceId || b.route.stopIds.includes(endPlaceId)
    );
  }, [stopArrivals, filterStopByDest, endPlaceId]);

  const displayedBuses: BusWithRoute[] = showFullList
    ? fullDistrictBuses
    : stopArrivalMode
      ? displayedStopArrivals.map((b) => ({ ...b, displayDeparture: b.passingTime }))
      : routeBuses;

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm font-semibold text-slate-700">
        Loading bus schedules...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl sm:text-3xl font-extrabold text-busNavy">
            <BusIcon className="h-7 w-7" aria-hidden="true" />
            <span>{t('bus.title')}</span>
          </h1>
          <p className="mt-1 text-sm text-slate-700">{t('bus.subtitle')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/bus-schedule/contacts"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 transition-colors"
          >
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            <span>{t('contacts.quickBtn')}</span>
          </Link>
          <Link
            to={`/bus-schedule/places?district=${startDistrictId}`}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-busNavy shadow-sm border border-blue-200 hover:bg-blue-50 transition-colors"
          >
            <MapPin className="h-4 w-4" aria-hidden="true" />
            <span>{t('bus.browseStandsLink')}</span>
          </Link>
        </div>
      </div>

      {loadError && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-900">
          {loadError}
        </div>
      )}

      <section className="rounded-2xl border border-blue-200 bg-white p-4 sm:p-5 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 items-end">
          <div className="relative">
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
              {t('bus.stepADate')}
            </span>
            <button
              type="button"
              onClick={() => setCalendarOpen((o) => !o)}
              className="flex w-full items-center justify-between rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-white"
            >
              <span className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-busNavy" aria-hidden="true" />
                <span>{format(selectedDate, 'EEE, dd MMM yyyy')}</span>
              </span>
            </button>
            {calendarOpen && (
              <div className="absolute left-0 top-full z-30 mt-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                <DayPicker
                  mode="single"
                  selected={selectedDate}
                  onSelect={(d) => {
                    if (d) setSelectedDate(d);
                    setCalendarOpen(false);
                  }}
                />
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="preferred-time"
              className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600"
            >
              {t('bus.stepATime')}
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Clock
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-busNavy"
                  aria-hidden="true"
                />
                <input
                  id="preferred-time"
                  type="time"
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3 text-sm font-semibold text-slate-900"
                />
              </div>
              {preferredTime && (
                <button
                  type="button"
                  onClick={() => setPreferredTime('')}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  {t('bus.allDay')}
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowFullList((prev) => !prev)}
            aria-pressed={showFullList}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold shadow-sm transition-colors border ${
              showFullList
                ? 'bg-vehicleMaroon text-white border-vehicleMaroon'
                : 'bg-slate-100 text-slate-900 border-slate-300 hover:bg-slate-200'
            }`}
          >
            <List className="h-4 w-4" aria-hidden="true" />
            <span>{showFullList ? t('bus.hideFullListBtn') : t('bus.fullListBtn')}</span>
          </button>

          <button
            type="button"
            onClick={handleUseLocation}
            disabled={geo.loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-busNavy px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-blue-950 disabled:opacity-60 transition-colors"
          >
            <LocateFixed className="h-4 w-4" aria-hidden="true" />
            <span>{geo.loading ? t('bus.locating') : t('bus.useLocationBtn')}</span>
          </button>
        </div>

        {locationBanner && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-emerald-900">
            <span>{locationBanner}</span>
            <button
              type="button"
              onClick={() => setStopArrivalMode((prev) => !prev)}
              className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
            >
              {stopArrivalMode ? t('bus.stepDRoutes') : t('bus.searchHereBtn')}
            </button>
          </div>
        )}
        {locationError && (
          <div className="mt-3 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs font-semibold text-amber-900">
            {locationError}
          </div>
        )}
        {startPlace && !locationBanner && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <span className="text-xs font-medium text-slate-600">
              {getLocalizedName(startPlace, currentLanguage)} · {t('bus.busesAvailable', { count: stopArrivals.length })}
            </span>
            <button
              type="button"
              onClick={() => {
                setShowFullList(false);
                setStopArrivalMode((prev) => !prev);
              }}
              aria-pressed={stopArrivalMode}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold border transition-colors ${
                stopArrivalMode
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-blue-50 text-busNavy border-blue-200 hover:bg-blue-100'
              }`}
            >
              {t('bus.searchHereBtn')}
            </button>
          </div>
        )}
      </section>

      {/* Live Stop Arrival Summary (shown when Location/Search Here mode is active) */}
      {stopArrivalMode && startPlace && (
        <section className="rounded-2xl border-2 border-emerald-300 bg-white p-5 shadow-md space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-busNavy">
                {t('bus.arrivingAtStopTitle', {
                  place: getLocalizedName(startPlace, currentLanguage),
                })}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                {t('bus.arrivingAtStopSub', {
                  time: preferredTime || t('bus.allDay'),
                })}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {endPlace && endPlace.id !== startPlace.id && (
                <button
                  type="button"
                  onClick={() => setFilterStopByDest((prev) => !prev)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold border transition-colors ${
                    filterStopByDest
                      ? 'bg-busNavy text-white border-busNavy'
                      : 'bg-blue-50 text-busNavy border-blue-200 hover:bg-blue-100'
                  }`}
                >
                  {filterStopByDest
                    ? t('bus.filterDestinationOnly', {
                        dest: getLocalizedName(endPlace, currentLanguage),
                      })
                    : t('bus.filterDestinationAll')}
                </button>
              )}
              <button
                type="button"
                onClick={() => setStopArrivalMode(false)}
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                {t('bus.stepDRoutes')}
              </button>
            </div>
          </div>

          {upcomingAtStop.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-sm font-medium text-slate-700">
              {t('bus.noUpcomingAtStop', { time: preferredTime || '00:00' })}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {upcomingAtStop.slice(0, 6).map((b) => {
                const dest = placeMap.get(b.route.to);
                const destName = dest
                  ? getLocalizedName(dest, currentLanguage)
                  : b.route.to;
                const refMins = preferredTime ? timeToMinutes(preferredTime) : null;
                const diff =
                  refMins !== null ? timeToMinutes(b.passingTime) - refMins : null;

                return (
                  <article
                    key={`arr-${b.id}`}
                    className={`rounded-xl border p-4 shadow-sm space-y-2 ${
                      b.operator === 'private'
                        ? 'border-indigo-200 bg-indigo-50/40'
                        : 'border-rose-200 bg-rose-50/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                          b.operator === 'private'
                            ? 'bg-busNavy text-white'
                            : 'bg-vehicleMaroon text-white'
                        }`}
                      >
                        {b.operator === 'private'
                          ? t('bus.filterPrivate')
                          : t('bus.filterSltb')}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          b.isAC
                            ? 'bg-sky-100 text-sky-900'
                            : 'bg-white text-slate-700 border border-slate-200'
                        }`}
                      >
                        {b.isAC ? t('bus.filterAC') : t('bus.filterNonAC')}
                      </span>
                    </div>

                    {b.busName && (
                      <p className="text-sm font-extrabold text-slate-900">
                        {b.busName}
                      </p>
                    )}

                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-2xl font-black text-slate-900 tabular-nums">
                        {b.passingTime}
                        <span className="ml-1.5 text-xs font-bold text-amber-800">
                          ±{b.toleranceMinutes}m
                        </span>
                      </p>
                      {diff !== null && (
                        <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-900">
                          {diff <= 2
                            ? t('bus.arrivingNow')
                            : t('bus.arrivingInMins', { mins: diff })}
                        </span>
                      )}
                    </div>

                    <p className="text-sm font-bold text-slate-800">
                      {t('bus.toDestination', { dest: destName })}
                      {b.isEstimated && (
                        <span className="ml-1.5 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                          {t('bus.estimatedTimeBadge')}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-600">
                      {t('bus.viaLabel')}:{' '}
                      {getLocalizedField(b.route, 'via', currentLanguage) || b.route.via}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {b.liveStatus === 'departed' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          {t('live.departed')}
                        </span>
                      ) : b.liveStatus === 'cancelled' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-bold text-white">
                          <Ban className="h-3 w-3" aria-hidden="true" />
                          {t('live.cancelled')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {t('live.scheduled')}
                        </span>
                      )}
                      {b.liveReason && (
                        <span className="text-[11px] font-medium text-slate-600">{b.liveReason}</span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      <section className="grid gap-4 lg:grid-cols-11 items-stretch">
        <div className="lg:col-span-5 rounded-2xl border border-blue-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-busNavy">
              <Navigation className="h-4 w-4" aria-hidden="true" />
              <span>{t('bus.stepBStart')}</span>
            </h2>
            <button
              type="button"
              onClick={handleUseLocation}
              className="text-xs font-bold text-accentPurple hover:underline"
            >
              {t('bus.useCurrentLocation')}
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="start-district" className="mb-1 block text-xs font-semibold text-slate-600">
                {t('bus.selectDistrict')}
              </label>
              <select
                id="start-district"
                value={startDistrictId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setStartDistrictId(nextId);
                  const d = districts.find((x) => x.id === nextId);
                  setStartPlaceId(d?.places[0]?.id ?? '');
                }}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-900"
              >
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {getLocalizedName(d, currentLanguage)}
                    {!d.hasFullData && d.places.length === 0 ? ' (Coming soon)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="start-place" className="mb-1 block text-xs font-semibold text-slate-600">
                {t('bus.selectPlace')}
              </label>
              <select
                id="start-place"
                value={startPlaceId}
                onChange={(e) => setStartPlaceId(e.target.value)}
                disabled={!startDistrict || startDistrict.places.length === 0}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-900 disabled:opacity-60"
              >
                {startDistrict && startDistrict.places.length > 0 ? (
                  startDistrict.places.map((p) => (
                    <option key={p.id} value={p.id}>
                      {getLocalizedName(p, currentLanguage)}
                    </option>
                  ))
                ) : (
                  <option value="">{t('app.comingSoon')}</option>
                )}
              </select>
            </div>
          </div>
        </div>

        <div className="lg:col-span-1 flex items-center justify-center">
          <button
            type="button"
            onClick={handleSwap}
            aria-label={t('bus.swapPlaces')}
            title={t('bus.swapPlaces')}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-blue-200 bg-white text-busNavy shadow-sm hover:bg-busNavy hover:text-white transition-colors"
          >
            <ArrowLeftRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-blue-200 bg-white p-5 shadow-sm space-y-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-vehicleMaroon">
            <MapPin className="h-4 w-4" aria-hidden="true" />
            <span>{t('bus.stepCEnd')}</span>
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="end-district" className="mb-1 block text-xs font-semibold text-slate-600">
                {t('bus.selectDistrict')}
              </label>
              <select
                id="end-district"
                value={endDistrictId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setEndDistrictId(nextId);
                  const d = districts.find((x) => x.id === nextId);
                  setEndPlaceId(d?.places[0]?.id ?? '');
                }}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-900"
              >
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {getLocalizedName(d, currentLanguage)}
                    {!d.hasFullData && d.places.length === 0 ? ' (Coming soon)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="end-place" className="mb-1 block text-xs font-semibold text-slate-600">
                {t('bus.selectPlace')}
              </label>
              <select
                id="end-place"
                value={endPlaceId}
                onChange={(e) => setEndPlaceId(e.target.value)}
                disabled={!endDistrict || endDistrict.places.length === 0}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-900 disabled:opacity-60"
              >
                {endDistrict && endDistrict.places.length > 0 ? (
                  endDistrict.places.map((p) => (
                    <option key={p.id} value={p.id}>
                      {getLocalizedName(p, currentLanguage)}
                    </option>
                  ))
                ) : (
                  <option value="">{t('app.comingSoon')}</option>
                )}
              </select>
            </div>
          </div>
        </div>
      </section>

      {!showFullList && (
        <section className="rounded-2xl border border-blue-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <RouteIcon className="h-5 w-5 text-busNavy" aria-hidden="true" />
                <span>{t('bus.stepDRoutes')}</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">{t('bus.routesPrompt')}</p>
            </div>
          </div>

          {matchingRoutes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm font-medium text-slate-700">
              {t('bus.noRoutes')}
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-12">
              <div className="lg:col-span-5 flex flex-col gap-3">
                {matchingRoutes.map((route, idx) => {
                  const active = route.id === selectedRouteId;
                  const via =
                    getLocalizedField(route, 'via', currentLanguage) || route.via;
                  const label =
                    getLocalizedField(route, 'label', currentLanguage) || route.label_en;
                  return (
                    <button
                      key={route.id}
                      type="button"
                      onClick={() => setSelectedRouteId(route.id)}
                      aria-pressed={active}
                      className={`text-left rounded-xl border p-4 transition-all ${
                        active
                          ? 'border-busNavy bg-busNavy text-white shadow-md'
                          : 'border-slate-200 bg-slate-50 text-slate-900 hover:bg-blue-50/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-blue-100 text-busNavy'
                          }`}
                        >
                          Route {idx + 1}
                        </span>
                        <div className="flex items-center gap-2 text-xs font-semibold opacity-90">
                          {route.distanceKm && (
                            <span>{t('bus.distanceKm', { km: route.distanceKm })}</span>
                          )}
                          {route.durationMinutes && (
                            <span>· {t('bus.approxMins', { mins: route.durationMinutes })}</span>
                          )}
                        </div>
                      </div>
                      <p className="mt-2 text-sm font-bold">{label}</p>
                      <p className={`mt-1 text-xs ${active ? 'text-blue-100' : 'text-slate-600'}`}>
                        {t('bus.viaLabel')}: {via}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-7">
                <ErrorBoundary fallbackMessage="Unable to load interactive route map.">
                  <Suspense
                    fallback={
                      <div className="flex h-72 sm:h-80 items-center justify-center rounded-2xl bg-slate-100 text-sm font-semibold text-slate-600">
                        Loading map...
                      </div>
                    }
                  >
                    <RouteMap
                      startPlace={startPlace}
                      endPlace={endPlace}
                      routes={matchingRoutes}
                      selectedRouteId={selectedRouteId}
                      onSelectRoute={setSelectedRouteId}
                      allPlaces={allPlaces}
                    />
                  </Suspense>
                </ErrorBoundary>
              </div>
            </div>
          )}
        </section>
      )}

      {!showFullList && routeBuses.length > 0 && (
        <section className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-indigo-200 bg-white p-4 shadow-sm">
            <h3 className="text-sm font-extrabold uppercase tracking-wide text-busNavy">
              {t('bus.filterPrivate')} ({operatorSplitSummary.privateList.length})
            </h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {operatorSplitSummary.privateList.slice(0, 6).map((b) => {
                const route = allRoutes.find((r) => r.id === b.routeId);
                const stopTime = estimateStopTime(b, route, startPlaceId, allPlaces);
                return (
                  <span
                    key={b.id}
                    className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-busNavy border border-indigo-100"
                  >
                    {stopTime} ±{b.toleranceMinutes}m {b.isAC ? '· AC' : ''}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-rose-200 bg-white p-4 shadow-sm">
            <h3 className="text-sm font-extrabold uppercase tracking-wide text-vehicleMaroon">
              {t('bus.filterSltb')} ({operatorSplitSummary.sltbList.length})
            </h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {operatorSplitSummary.sltbList.length === 0 ? (
                <span className="text-xs text-slate-500">—</span>
              ) : (
                operatorSplitSummary.sltbList.slice(0, 6).map((b) => {
                  const route = allRoutes.find((r) => r.id === b.routeId);
                  const stopTime = estimateStopTime(b, route, startPlaceId, allPlaces);
                  return (
                    <span
                      key={b.id}
                      className="rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-bold text-vehicleMaroon border border-rose-100"
                    >
                      {stopTime} ±{b.toleranceMinutes}m
                    </span>
                  );
                })
              )}
            </div>
          </div>
        </section>
      )}

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-extrabold text-slate-900">
            {showFullList ? t('bus.fullDayTitle') : t('bus.stepEResults')}
          </h2>
          <span className="text-xs font-semibold text-slate-600">
            {t('bus.sortDeparture')}
          </span>
        </div>

        <BusTable
          buses={displayedBuses}
          routes={allRoutes}
          allPlaces={allPlaces}
          isSunday={isSunday}
          preferredTime={preferredTime}
          startPlaceId={showFullList ? undefined : startPlaceId}
        />
      </section>
    </div>
  );
}
