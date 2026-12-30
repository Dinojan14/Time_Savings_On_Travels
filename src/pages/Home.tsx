import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  Bus,
  Car,
  ChevronLeft,
  ChevronRight,
  Compass,
  MapPin,
  Pause,
  PhoneCall,
  Play,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import type { LanguageCode } from '../types';

const HERO_SCENES = [
  {
    id: 'scene-1',
    image: '/images/hero-mullaitivu-coast.jpg',
    title_en: 'Mullaitivu Coastal Highway & Nanthikadal',
    title_ta: 'முல்லைத்தீவு கடற்கரை & நந்திக்கடல்',
    title_si: 'මුලතිව් වෙරළබඩ මාර්ගය සහ නන්දිකඩාල්',
    tag_en: 'A35 · Mullaitivu — Jaffna',
    tag_ta: 'A35 · முல்லைத்தீவு — யாழ்ப்பாணம்',
    tag_si: 'A35 · මුලතිව් — යාපනය',
  },
  {
    id: 'scene-2',
    image: '/images/tourist-wattappalai-kovil.jpg',
    title_en: 'Wattappalai Kannaki Amman Kovil',
    title_ta: 'வற்றாப்பளை கண்ணகி அம்மன் கோவில்',
    title_si: 'වට්ටප්පලෙයි කන්නගි අම්මන් කෝවිල',
    tag_en: 'Sacred Heritage · Vattapalai',
    tag_ta: 'புனித பாரம்பரியம் · வற்றாப்பளை',
    tag_si: 'පූජනීය උරුමය · වට්ටප්පලෙයි',
  },
  {
    id: 'scene-3',
    image: '/images/tourist-oddusuddan-kovil.jpg',
    title_en: 'Oddusuddan Thanthontreeswaram Temple',
    title_ta: 'ஒட்டுசுட்டான் தான்தோன்றீஸ்வரம் ஆலயம்',
    title_si: 'ඔඩ්ඩුසුඩාන් තාන්තෝන්ට්‍රීස්වරම් කෝවිල',
    tag_en: 'A34 · Oddusuddan',
    tag_ta: 'A34 · ஒட்டுசுட்டான்',
    tag_si: 'A34 · ඔඩ්ඩුසුඩාන්',
  },
  {
    id: 'scene-4',
    image: '/images/tourist-muththaiyankaddu-tank.jpg',
    title_en: 'Muththaiyankaddu Sunrise Reservoir',
    title_ta: 'முத்தையன்கட்டு குளம்',
    title_si: 'මුත්තයන්කට්ටු වැව',
    tag_en: 'Serene Eco Vista',
    tag_ta: 'இயற்கை அழகு · குளம்',
    tag_si: 'සොඳුරු ජලාශ දසුන',
  },
  {
    id: 'scene-5',
    image: '/images/tourist-kokkilai-birds.jpg',
    title_en: 'Kokkilai Bird Sanctuary',
    title_ta: 'கொக்கிளாய் பறவைகள் சரணாலயம்',
    title_si: 'කොක්කිලායි කුරුලු අභයභූමිය',
    tag_en: 'Wildlife · Kokkilai',
    tag_ta: 'வனவிலங்கு · கொக்கிளாய்',
    tag_si: 'වනජීවී · කොක්කිලායි',
  },
];

const LANGS: Array<{ code: LanguageCode; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'si', label: 'සිංහල' },
];

