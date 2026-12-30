import { useEffect, useMemo } from 'react';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import type { Place, Route } from '../types';
import { useLanguage } from '../hooks/useLanguage';
import { getLocalizedField, getLocalizedName } from '../utils/time';

function createPinIcon(color: string, label: string) {
  return L.divIcon({
    className: 'custom-map-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:${color};color:#fff;font-weight:700;font-size:12px;border:2.5px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,0.35);">${label}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

function createStopDotIcon() {
  return L.divIcon({
    className: 'custom-stop-dot',
    html: `<div style="width:11px;height:11px;border-radius:9999px;background:#ffffff;border:3px solid #0B2A5B;box-shadow:0 1px 4px rgba(0,0,0,0.3);"></div>`,
    iconSize: [11, 11],
    iconAnchor: [5, 5],
  });
}

function FitBoundsHelper({ points }: { points: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView(points[0], 13);
      return;
    }
    const bounds = L.latLngBounds(points.map(([lat, lng]) => L.latLng(lat, lng)));
    map.fitBounds(bounds, { padding: [36, 36] });
  }, [map, points]);
  return null;
}

type RouteMapProps = {
  startPlace?: Place;
  endPlace?: Place;
  routes: Route[];
  selectedRouteId?: string;
  onSelectRoute?: (routeId: string) => void;
  allPlaces?: Place[];
  singlePin?: { lat: number; lng: number; title: string };
  heightClass?: string;
};

const ROUTE_COLORS = ['#0B2A5B', '#7C1D6F', '#9B2226', '#0F766E'];

export default function RouteMap({
  startPlace,
  endPlace,
  routes,
  selectedRouteId,
  onSelectRoute,
  allPlaces = [],
  singlePin,
  heightClass = 'h-72 sm:h-80',
}: RouteMapProps) {
  const { currentLanguage } = useLanguage();

  const boundsPoints = useMemo<[number, number][]>(() => {
    if (singlePin) return [[singlePin.lat, singlePin.lng]];
    const pts: [number, number][] = [];
    if (routes.length > 0) {
      routes.forEach((r) => pts.push(...r.waypoints));
    } else {
      if (startPlace) pts.push([startPlace.lat, startPlace.lng]);
      if (endPlace) pts.push([endPlace.lat, endPlace.lng]);
    }
    if (pts.length === 0) {
      pts.push([9.2671, 80.8142]);
    }
    return pts;
  }, [singlePin, routes, startPlace, endPlace]);

  const placeMap = useMemo(
    () => new Map(allPlaces.map((p) => [p.id, p])),
    [allPlaces]
  );

  const selectedRoute = routes.find((r) => r.id === selectedRouteId) ?? routes[0];

  return (
    <div className={`w-full overflow-hidden rounded-2xl border border-slate-300 shadow-sm ${heightClass}`}>
      <MapContainer
        center={boundsPoints[0]}
        zoom={10}
        scrollWheelZoom={false}
        className="h-full w-full z-10"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBoundsHelper points={boundsPoints} />

        {singlePin && (
          <Marker
            position={[singlePin.lat, singlePin.lng]}
            icon={createPinIcon('#6A0572', '★')}
          >
            <Popup>{singlePin.title}</Popup>
          </Marker>
        )}

        {!singlePin &&
          routes.map((route, idx) => {
            const isSelected = route.id === selectedRoute?.id;
            const color = isSelected
              ? '#0B2A5B'
              : ROUTE_COLORS[(idx + 1) % ROUTE_COLORS.length];
            const label =
              getLocalizedField(route, 'label', currentLanguage) || route.label_en;
            return (
              <Polyline
                key={route.id}
                positions={route.waypoints}
                pathOptions={{
                  color,
                  weight: isSelected ? 6 : 5,
                  opacity: isSelected ? 0.95 : 0.55,
                  dashArray: isSelected ? undefined : '8 6',
                }}
                eventHandlers={{
                  click: () => onSelectRoute?.(route.id),
                }}
              >
                <Popup>{label}</Popup>
              </Polyline>
            );
          })}

        {!singlePin &&
          selectedRoute?.stopIds.map((stopId) => {
            if (stopId === startPlace?.id || stopId === endPlace?.id) return null;
            const stop = placeMap.get(stopId);
            if (!stop) return null;
            return (
              <Marker
                key={stop.id}
                position={[stop.lat, stop.lng]}
                icon={createStopDotIcon()}
              >
                <Popup>{getLocalizedName(stop, currentLanguage)}</Popup>
              </Marker>
            );
          })}

        {!singlePin && startPlace && (
          <Marker
            position={[startPlace.lat, startPlace.lng]}
            icon={createPinIcon('#0B2A5B', 'A')}
          >
            <Popup>{getLocalizedName(startPlace, currentLanguage)}</Popup>
          </Marker>
        )}

        {!singlePin && endPlace && (
          <Marker
            position={[endPlace.lat, endPlace.lng]}
            icon={createPinIcon('#6B1A1A', 'B')}
          >
            <Popup>{getLocalizedName(endPlace, currentLanguage)}</Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
}
