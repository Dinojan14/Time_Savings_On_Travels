import type {
  Bus,
  BusFleetItem,
  BusStationContact,
  BusStatus,
  ContactMessage,
  District,
  FeedbackItem,
  Place,
  Route,
  TouristPlace,
  TripLiveStatus,
  User,
  Vehicle,
} from '../types';
import { getAuthToken } from '../hooks/useAuth';
import { haversineDistanceKm } from '../utils/distance';
import { fetchJson } from '../utils/http';
import { timeToMinutes } from '../utils/time';

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  return fetchJson<T>(url, { ...options, token: getAuthToken() });
}

function minutesToHHMM(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hh = Math.floor(normalized / 60);
  const mm = normalized % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/**
 * Estimates accurate arrival time at any village/stop along a route using:
 * 1) Exact scheduled stopTime if present
 * 2) Haversine cumulative distance interpolation between known anchor stops (when allPlaces provided)
 * 3) Fallback linear ratio based on total route duration (~45-65 km/h average)
 */
export function estimateStopTime(
  bus: Bus,
  route: Route | undefined,
  placeId: string,
  allPlaces?: Place[]
): string {
  const startBase = bus.actualDeparture || bus.departure;
  if (!route) return startBase;
  if (route.from === placeId) return startBase;

  const exact = bus.stopTimes?.find((st) => st.placeId === placeId);
  if (exact) {
    if (bus.actualDeparture && bus.actualDeparture !== bus.departure) {
      const shift = timeToMinutes(bus.actualDeparture) - timeToMinutes(bus.departure);
      return minutesToHHMM(timeToMinutes(exact.time) + shift);
    }
    return exact.time;
  }

  const targetIdx = route.stopIds.indexOf(placeId);
  if (targetIdx <= 0 || route.stopIds.length <= 1) return startBase;

  // Build cumulative distance along route if we have coordinates
  if (allPlaces && allPlaces.length > 0) {
    const placeMap = new Map(allPlaces.map((p) => [p.id, p]));
    const cumDist: number[] = [0];
    let ok = true;
    for (let i = 1; i < route.stopIds.length; i++) {
      const prev = placeMap.get(route.stopIds[i - 1]);
      const curr = placeMap.get(route.stopIds[i]);
      if (!prev || !curr) {
        ok = false;
        break;
      }
      cumDist.push(cumDist[i - 1] + haversineDistanceKm(prev.lat, prev.lng, curr.lat, curr.lng));
    }

    if (ok && cumDist[cumDist.length - 1] > 0) {
      const shift =
        bus.actualDeparture && bus.actualDeparture !== bus.departure
          ? timeToMinutes(bus.actualDeparture) - timeToMinutes(bus.departure)
          : 0;
      const anchors: Array<{ idx: number; min: number }> = [
        { idx: 0, min: timeToMinutes(startBase) },
      ];
      if (bus.stopTimes) {
        for (const st of bus.stopTimes) {
          const i = route.stopIds.indexOf(st.placeId);
          if (i > 0) anchors.push({ idx: i, min: timeToMinutes(st.time) + shift });
        }
      }
      anchors.sort((a, b) => a.idx - b.idx);

      let prevAnchor = anchors[0];
      let nextAnchor: { idx: number; min: number } | undefined;
      for (const a of anchors) {
        if (a.idx < targetIdx) prevAnchor = a;
        if (a.idx > targetIdx) {
          nextAnchor = a;
          break;
        }
      }

      if (nextAnchor) {
        const spanDist = cumDist[nextAnchor.idx] - cumDist[prevAnchor.idx];
        const partDist = cumDist[targetIdx] - cumDist[prevAnchor.idx];
        const ratio = spanDist > 0 ? partDist / spanDist : 0.5;
        return minutesToHHMM(prevAnchor.min + (nextAnchor.min - prevAnchor.min) * ratio);
      }

      const totalDist = cumDist[cumDist.length - 1];
      const totalDur = route.durationMinutes ?? Math.round((totalDist / 50) * 60);
      return minutesToHHMM(timeToMinutes(startBase) + totalDur * (cumDist[targetIdx] / totalDist));
    }
  }

  const totalDur = route.durationMinutes ?? 120;
  const ratio = targetIdx / (route.stopIds.length - 1);
  return minutesToHHMM(timeToMinutes(startBase) + totalDur * ratio);
}

// ==================== DISTRICTS & PLACES ====================
export async function getDistricts(): Promise<District[]> {
  return apiFetch<District[]>('/api/districts');
}

export async function getDistrictById(id: string): Promise<District | undefined> {
  const list = await getDistricts();
  return list.find((d) => d.id === id);
}

export async function getAllPlaces(): Promise<Place[]> {
  const list = await getDistricts();
  return list.flatMap((d) => d.places);
}

export async function getPlaceById(placeId: string): Promise<Place | undefined> {
  const list = await getAllPlaces();
  return list.find((p) => p.id === placeId);
}

// ==================== ROUTES ====================
export async function getAllRoutes(): Promise<Route[]> {
  return apiFetch<Route[]>('/api/routes');
}

export async function getRoutesBetween(fromId: string, toId: string): Promise<Route[]> {
  if (!fromId || !toId || fromId === toId) return [];
  const routes = await getAllRoutes();
  const direct = routes.filter((r) => r.from === fromId && r.to === toId);
  if (direct.length > 0) return direct;
  return routes.filter((r) => {
    const iFrom = r.stopIds.indexOf(fromId);
    const iTo = r.stopIds.indexOf(toId);
    return iFrom !== -1 && iTo !== -1 && iFrom < iTo;
  });
}

export async function getRoutesForDistrict(districtId: string): Promise<Route[]> {
  const [district, routes] = await Promise.all([getDistrictById(districtId), getAllRoutes()]);
  if (!district) return [];
  const placeIds = new Set(district.places.map((p) => p.id));
  return routes.filter(
    (r) => placeIds.has(r.from) || placeIds.has(r.to) || r.stopIds.some((s) => placeIds.has(s))
  );
}

// ==================== BUSES & LIVE DISPATCH ====================
export async function getBusesByRoute(routeId: string): Promise<Bus[]> {
  return apiFetch<Bus[]>(`/api/buses?routeId=${encodeURIComponent(routeId)}`);
}

export async function getBusesByDistrict(districtId: string): Promise<Array<Bus & { route: Route }>> {
  const [districtRoutes, buses] = await Promise.all([
    getRoutesForDistrict(districtId),
    apiFetch<Bus[]>('/api/buses'),
  ]);
  const routeMap = new Map(districtRoutes.map((r) => [r.id, r]));
  const result: Array<Bus & { route: Route }> = [];
  for (const b of buses) {
    const route = routeMap.get(b.routeId);
    if (route) result.push({ ...b, route });
  }
  return result.sort((a, b) => timeToMinutes(a.departure) - timeToMinutes(b.departure));
}

export async function getBusesByPlace(
  placeId: string
): Promise<Array<Bus & { route: Route; passingTime: string; isEstimated: boolean }>> {
  const [routes, buses, allPlaces] = await Promise.all([
    getAllRoutes(),
    apiFetch<Bus[]>('/api/buses'),
    getAllPlaces(),
  ]);
  const matchingRoutes = routes.filter((r) => r.from === placeId || r.stopIds.includes(placeId));
  const routeMap = new Map(matchingRoutes.map((r) => [r.id, r]));
  const result: Array<Bus & { route: Route; passingTime: string; isEstimated: boolean }> = [];
  for (const b of buses) {
    const route = routeMap.get(b.routeId);
    if (route) {
      const stopEntry = b.stopTimes?.find((st) => st.placeId === placeId);
      const isEstimated = (!stopEntry && route.from !== placeId) || Boolean(stopEntry?.isEstimated);
      result.push({
        ...b,
        route,
        passingTime: estimateStopTime(b, route, placeId, allPlaces),
        isEstimated,
      });
    }
  }
  return result.sort((a, b) => timeToMinutes(a.passingTime) - timeToMinutes(b.passingTime));
}

export async function getAllBusesForAdmin(): Promise<Bus[]> {
  return apiFetch<Bus[]>('/api/buses?all=1');
}

export async function getBusesBySubmitter(userId: string): Promise<Bus[]> {
  return apiFetch<Bus[]>(`/api/buses?submitter=${encodeURIComponent(userId)}`);
}

export async function createBus(input: Omit<Bus, 'id'>): Promise<Bus> {
  return apiFetch<Bus>('/api/buses', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updateBus(
  id: string,
  updates: Partial<Omit<Bus, 'id'>>
): Promise<Bus | undefined> {
  return apiFetch<Bus>(`/api/buses/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(updates),
  });
}

export async function setBusStatus(id: string, status: BusStatus): Promise<Bus | undefined> {
  return apiFetch<Bus>(`/api/buses/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function updateBusLiveStatus(
  id: string,
  liveStatus: TripLiveStatus,
  _updatedBy: string,
  reason?: string,
  turn?: { assignedBusId?: string; actualDeparture?: string; busName?: string; busNumber?: string }
): Promise<Bus | undefined> {
  return apiFetch<Bus>(`/api/buses/${encodeURIComponent(id)}/live`, {
    method: 'PATCH',
    body: JSON.stringify({ liveStatus, reason, ...(turn ?? {}) }),
  });
}

export async function deleteBus(id: string): Promise<boolean> {
  await apiFetch<{ ok: boolean }>(`/api/buses/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return true;
}

// ==================== BUS FLEET REGISTRY ====================
export async function getFleet(operator?: 'private' | 'sltb'): Promise<BusFleetItem[]> {
  const qs = operator ? `?operator=${operator}` : '';
  return apiFetch<BusFleetItem[]>(`/api/fleet${qs}`);
}

export async function createFleetBus(
  input: Omit<BusFleetItem, 'id' | 'createdAt'>
): Promise<BusFleetItem> {
  return apiFetch<BusFleetItem>('/api/fleet', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function deleteFleetBus(id: string): Promise<boolean> {
  await apiFetch<{ ok: boolean }>(`/api/fleet/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return true;
}

// ==================== STATION CONTACTS ====================
export async function getStationContacts(
  districtId?: string
): Promise<BusStationContact[]> {
  const qs = districtId && districtId !== 'all' ? `?districtId=${encodeURIComponent(districtId)}` : '';
  return apiFetch<BusStationContact[]>(`/api/station-contacts${qs}`);
}

// ==================== VEHICLES ====================
export type VehicleFilters = {
  districtId?: string;
  placeId?: string;
  type?: 'all' | 'car' | 'van' | 'bus';
  minSeats?: number;
  ac?: 'all' | 'ac' | 'non-ac';
  maxPrice?: number;
};

export async function getVehicles(filters: VehicleFilters = {}): Promise<Vehicle[]> {
  const params = new URLSearchParams();
  if (filters.districtId) params.set('districtId', filters.districtId);
  if (filters.placeId && filters.placeId !== 'all') params.set('placeId', filters.placeId);
  if (filters.type && filters.type !== 'all') params.set('type', filters.type);
  if (filters.minSeats) params.set('minSeats', String(filters.minSeats));
  if (filters.ac && filters.ac !== 'all') params.set('ac', filters.ac);
  if (filters.maxPrice && filters.maxPrice > 0) params.set('maxPrice', String(filters.maxPrice));
  const qs = params.toString();
  return apiFetch<Vehicle[]>(`/api/vehicles${qs ? `?${qs}` : ''}`);
}

export async function getAllVehicles(): Promise<Vehicle[]> {
  return apiFetch<Vehicle[]>('/api/vehicles');
}

export async function getVehicleById(id: string): Promise<Vehicle | undefined> {
  try {
    return await apiFetch<Vehicle>(`/api/vehicles/${encodeURIComponent(id)}`);
  } catch {
    return undefined;
  }
}

export async function getVehiclesByOwner(ownerId: string, ownerEmail?: string): Promise<Vehicle[]> {
  const params = new URLSearchParams();
  if (ownerId) params.set('ownerId', ownerId);
  if (ownerEmail) params.set('ownerEmail', ownerEmail);
  return apiFetch<Vehicle[]>(`/api/vehicles?${params.toString()}`);
}

export async function createVehicle(input: Omit<Vehicle, 'id'>): Promise<Vehicle> {
  return apiFetch<Vehicle>('/api/vehicles', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updateVehicle(
  id: string,
  updates: Partial<Omit<Vehicle, 'id' | 'ownerId' | 'ownerEmail'>>
): Promise<Vehicle | undefined> {
  return apiFetch<Vehicle>(`/api/vehicles/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(updates),
  });
}

export async function deleteVehicle(id: string): Promise<boolean> {
  await apiFetch<{ ok: boolean }>(`/api/vehicles/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return true;
}

// ==================== TOURIST PLACES ====================
export async function getTouristPlaces(districtId?: string): Promise<TouristPlace[]> {
  const qs = districtId ? `?districtId=${encodeURIComponent(districtId)}` : '';
  return apiFetch<TouristPlace[]>(`/api/tourist-places${qs}`);
}

export async function getTouristPlaceById(id: string): Promise<TouristPlace | undefined> {
  try {
    return await apiFetch<TouristPlace>(`/api/tourist-places/${encodeURIComponent(id)}`);
  } catch {
    return undefined;
  }
}

export async function createTouristPlace(
  input: Omit<TouristPlace, 'id'>
): Promise<TouristPlace> {
  return apiFetch<TouristPlace>('/api/tourist-places', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function deleteTouristPlace(id: string): Promise<boolean> {
  await apiFetch<{ ok: boolean }>(`/api/tourist-places/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return true;
}

// ==================== FEEDBACK & CONTACT MESSAGES ====================
export async function submitFeedback(
  item: Omit<FeedbackItem, 'id' | 'createdAt'>
): Promise<FeedbackItem> {
  return apiFetch<FeedbackItem>('/api/feedback', {
    method: 'POST',
    body: JSON.stringify(item),
  });
}

export async function getFeedbackList(): Promise<FeedbackItem[]> {
  return apiFetch<FeedbackItem[]>('/api/feedback');
}

export async function submitContact(
  item: Omit<ContactMessage, 'id' | 'createdAt'>
): Promise<ContactMessage> {
  return apiFetch<ContactMessage>('/api/contacts', {
    method: 'POST',
    body: JSON.stringify(item),
  });
}

export async function getContactMessages(): Promise<ContactMessage[]> {
  return apiFetch<ContactMessage[]>('/api/contacts');
}

export async function uploadImage(dataUrl: string): Promise<string> {
  const res = await apiFetch<{ url: string }>('/api/uploads', {
    method: 'POST',
    body: JSON.stringify({ dataUrl }),
  });
  return res.url;
}

// ==================== LINKED ADMIN PORTAL ====================
export type AdminAppLinkStatus = {
  ok: boolean;
  linked: boolean;
  appId: string;
  adminCount: number;
  envAdminConfigured: boolean;
};

export type CreateLinkedAdminInput = {
  name: string;
  email: string;
  password: string;
  phone?: string;
  stationName?: string;
  licenseRef?: string;
};

export async function getAdminAppLinkStatus(appId: string): Promise<AdminAppLinkStatus> {
  return apiFetch<AdminAppLinkStatus>(`/api/admin/${encodeURIComponent(appId)}/status`);
}

export async function getLinkedAdmins(appId: string): Promise<{ appId: string; admins: User[] }> {
  return apiFetch<{ appId: string; admins: User[] }>(`/api/admin/${encodeURIComponent(appId)}/admins`);
}

export async function createLinkedAdmin(
  appId: string,
  input: CreateLinkedAdminInput
): Promise<{ appId: string; user: User }> {
  return apiFetch<{ appId: string; user: User }>(`/api/admin/${encodeURIComponent(appId)}/admins`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function deleteLinkedAdmin(
  appId: string,
  adminId: string
): Promise<{ ok: boolean; id: string }> {
  return apiFetch<{ ok: boolean; id: string }>(
    `/api/admin/${encodeURIComponent(appId)}/admins/${encodeURIComponent(adminId)}`,
    { method: 'DELETE' }
  );
}