export default function Home() {
  const { t } = useTranslation();
  const { currentLanguage, setLanguage } = useLanguage();
  const [sceneIdx, setSceneIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setSceneIdx((prev) => (prev + 1) % HERO_SCENES.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const currentScene = HERO_SCENES[sceneIdx];
  const sceneTitle =
    currentLanguage === 'ta'
      ? currentScene.title_ta
      : currentLanguage === 'si'
        ? currentScene.title_si
        : currentScene.title_en;
  const sceneTag =
    currentLanguage === 'ta'
      ? currentScene.tag_ta
      : currentLanguage === 'si'
        ? currentScene.tag_si
        : currentScene.tag_en;

  return (
    <div className="space-y-10 pb-6">
      {/* Seamless Full-Bleed Atmospheric Hero integrated into project background */}
      <section className="relative overflow-hidden bg-busNavy text-white shadow-lg">
        {/* Stacked crossfading animated background scenes */}
        {HERO_SCENES.map((scene, idx) => {
          const active = idx === sceneIdx;
          return (
            <img
              key={scene.id}
              src={scene.image}
              alt={scene.title_en}
              aria-hidden={!active}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
                active ? 'opacity-100 animate-kenburns' : 'opacity-0 pointer-events-none'
              }`}
            />
          );
        })}

        {/* Soft seamless gradient blending smoothly into #E8EEFB bottom page background */}
        <div className="absolute inset-0 bg-gradient-to-b from-busNavy/80 via-busNavy/60 to-appBg" />
        <div className="absolute inset-0 bg-gradient-to-r from-busNavy/85 via-busNavy/45 to-touristPurple/30" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 pt-8 pb-20 sm:px-6 sm:pt-12 sm:pb-24">
          {/* Top integrated pill row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur-md border border-white/25">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              <span>{t('home.heroBadge')}</span>
            </span>

            {/* Integrated glassmorphic 3-language selector */}
            <div className="flex items-center gap-2 rounded-full bg-slate-950/35 p-1 backdrop-blur-md border border-white/20">
              {LANGS.map((l) => {
                const active = currentLanguage === l.code;
                return (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => setLanguage(l.code)}
                    aria-pressed={active}
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      active
                        ? 'bg-white text-busNavy shadow'
                        : 'text-white/90 hover:bg-white/15'
                    }`}
                  >
                    {l.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Center headline & quick actions */}
          <div className="mt-8 max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">
              {sceneTag} · {sceneTitle}
            </p>
            <h1 className="mt-2.5 text-3xl sm:text-4xl lg:text-5xl font-black leading-tight tracking-tight drop-shadow-sm">
              {t('home.heroTitle')}
            </h1>
            <p className="mt-3 text-sm sm:text-lg leading-relaxed text-blue-50/95">
              {t('home.heroSubtitle')}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/bus-schedule"
                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-extrabold text-busNavy shadow-md hover:bg-blue-50 transition-colors"
              >
                <Bus className="h-4 w-4" aria-hidden="true" />
                <span>{t('home.busCardTitle')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/bus-schedule/places?district=mullaitivu"
                className="inline-flex items-center gap-2 rounded-full bg-slate-950/35 px-5 py-2.5 text-sm font-bold text-white backdrop-blur border border-white/25 hover:bg-slate-950/55 transition-colors"
              >
                <MapPin className="h-4 w-4" aria-hidden="true" />
                <span>{t('home.browsePlaces')}</span>
              </Link>
              <Link
                to="/bus-schedule/contacts"
                className="inline-flex items-center gap-2 rounded-full bg-emerald-600/90 px-4 py-2.5 text-sm font-bold text-white shadow hover:bg-emerald-700 transition-colors"
              >
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                <span>{t('contacts.quickBtn')}</span>
              </Link>
            </div>
          </div>

          {/* Scene controls bar */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {HERO_SCENES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSceneIdx(idx)}
                  aria-label={`View scene ${idx + 1}: ${s.title_en}`}
                  className={`h-2 rounded-full transition-all ${
                    idx === sceneIdx ? 'w-10 bg-emerald-300' : 'w-2.5 bg-white/45 hover:bg-white/80'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-1.5 rounded-full bg-slate-950/40 px-2 py-1 backdrop-blur-md border border-white/15">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                aria-label={isPlaying ? t('home.videoPause') : t('home.videoPlay')}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/15"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
                <span>{isPlaying ? t('home.videoPause') : t('home.videoPlay')}</span>
              </button>
              <button
                type="button"
                onClick={() => setSceneIdx((prev) => (prev - 1 + HERO_SCENES.length) % HERO_SCENES.length)}
                aria-label={t('home.clipPrev')}
                className="rounded-full p-1 text-white hover:bg-white/15"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setSceneIdx((prev) => (prev + 1) % HERO_SCENES.length)}
                aria-label={t('home.clipNext')}
                className="rounded-full p-1 text-white hover:bg-white/15"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Overlapping 3 Main Feature Cards */}
      <section
        aria-label="Main Travel Features"
        className="relative z-20 mx-auto -mt-20 max-w-7xl px-4 sm:px-6 grid gap-6 md:grid-cols-3 items-stretch"
      >
        {/* 1. Tourist Places */}
        <Link
          to="/tourist-places"
          className="group flex flex-col justify-between overflow-hidden rounded-2xl bg-touristPurple p-6 text-white shadow-xl ring-1 ring-white/20 transition-all hover:-translate-y-1.5 hover:shadow-2xl"
        >
          <div className="flex items-start justify-between gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
              <Compass className="h-8 w-8 text-white" aria-hidden="true" />
            </span>
            <img
              src="/images/tourist-wattappalai-kovil.jpg"
              alt={t('home.touristCardTitle')}
              className="h-16 w-24 rounded-xl object-cover ring-2 ring-white/30"
            />
          </div>
          <div className="mt-5">
            <span className="inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-purple-100">
              {t('home.additionalBadge')}
            </span>
            <h2 className="mt-1.5 text-xl sm:text-2xl font-extrabold">{t('home.touristCardTitle')}</h2>
            <p className="mt-2 text-sm text-purple-100 leading-relaxed">
              {t('home.touristCardDesc')}
            </p>
          </div>
          <div className="mt-5 inline-flex items-center gap-2 text-sm font-bold">
            <span>{t('home.exploreNow')}</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </div>
        </Link>

        {/* 2. Bus Schedule (Featured Center) */}
        <Link
          to="/bus-schedule"
          className="group flex flex-col justify-between overflow-hidden rounded-2xl bg-busNavy p-6 text-white shadow-2xl ring-2 ring-emerald-300/70 transition-all hover:-translate-y-1.5 md:scale-[1.03]"
        >
          <div className="flex items-start justify-between gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
              <Bus className="h-8 w-8 text-white" aria-hidden="true" />
            </span>
            <img
              src="/images/hero-mullaitivu-coast.jpg"
              alt={t('home.busCardTitle')}
              className="h-16 w-24 rounded-xl object-cover ring-2 ring-white/30"
            />
          </div>
          <div className="mt-5">
            <span className="inline-block rounded-full bg-emerald-400/25 border border-emerald-300/50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-200">
              ★ {t('home.mainFeatureBadge')}
            </span>
            <h2 className="mt-1.5 text-xl sm:text-2xl font-extrabold">{t('home.busCardTitle')}</h2>
            <p className="mt-2 text-sm text-blue-100 leading-relaxed">
              {t('home.busCardDesc')}
            </p>
          </div>
          <div className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-emerald-300">
            <span>{t('home.exploreNow')}</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </div>
        </Link>

        {/* 3. Vehicle Renter */}
        <Link
          to="/vehicle-rent"
          className="group flex flex-col justify-between overflow-hidden rounded-2xl bg-vehicleMaroon p-6 text-white shadow-xl ring-1 ring-white/20 transition-all hover:-translate-y-1.5 hover:shadow-2xl"
        >
          <div className="flex items-start justify-between gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
              <Car className="h-8 w-8 text-white" aria-hidden="true" />
            </span>
            <img
              src="/images/vehicle-van-kdh.jpg"
              alt={t('home.vehicleCardTitle')}
              className="h-16 w-24 rounded-xl object-cover ring-2 ring-white/30"
            />
          </div>
          <div className="mt-5">
            <span className="inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-100">
              {t('home.additionalBadge')}
            </span>
            <h2 className="mt-1.5 text-xl sm:text-2xl font-extrabold">{t('home.vehicleCardTitle')}</h2>
            <p className="mt-2 text-sm text-rose-100 leading-relaxed">
              {t('home.vehicleCardDesc')}
            </p>
          </div>
          <div className="mt-5 inline-flex items-center gap-2 text-sm font-bold">
            <span>{t('home.exploreNow')}</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </div>
        </Link>
      </section>

      {/* Role Portals Strip (Public portals only — Admin login is private at /admin-portal) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-4 rounded-2xl border border-blue-200 bg-white/90 p-5 shadow-sm md:grid-cols-2">
          <Link
            to="/login"
            className="flex items-center gap-3 rounded-xl p-3 hover:bg-rose-50 transition-colors"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-vehicleMaroon">
              <Car className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-slate-900">{t('home.portalOwnerTitle')}</p>
              <p className="text-xs text-slate-600">{t('home.portalOwnerDesc')}</p>
            </div>
          </Link>

          <Link
            to="/timekeeper"
            className="flex items-center gap-3 rounded-xl p-3 hover:bg-blue-50 transition-colors"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-busNavy">
              <Bus className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-slate-900">{t('home.portalTkTitle')}</p>
              <p className="text-xs text-slate-600">{t('home.portalTkDesc')}</p>
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}
