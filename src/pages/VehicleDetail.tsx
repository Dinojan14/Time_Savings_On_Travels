import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Calendar,
  Car,
  ChevronLeft,
  ChevronRight,
  Info,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  ShieldCheck,
  Snowflake,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import {
  deleteVehicle,
  getAllPlaces,
  getDistricts,
  getVehicleById,
} from '../services/api';
import type { District, Place, Vehicle } from '../types';
import { useLanguage } from '../hooks/useLanguage';
import { useAuth } from '../hooks/useAuth';
import { getLocalizedName } from '../utils/time';

export default function VehicleDetail() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { currentLanguage } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [vehicle, setVehicle] = useState<Vehicle | undefined>(undefined);
  const [districts, setDistricts] = useState<District[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [photoIdx, setPhotoIdx] = useState(0);

  // Touch swipe state
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([getVehicleById(id), getDistricts(), getAllPlaces()]).then(
      ([v, dList, pList]) => {
        setVehicle(v);
        setDistricts(dList);
        setPlaces(pList);
        setPhotoIdx(0);
        setLoading(false);
      }
    );
  }, [id]);

  const photos =
    vehicle && vehicle.photos.length > 0
      ? vehicle.photos
      : ['/images/vehicle-car-sedan.jpg'];

  const goPrev = () => {
    setPhotoIdx((prev) => (prev - 1 + photos.length) % photos.length);
  };
  const goNext = () => {
    setPhotoIdx((prev) => (prev + 1) % photos.length);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photos.length]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchEndX.current = null;
  };
  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = () => {
    if (touchStartX.current === null || touchEndX.current === null) return;
    const diff = touchStartX.current - touchEndX.current;
    if (diff > 45) goNext();
    else if (diff < -45) goPrev();
    touchStartX.current = null;
    touchEndX.current = null;
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center text-sm font-semibold text-slate-600">
        Loading vehicle details...
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center space-y-4">
        <p className="text-lg font-bold text-slate-900">{t('pages.notFoundTitle')}</p>
        <Link
          to="/vehicle-rent"
          className="inline-flex items-center gap-2 rounded-xl bg-vehicleMaroon px-4 py-2 text-sm font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t('vehicle.backToVehicles')}</span>
        </Link>
      </div>
    );
  }

  const districtObj = districts.find((d) => d.id === vehicle.districtId);
  const placeObj = places.find((p) => p.id === vehicle.placeId);
  const cleanDigits = vehicle.contact.replace(/\D/g, '');
  const waNumber = cleanDigits.startsWith('0')
    ? `94${cleanDigits.slice(1)}`
    : cleanDigits;

  const canManage =
    Boolean(user) &&
    (user?.role === 'admin' ||
      user?.id === vehicle.ownerId ||
      user?.email.toLowerCase() === vehicle.ownerEmail.toLowerCase());

  const handleDelete = async () => {
    if (
      !window.confirm(
        t('vehicle.confirmDelete', { model: `${vehicle.brand} ${vehicle.model}` })
      )
    ) {
      return;
    }
    await deleteVehicle(vehicle.id);
    navigate('/vehicle-rent');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/vehicle-rent"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-vehicleMaroon hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t('vehicle.backToVehicles')}</span>
        </Link>

        {canManage && (
          <div className="flex items-center gap-2">
            {user?.role === 'admin' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2.5 py-1 text-xs font-bold text-accentPurple">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {t('vehicle.adminBadge')}
              </span>
            )}
            <Link
              to={`/vehicle-rent/edit/${vehicle.id}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 px-3.5 py-2 text-xs font-bold text-amber-900 border border-amber-300 hover:bg-amber-200"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('vehicle.editBtn')}</span>
            </Link>
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-700"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('vehicle.deleteBtn')}</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Swipeable Photo Carousel */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
          <div
            className="relative h-72 sm:h-96 overflow-hidden rounded-xl bg-slate-900 select-none touch-pan-y"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <img
              src={photos[photoIdx]}
              alt={`${vehicle.brand} ${vehicle.model} photo ${photoIdx + 1}`}
              className="h-full w-full object-cover"
              draggable={false}
            />

            <div className="absolute left-3 top-3 flex gap-2">
              <span className="rounded-full bg-vehicleMaroon px-3 py-1 text-xs font-bold uppercase text-white shadow">
                {vehicle.type === 'car'
                  ? t('vehicle.typeCar')
                  : vehicle.type === 'van'
                    ? t('vehicle.typeVan')
                    : t('vehicle.typeBus')}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold shadow ${
                  vehicle.isAC
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-800/85 text-white'
                }`}
              >
                {vehicle.isAC && <Snowflake className="h-3.5 w-3.5" aria-hidden="true" />}
                {vehicle.isAC ? t('bus.filterAC') : t('bus.filterNonAC')}
              </span>
            </div>

            <span className="absolute right-3 top-3 rounded-full bg-black/70 px-3 py-1 text-xs font-bold text-white">
              {photoIdx + 1} / {photos.length}
            </span>

            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous photo"
                  className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/65 p-2.5 text-white hover:bg-black/85 transition-colors"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next photo"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/65 p-2.5 text-white hover:bg-black/85 transition-colors"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          <p className="text-center text-xs font-medium text-slate-500">
            {t('vehicle.swipeHint')}
          </p>

          {/* Thumbnail Strip */}
          {photos.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {photos.map((src, i) => (
                <button
                  key={`${src}-${i}`}
                  type="button"
                  onClick={() => setPhotoIdx(i)}
                  className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                    i === photoIdx
                      ? 'border-vehicleMaroon ring-2 ring-rose-200'
                      : 'border-transparent opacity-65 hover:opacity-100'
                  }`}
                >
                  <img
                    src={src}
                    alt={`Thumbnail ${i + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Full Specs & Owner Contact */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-rose-200 bg-white p-5 shadow-sm space-y-4">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-vehicleMaroon">
                {vehicle.brand}
              </p>
              <h1 className="text-2xl font-extrabold text-slate-900">
                {vehicle.model}
              </h1>
              <p className="mt-2 text-2xl font-black text-vehicleMaroon">
                {vehicle.priceUnit === 'km'
                  ? t('vehicle.perKm', { price: vehicle.price.toLocaleString() })
                  : t('vehicle.perDay', { price: vehicle.price.toLocaleString() })}
              </p>
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-2.5">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-600">
                {t('vehicle.specsTitle')}
              </h2>
              <div className="grid grid-cols-2 gap-2.5 text-sm">
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                    <Car className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('vehicle.vehicleType')}
                  </span>
                  <span className="mt-0.5 block font-bold text-slate-900 uppercase">
                    {vehicle.type === 'car'
                      ? t('vehicle.typeCar')
                      : vehicle.type === 'van'
                        ? t('vehicle.typeVan')
                        : t('vehicle.typeBus')}
                  </span>
                </div>

                <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('vehicle.year')}
                  </span>
                  <span className="mt-0.5 block font-bold text-slate-900">
                    {vehicle.year}
                  </span>
                </div>

                <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('vehicle.seats')}
                  </span>
                  <span className="mt-0.5 block font-bold text-slate-900">
                    {t('vehicle.seatsCount', { count: vehicle.seats })}
                  </span>
                </div>

                <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                    <Snowflake className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('vehicle.acFilter')}
                  </span>
                  <span className="mt-0.5 block font-bold text-slate-900">
                    {vehicle.isAC ? t('bus.filterAC') : t('bus.filterNonAC')}
                  </span>
                </div>
              </div>
            </div>

            {vehicle.extraDetails && (
              <div className="rounded-xl bg-blue-50/70 p-4 border border-blue-100">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-busNavy">
                  <Info className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('vehicle.extraDetails')}</span>
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                  {vehicle.extraDetails}
                </p>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-600">
              {t('vehicle.ownerContactCard')}
            </h2>
            <div className="space-y-2 text-sm text-slate-800">
              <p className="flex items-center gap-2 font-bold">
                <User className="h-4 w-4 text-vehicleMaroon" aria-hidden="true" />
                <span>{vehicle.ownerName}</span>
              </p>
              <p className="flex items-center gap-2 text-slate-700">
                <MapPin className="h-4 w-4 text-vehicleMaroon shrink-0" aria-hidden="true" />
                <span>
                  {vehicle.address ? `${vehicle.address}, ` : ''}
                  {placeObj ? getLocalizedName(placeObj, currentLanguage) : vehicle.placeId}
                  {districtObj
                    ? `, ${getLocalizedName(districtObj, currentLanguage)}`
                    : ''}
                </span>
              </p>
              <p className="flex items-center gap-2 font-semibold text-slate-700">
                <Phone className="h-4 w-4 text-busNavy" aria-hidden="true" />
                <span>{vehicle.contact}</span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <a
                href={`tel:${vehicle.contact}`}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-busNavy px-4 py-3 text-sm font-bold text-white hover:bg-blue-950 transition-colors"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span>{t('vehicle.callOwner')}</span>
              </a>
              <a
                href={`https://wa.me/${waNumber}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-800 transition-colors"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>{t('vehicle.whatsappOwner')}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
