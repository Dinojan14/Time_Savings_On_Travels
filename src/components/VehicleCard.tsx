import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Calendar,
  Camera,
  Eye,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Snowflake,
  Trash2,
  Users,
} from 'lucide-react';
import type { Place, Vehicle } from '../types';
import { useLanguage } from '../hooks/useLanguage';
import { useAuth } from '../hooks/useAuth';
import { getLocalizedName } from '../utils/time';

type Props = {
  vehicle: Vehicle;
  place?: Place;
  onDelete?: (vehicle: Vehicle) => void;
};

export function VehicleCard({ vehicle, place, onDelete }: Props) {
  const { t } = useTranslation();
  const { currentLanguage } = useLanguage();
  const { user } = useAuth();

  const photo = vehicle.photos[0] || '/images/vehicle-car-sedan.jpg';
  const cleanDigits = vehicle.contact.replace(/\D/g, '');
  const waNumber = cleanDigits.startsWith('0')
    ? `94${cleanDigits.slice(1)}`
    : cleanDigits;
  const placeLabel = place ? getLocalizedName(place, currentLanguage) : vehicle.placeId;

  const canManage =
    Boolean(user) &&
    (user?.role === 'admin' ||
      user?.id === vehicle.ownerId ||
      user?.email.toLowerCase() === vehicle.ownerEmail.toLowerCase());

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
      {/* Clickable Photo Area -> Full Details */}
      <Link
        to={`/vehicle-rent/${vehicle.id}`}
        className="relative block h-48 w-full overflow-hidden bg-slate-100"
        aria-label={`${vehicle.brand} ${vehicle.model}`}
      >
        <img
          src={photo}
          alt={`${vehicle.brand} ${vehicle.model} (${vehicle.type})`}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute left-3 top-3 flex gap-1.5">
          <span className="rounded-full bg-vehicleMaroon px-3 py-1 text-xs font-bold uppercase text-white shadow">
            {vehicle.type === 'car'
              ? t('vehicle.typeCar')
              : vehicle.type === 'van'
                ? t('vehicle.typeVan')
                : t('vehicle.typeBus')}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold shadow ${
              vehicle.isAC
                ? 'bg-sky-600 text-white'
                : 'bg-slate-800/80 text-white'
            }`}
          >
            {vehicle.isAC && <Snowflake className="h-3 w-3" aria-hidden="true" />}
            {vehicle.isAC ? t('bus.filterAC') : t('bus.filterNonAC')}
          </span>
        </div>
        <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
          <Camera className="h-3 w-3" aria-hidden="true" />
          {vehicle.photos.length}
        </span>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <Link to={`/vehicle-rent/${vehicle.id}`} className="block group-hover:text-vehicleMaroon">
            <p className="text-xs font-bold uppercase tracking-wide text-vehicleMaroon">
              {vehicle.brand}
            </p>
            <h3 className="text-lg font-bold text-slate-900 leading-snug">
              {vehicle.model}
            </h3>
          </Link>
          <p className="mt-0.5 text-sm font-medium text-slate-600">
            {vehicle.ownerName}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-700">
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1">
              <Calendar className="h-3.5 w-3.5 text-vehicleMaroon" aria-hidden="true" />
              {vehicle.year}
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1">
              <Users className="h-3.5 w-3.5 text-vehicleMaroon" aria-hidden="true" />
              {t('vehicle.seatsCount', { count: vehicle.seats })}
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1">
              <MapPin className="h-3.5 w-3.5 text-vehicleMaroon" aria-hidden="true" />
              {placeLabel}
            </span>
          </div>
        </div>

        <div className="mt-4 border-t border-slate-100 pt-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-lg font-extrabold text-vehicleMaroon">
              {vehicle.priceUnit === 'km'
                ? t('vehicle.perKm', { price: vehicle.price.toLocaleString() })
                : t('vehicle.perDay', { price: vehicle.price.toLocaleString() })}
            </span>
            <Link
              to={`/vehicle-rent/${vehicle.id}`}
              className="inline-flex items-center gap-1 text-xs font-bold text-busNavy hover:underline"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('vehicle.viewFullDetails')}</span>
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <a
              href={`tel:${vehicle.contact}`}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-busNavy px-3 py-2 text-xs font-bold text-white hover:bg-blue-950 transition-colors"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('vehicle.callOwner')}</span>
            </a>
            <a
              href={`https://wa.me/${waNumber}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800 transition-colors"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('vehicle.whatsappOwner')}</span>
            </a>
          </div>

          {canManage && (
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-dashed border-slate-200">
              <Link
                to={`/vehicle-rent/edit/${vehicle.id}`}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-900 border border-amber-200 hover:bg-amber-100"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('vehicle.editBtn')}</span>
              </Link>
              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(vehicle)}
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-bold text-red-800 border border-red-200 hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('vehicle.deleteBtn')}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
