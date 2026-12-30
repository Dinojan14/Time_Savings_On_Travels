import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Box } from 'lucide-react';
import type { TouristPlace } from '../types';
import { useLanguage } from '../hooks/useLanguage';
import { getLocalizedField, getLocalizedName } from '../utils/time';

type Props = {
  place: TouristPlace;
};

export function PlaceCard({ place }: Props) {
  const { t } = useTranslation();
  const { currentLanguage } = useLanguage();

  const title = getLocalizedName(place, currentLanguage);
  const shortDesc =
    getLocalizedField(place, 'shortDesc', currentLanguage) ||
    getLocalizedField(place, 'description', currentLanguage);

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative h-52 w-full overflow-hidden bg-slate-100">
        <img
          src={place.photos[0] || '/images/hero-mullaitivu-coast.jpg'}
          alt={title}
          className="h-full w-full object-cover"
          loading="lazy"
        />
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          {place.category && (
            <span className="rounded-full bg-touristPurple/90 px-3 py-1 text-xs font-bold text-white shadow">
              {place.category}
            </span>
          )}
          {place.model3d && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-touristPurple shadow">
              <Box className="h-3 w-3" aria-hidden="true" />
              3D
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <h3 className="text-lg font-bold text-slate-900">{title}</h3>
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
            {shortDesc}
          </p>
        </div>

        <Link
          to={`/tourist-places/${place.id}`}
          className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-touristPurple px-4 py-2.5 text-sm font-bold text-white hover:bg-purple-900 transition-colors"
        >
          <span>{t('tourist.explorePlace')}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
