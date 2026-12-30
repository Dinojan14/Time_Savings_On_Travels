import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Bus,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Navigation,
} from 'lucide-react';
import { getTouristPlaceById } from '../services/api';
import type { TouristPlace } from '../types';
import { useLanguage } from '../hooks/useLanguage';
import { getLocalizedField, getLocalizedName } from '../utils/time';
import { ErrorBoundary } from '../components/ErrorBoundary';

const ModelViewer = lazy(() => import('../components/ModelViewer'));
const RouteMap = lazy(() => import('../components/RouteMap'));

export default function TouristPlaceDetail() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { currentLanguage } = useLanguage();

  const [place, setPlace] = useState<TouristPlace | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [photoIdx, setPhotoIdx] = useState(0);

  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getTouristPlaceById(id).then((found) => {
      setPlace(found);
      setPhotoIdx(0);
      setLoading(false);
    });
  }, [id]);

  const photos =
    place && place.photos.length > 0
      ? place.photos
      : ['/images/hero-mullaitivu-coast.jpg'];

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
        Loading place details...
      </div>
    );
  }

  if (!place) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center space-y-4">
        <p className="text-lg font-bold text-slate-900">{t('pages.notFoundTitle')}</p>
        <Link
          to="/tourist-places"
          className="inline-flex items-center gap-2 rounded-xl bg-touristPurple px-4 py-2 text-sm font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t('tourist.backToList')}</span>
        </Link>
      </div>
    );
  }

  const title = getLocalizedName(place, currentLanguage);
  const description = getLocalizedField(place, 'description', currentLanguage);
  const bestTime = getLocalizedField(place, 'bestTime', currentLanguage);
  const howToReach = getLocalizedField(place, 'howToReach', currentLanguage);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
      <Link
        to="/tourist-places"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-touristPurple hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{t('tourist.backToList')}</span>
      </Link>

      <div className="rounded-2xl border border-purple-200 bg-white p-6 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-touristPurple">{title}</h1>
          {place.category && (
            <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-bold text-touristPurple">
              {place.category}
            </span>
          )}
        </div>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700">{description}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-slate-900">{t('tourist.galleryTitle')}</h2>
          <div
            className="relative h-72 sm:h-80 overflow-hidden rounded-xl bg-slate-900 select-none touch-pan-y"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <img
              src={photos[photoIdx]}
              alt={`${title} ${photoIdx + 1}`}
              className="h-full w-full object-cover"
              draggable={false}
            />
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
            {t('tourist.swipeHint')}
          </p>
          {photos.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {photos.map((src, i) => (
                <button
                  key={`${src}-${i}`}
                  type="button"
                  onClick={() => setPhotoIdx(i)}
                  className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                    i === photoIdx
                      ? 'border-touristPurple ring-2 ring-purple-200'
                      : 'border-transparent opacity-65 hover:opacity-100'
                  }`}
                >
                  <img src={src} alt={`Thumbnail ${i + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {place.model3d && (
          <ErrorBoundary fallbackMessage={t('tourist.model3dFallback')}>
            <Suspense
              fallback={
                <div className="flex h-80 items-center justify-center rounded-2xl bg-white text-sm font-semibold text-slate-600 shadow-sm">
                  Loading 3D model...
                </div>
              }
            >
              <ModelViewer src={place.model3d} alt={title} poster={photos[0]} />
            </Suspense>
          </ErrorBoundary>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          {bestTime && (
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-touristPurple" aria-hidden="true" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">{t('tourist.bestTime')}</h3>
                <p className="mt-0.5 text-sm text-slate-700">{bestTime}</p>
              </div>
            </div>
          )}

          {howToReach && (
            <div className="flex items-start gap-3">
              <Navigation className="mt-0.5 h-5 w-5 shrink-0 text-touristPurple" aria-hidden="true" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">{t('tourist.howToReach')}</h3>
                <p className="mt-0.5 text-sm text-slate-700">{howToReach}</p>
              </div>
            </div>
          )}

          {place.nearestBusPlaceId && (
            <Link
              to={`/bus-schedule?from=${place.nearestBusPlaceId}`}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-busNavy px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-950 transition-colors"
            >
              <Bus className="h-4 w-4" aria-hidden="true" />
              <span>{t('tourist.findBusHere')}</span>
            </Link>
          )}
        </div>

        <div className="lg:col-span-7 space-y-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <MapPin className="h-5 w-5 text-touristPurple" aria-hidden="true" />
            <span>{t('tourist.mapLocation')}</span>
          </h3>
          <ErrorBoundary fallbackMessage="Unable to load location map.">
            <Suspense
              fallback={
                <div className="flex h-64 items-center justify-center rounded-xl bg-slate-100 text-sm text-slate-600">
                  Loading map...
                </div>
              }
            >
              <RouteMap
                routes={[]}
                singlePin={{ lat: place.lat, lng: place.lng, title }}
                heightClass="h-64"
              />
            </Suspense>
          </ErrorBoundary>
        </div>
      </div>
    </div>
  );
}
