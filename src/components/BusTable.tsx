import { Fragment, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  Snowflake,
} from 'lucide-react';
import type { Bus, Place, Route } from '../types';
import { useLanguage } from '../hooks/useLanguage';
import { estimateStopTime } from '../services/api';
import {
  getLocalizedField,
  getLocalizedName,
  matchesTimeWindow,
  timeToMinutes,
  type TimeWindow,
} from '../utils/time';

export type BusWithRoute = Bus & { route?: Route; displayDeparture?: string };

type Props = {
  buses: BusWithRoute[];
  routes: Route[];
  allPlaces: Place[];
  isSunday?: boolean;
  preferredTime?: string;
  startPlaceId?: string;
};

export function BusTable({
  buses,
  routes,
  allPlaces,
  isSunday = false,
  preferredTime = '',
  startPlaceId,
}: Props) {
  const { t } = useTranslation();
  const { currentLanguage } = useLanguage();

  const [operatorFilter, setOperatorFilter] = useState<'all' | 'private' | 'sltb'>('all');
  const [acFilter, setAcFilter] = useState<'all' | 'ac' | 'non-ac'>('all');
  const [timeWindow, setTimeWindow] = useState<TimeWindow>('all');
  const [expandedBusId, setExpandedBusId] = useState<string | null>(null);

  const routeMap = useMemo(() => new Map(routes.map((r) => [r.id, r])), [routes]);
  const placeMap = useMemo(() => new Map(allPlaces.map((p) => [p.id, p])), [allPlaces]);

  const filteredBuses = useMemo(() => {
    return buses
      .map((b) => {
        const route = b.route ?? routeMap.get(b.routeId);
        const estimated = startPlaceId
          ? estimateStopTime(b, route, startPlaceId, allPlaces)
          : undefined;
        return {
          ...b,
          effectiveTime: estimated ?? b.displayDeparture ?? b.actualDeparture ?? b.departure,
        };
      })
      .filter((b) => {
        if (operatorFilter !== 'all' && b.operator !== operatorFilter) return false;
        if (acFilter === 'ac' && !b.isAC) return false;
        if (acFilter === 'non-ac' && b.isAC) return false;
        if (!matchesTimeWindow(b.effectiveTime, timeWindow)) return false;
        if (preferredTime) {
          if (timeToMinutes(b.effectiveTime) < timeToMinutes(preferredTime)) return false;
        }
        return true;
      })
      .sort((a, b) => timeToMinutes(a.effectiveTime) - timeToMinutes(b.effectiveTime));
  }, [buses, routeMap, operatorFilter, acFilter, timeWindow, preferredTime, startPlaceId]);

  const privateCount = filteredBuses.filter((b) => b.operator === 'private').length;
  const sltbCount = filteredBuses.filter((b) => b.operator === 'sltb').length;
  const cancelledCount = filteredBuses.filter((b) => b.liveStatus === 'cancelled').length;
  const departedCount = filteredBuses.filter((b) => b.liveStatus === 'departed').length;

  return (
    <div className="space-y-4">
      {cancelledCount > 0 && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border-2 border-red-300 bg-red-50 px-4 py-3 text-sm text-red-950 shadow-sm"
        >
          <Ban className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
          <p className="font-bold">
            {t('live.cancelledBanner', { count: cancelledCount })}
          </p>
        </div>
      )}
      {departedCount > 0 && (
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-950">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <p className="font-semibold">
            {t('live.departedBanner', { count: departedCount })}
          </p>
        </div>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-950">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-busNavy" aria-hidden="true" />
          <p className="font-medium">{t('bus.noticeVariation')}</p>
        </div>
        <div
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${
            isSunday
              ? 'border-amber-300 bg-amber-50 text-amber-950'
              : 'border-slate-200 bg-slate-50 text-slate-800'
          }`}
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <p className="font-medium">
            {isSunday ? t('bus.sundayAlert') : t('bus.specialDayNote')}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
              {t('bus.filterOperator')}:
            </span>
            {(['all', 'private', 'sltb'] as const).map((op) => (
              <button
                key={op}
                type="button"
                onClick={() => setOperatorFilter(op)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  operatorFilter === op
                    ? 'bg-busNavy text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {op === 'all'
                  ? t('bus.filterAll')
                  : op === 'private'
                    ? t('bus.filterPrivate')
                    : t('bus.filterSltb')}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
              {t('bus.filterType')}:
            </span>
            {(['all', 'ac', 'non-ac'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setAcFilter(type)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  acFilter === type
                    ? 'bg-accentPurple text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {type === 'all'
                  ? t('bus.filterAll')
                  : type === 'ac'
                    ? t('bus.filterAC')
                    : t('bus.filterNonAC')}
              </button>
            ))}
          </div>

          <select
            aria-label={t('bus.filterTimeRange')}
            value={timeWindow}
            onChange={(e) => setTimeWindow(e.target.value as TimeWindow)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800"
          >
            <option value="all">{t('bus.timeAll')}</option>
            <option value="morning">{t('bus.timeMorning')}</option>
            <option value="afternoon">{t('bus.timeAfternoon')}</option>
            <option value="evening">{t('bus.timeEvening')}</option>
          </select>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
          <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-busNavy">
            {t('bus.filterPrivate')}: {privateCount}
          </span>
          <span className="rounded-full bg-rose-50 px-2.5 py-1 text-vehicleMaroon">
            {t('bus.filterSltb')}: {sltbCount}
          </span>
        </div>
      </div>

      {filteredBuses.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/80 p-8 text-center">
          <AlertCircle className="mb-2 h-8 w-8 text-slate-400" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-700">{t('bus.noBusesMatch')}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-100 text-xs font-bold uppercase tracking-wider text-slate-700">
              <tr>
                <th className="px-4 py-3.5">{t('bus.colOperator')}</th>
                <th className="px-4 py-3.5">{t('bus.colType')}</th>
                <th className="px-4 py-3.5">{t('bus.colDeparture')}</th>
                <th className="px-4 py-3.5">{t('live.colLiveStatus')}</th>
                <th className="px-4 py-3.5">{t('bus.colTolerance')}</th>
                <th className="px-4 py-3.5">{t('bus.colRoute')}</th>
                <th className="px-4 py-3.5 text-right">{t('bus.colStops')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredBuses.map((bus) => {
                const route = bus.route ?? routeMap.get(bus.routeId);
                const viaText = route
                  ? getLocalizedField(route, 'via', currentLanguage) || route.via
                  : '-';
                const hasStops = Boolean(bus.stopTimes && bus.stopTimes.length > 0);
                const isExpanded = expandedBusId === bus.id;
                const live = bus.liveStatus ?? 'scheduled';
                const isCancelled = live === 'cancelled';
                const isDeparted = live === 'departed';

                return (
                  <Fragment key={bus.id}>
                    <tr
                      className={`transition-colors ${
                        isCancelled
                          ? 'bg-red-50/75 hover:bg-red-50'
                          : isDeparted
                            ? 'bg-emerald-50/55 hover:bg-emerald-50/80'
                            : 'hover:bg-blue-50/40'
                      }`}
                    >
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            bus.operator === 'private'
                              ? 'bg-indigo-100 text-busNavy'
                              : 'bg-rose-100 text-vehicleMaroon'
                          }`}
                        >
                          {bus.operator === 'private'
                            ? t('bus.filterPrivate')
                            : t('bus.filterSltb')}
                        </span>
                        {bus.busName && (
                          <span className="mt-1 block text-xs font-extrabold text-slate-900">
                            {bus.busName}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            bus.isAC
                              ? 'bg-sky-100 text-sky-900'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {bus.isAC && <Snowflake className="h-3 w-3" aria-hidden="true" />}
                          {bus.isAC ? t('bus.filterAC') : t('bus.filterNonAC')}
                        </span>
                      </td>
                      <td
                        className={`px-4 py-3.5 font-bold tabular-nums ${
                          isCancelled ? 'text-red-700 line-through' : 'text-slate-900'
                        }`}
                      >
                        {bus.effectiveTime}
                      </td>
                      <td className="px-4 py-3.5">
                        {isDeparted ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-bold text-white shadow-sm">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            {t('live.departed')}
                          </span>
                        ) : isCancelled ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-bold text-white shadow-sm">
                            <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                            {t('live.cancelled')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {t('live.scheduled')}
                          </span>
                        )}
                        {(bus.liveReason || bus.liveUpdatedAt) && (
                          <span className="mt-1 block text-[11px] font-medium text-slate-600">
                            {[bus.liveUpdatedAt ? `@ ${bus.liveUpdatedAt}` : '', bus.liveReason]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-900 border border-amber-200">
                          {t('bus.toleranceBadge', { mins: bus.toleranceMinutes })}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">
                        <span className="font-medium">{viaText}</span>
                        {bus.note && (
                          <span className="block text-xs text-slate-500">{bus.note}</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {hasStops ? (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedBusId(isExpanded ? null : bus.id)
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-busNavy hover:bg-slate-50"
                          >
                            <span>{isExpanded ? t('bus.hideStops') : t('bus.viewStops')}</span>
                            {isExpanded ? (
                              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                    {isExpanded && bus.stopTimes && (
                      <tr className="bg-blue-50/50">
                        <td colSpan={7} className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            {bus.stopTimes.map((st, idx) => {
                              const place = placeMap.get(st.placeId);
                              const name = place
                                ? getLocalizedName(place, currentLanguage)
                                : st.placeId;
                              return (
                                <div
                                  key={`${bus.id}-${st.placeId}-${idx}`}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-xs shadow-sm border border-slate-200"
                                >
                                  <span className="font-semibold text-slate-800">{name}</span>
                                  <span className="font-bold text-busNavy tabular-nums">
                                    {st.time}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
