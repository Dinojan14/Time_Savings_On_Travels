import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  CheckCircle2,
  ImagePlus,
  Lock,
  LogIn,
  Trash2,
  Truck,
} from 'lucide-react';
import {
  createVehicle,
  getDistricts,
  getVehicleById,
  updateVehicle,
  uploadImage,
} from '../services/api';
import type { District, VehicleType } from '../types';
import { useLanguage } from '../hooks/useLanguage';
import { useAuth } from '../hooks/useAuth';
import { getLocalizedName } from '../utils/time';
import { FormField, inputBaseClass } from '../components/FormFields';

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const MIN_PHOTOS = 1;
const MAX_PHOTOS = 10;

const MODEL_PRESETS: Record<
  VehicleType,
  Array<{ brand: string; model: string; seats: number; isAC: boolean }>
> = {
  bus: [
    { brand: 'Mitsubishi', model: 'Rosa Mini Coach (AC)', seats: 29, isAC: true },
    { brand: 'Toyota', model: 'Coaster Deluxe (AC)', seats: 29, isAC: true },
    { brand: 'Ashok Leyland', model: 'Viking Tourist Coach (AC)', seats: 48, isAC: true },
    { brand: 'Ashok Leyland', model: 'Viking Normal (Non-AC)', seats: 54, isAC: false },
    { brand: 'Yutong', model: 'Luxury Coach (AC)', seats: 45, isAC: true },
    { brand: 'Hino', model: 'Rainbow Mini Bus', seats: 26, isAC: false },
    { brand: 'Tata', model: 'Starbus / LP 909', seats: 35, isAC: false },
  ],
  van: [
    { brand: 'Toyota', model: 'HiAce KDH (High Roof)', seats: 14, isAC: true },
    { brand: 'Toyota', model: 'HiAce KDH (Flat Roof)', seats: 10, isAC: true },
    { brand: 'Nissan', model: 'Caravan NV350', seats: 12, isAC: false },
    { brand: 'Toyota', model: 'Dolphin Commuter', seats: 14, isAC: false },
  ],
  car: [
    { brand: 'Toyota', model: 'Axio Hybrid', seats: 4, isAC: true },
    { brand: 'Toyota', model: 'Prius', seats: 4, isAC: true },
    { brand: 'Suzuki', model: 'Wagon R Stingray', seats: 4, isAC: true },
    { brand: 'Honda', model: 'Fit Hybrid', seats: 4, isAC: true },
    { brand: 'Toyota', model: 'Allion / Premio', seats: 4, isAC: true },
  ],
};

export default function VehicleRegister() {
  const { id: editId } = useParams();
  const isEditMode = Boolean(editId);
  const { t } = useTranslation();
  const { currentLanguage } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [districts, setDistricts] = useState<District[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [loadingEdit, setLoadingEdit] = useState(isEditMode);
  const [unauthorized, setUnauthorized] = useState(false);

  const schema = z.object({
    ownerName: z.string().min(2, t('validation.required')),
    type: z.enum(['car', 'van', 'bus']),
    brand: z.string().min(2, t('validation.required')),
    model: z.string().min(2, t('validation.required')),
    year: z.coerce
      .number()
      .min(1985, 'Year must be 1985 or later')
      .max(new Date().getFullYear() + 1),
    seats: z.coerce.number().min(1, t('validation.minSeats')).max(80),
    contact: z
      .string()
      .regex(/^(?:\+94|0)?7[0-9]{8}$/, t('validation.invalidPhone')),
    address: z.string().min(3, t('validation.required')),
    districtId: z.string().min(1, t('validation.required')),
    placeId: z.string().min(1, t('validation.required')),
    price: z.coerce.number().min(1, t('validation.minPrice')),
    priceUnit: z.enum(['day', 'km']),
    isAC: z.boolean(),
    extraDetails: z.string().max(600).optional(),
  });

  type FormValues = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      ownerName: user?.name ?? '',
      type: 'bus',
      brand: 'Mitsubishi',
      model: 'Rosa Mini Coach (AC)',
      year: 2020,
      seats: 29,
      contact: '',
      address: '',
      districtId: 'mullaitivu',
      placeId: 'mullaitivu',
      price: 260,
      priceUnit: 'km',
      isAC: true,
      extraDetails: '',
    },
  });

  useEffect(() => {
    getDistricts().then(setDistricts);
  }, []);

  useEffect(() => {
    if (!editId) return;
    setLoadingEdit(true);
    getVehicleById(editId).then((existing) => {
      if (!existing) {
        navigate('/vehicle-rent/manage');
        return;
      }
      const allowed =
        user &&
        (user.role === 'admin' ||
          user.id === existing.ownerId ||
          user.email.toLowerCase() === existing.ownerEmail.toLowerCase());
      if (!allowed) {
        setUnauthorized(true);
        setLoadingEdit(false);
        return;
      }
      reset({
        ownerName: existing.ownerName,
        type: existing.type,
        brand: existing.brand,
        model: existing.model,
        year: existing.year,
        seats: existing.seats,
        contact: existing.contact,
        address: existing.address ?? '',
        districtId: existing.districtId,
        placeId: existing.placeId,
        price: existing.price,
        priceUnit: existing.priceUnit ?? 'day',
        isAC: existing.isAC,
        extraDetails: existing.extraDetails ?? '',
      });
      setPhotos(existing.photos);
      setLoadingEdit(false);
    });
  }, [editId, user, reset, navigate]);

  const selectedType = watch('type');
  const selectedDistrictId = watch('districtId');
  const selectedDistrict = districts.find((d) => d.id === selectedDistrictId);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null);
    const files = Array.from(e.target.files || []);
    if (photos.length + files.length > MAX_PHOTOS) {
      setPhotoError(t('vehicle.maxTenPhotos'));
      return;
    }

    for (const file of files) {
      if (file.size > MAX_FILE_SIZE) {
        setPhotoError(`${file.name} exceeds 2MB limit.`);
        continue;
      }
      const reader = new FileReader();
      reader.onload = async () => {
        if (typeof reader.result === 'string') {
          try {
            const url = await uploadImage(reader.result);
            setPhotos((prev) => (prev.length < MAX_PHOTOS ? [...prev, url] : prev));
          } catch (err) {
            setPhotoError(
              err instanceof Error ? err.message : `Failed to upload ${file.name}`
            );
          }
        }
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const applyPreset = (preset: (typeof MODEL_PRESETS)['bus'][number]) => {
    setValue('brand', preset.brand, { shouldValidate: true });
    setValue('model', preset.model, { shouldValidate: true });
    setValue('seats', preset.seats, { shouldValidate: true });
    setValue('isAC', preset.isAC, { shouldValidate: true });
  };

  const onSubmit = async (values: FormValues) => {
    if (!user) return;
    if (photos.length < MIN_PHOTOS) {
      setPhotoError(t('vehicle.minOnePhoto'));
      return;
    }
    setPhotoError(null);

    if (isEditMode && editId) {
      await updateVehicle(editId, {
        ownerName: values.ownerName,
        type: values.type,
        brand: values.brand,
        model: values.model,
        year: values.year,
        seats: values.seats,
        isAC: values.isAC,
        contact: values.contact,
        address: values.address,
        districtId: values.districtId,
        placeId: values.placeId,
        price: values.price,
        priceUnit: values.priceUnit,
        extraDetails: values.extraDetails?.trim() || undefined,
        photos,
      });
      setSubmitted(true);
    } else {
      await createVehicle({
        ownerId: user.id,
        ownerEmail: user.email,
        ownerName: values.ownerName,
        type: values.type,
        brand: values.brand,
        model: values.model,
        year: values.year,
        seats: values.seats,
        isAC: values.isAC,
        contact: values.contact,
        address: values.address,
        districtId: values.districtId,
        placeId: values.placeId,
        price: values.price,
        priceUnit: values.priceUnit,
        extraDetails: values.extraDetails?.trim() || undefined,
        photos,
      });
      setSubmitted(true);
      setPhotos([]);
      reset({ ...values, extraDetails: '' });
    }
  };

  // Gate unauthenticated users with clear Login/Register prompt
  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-14">
        <div className="rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-md space-y-4">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-vehicleMaroon">
            <Lock className="h-7 w-7" aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {t('vehicle.loginRequiredTitle')}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {t('vehicle.loginRequiredDesc')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-full bg-accentPurple px-6 py-2.5 text-sm font-bold text-white shadow hover:bg-purple-800"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>{t('auth.loginBtn')}</span>
            </Link>
            <Link
              to="/register"
              className="rounded-full border border-slate-300 bg-slate-50 px-6 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-100"
            >
              {t('auth.registerBtn')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (loadingEdit) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center text-sm font-semibold text-slate-600">
        Loading vehicle...
      </div>
    );
  }

  if (unauthorized) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center space-y-4">
        <p className="text-lg font-bold text-red-700">
          You do not have permission to edit this vehicle.
        </p>
        <Link
          to="/vehicle-rent/manage"
          className="inline-flex rounded-xl bg-vehicleMaroon px-4 py-2 text-sm font-bold text-white"
        >
          {t('nav.manageVehicles')}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl sm:text-3xl font-extrabold text-vehicleMaroon">
            <Truck className="h-7 w-7" aria-hidden="true" />
            <span>
              {isEditMode ? `${t('vehicle.editBtn')} Vehicle` : t('vehicle.regTitle')}
            </span>
          </h1>
          <p className="mt-1 text-sm text-slate-700">{t('vehicle.regSubtitle')}</p>
        </div>

        <Link
          to="/vehicle-rent/manage"
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
        >
          {user.role === 'admin' ? t('nav.adminPanel') : t('nav.manageVehicles')}
        </Link>
      </div>

      {submitted && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 shadow-sm">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-emerald-700" aria-hidden="true" />
            <span className="text-sm font-bold">
              {isEditMode ? t('vehicle.updateSuccess') : t('vehicle.regSuccess')}
            </span>
          </div>
          <div className="flex gap-2">
            <Link
              to="/vehicle-rent/manage"
              className="rounded-xl border border-emerald-700 bg-white px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-50"
            >
              {user.role === 'admin' ? t('nav.adminPanel') : t('nav.manageVehicles')}
            </Link>
            <Link
              to="/vehicle-rent"
              className="rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800"
            >
              {t('vehicle.viewListings')}
            </Link>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        {/* Dynamic Vehicle Type Presets (Rosa, Coaster, Leyland, KDH, etc.) */}
        <div className="rounded-xl border border-rose-100 bg-rose-50/60 p-4 space-y-2.5">
          <p className="text-xs font-bold text-vehicleMaroon">
            {t('vehicle.modelSuggestions', { type: selectedType.toUpperCase() })}
          </p>
          <div className="flex flex-wrap gap-2">
            {MODEL_PRESETS[selectedType].map((preset) => (
              <button
                key={`${preset.brand}-${preset.model}`}
                type="button"
                onClick={() => applyPreset(preset)}
                className="rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:border-vehicleMaroon hover:text-vehicleMaroon transition-colors"
              >
                {preset.brand} {preset.model} · {preset.seats}s · {preset.isAC ? 'AC' : 'Non-AC'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label={t('vehicle.vehicleType')}
            htmlFor="type"
            error={errors.type?.message}
          >
            <select id="type" {...register('type')} className={inputBaseClass}>
              <option value="car">{t('vehicle.typeCar')}</option>
              <option value="van">{t('vehicle.typeVan')}</option>
              <option value="bus">{t('vehicle.typeBus')}</option>
            </select>
          </FormField>

          <FormField
            label={t('vehicle.ownerName')}
            htmlFor="ownerName"
            error={errors.ownerName?.message}
          >
            <input
              id="ownerName"
              type="text"
              placeholder="e.g. K. Selvarajah"
              {...register('ownerName')}
              className={inputBaseClass}
            />
          </FormField>

          <FormField
            label={t('vehicle.brand')}
            htmlFor="brand"
            error={errors.brand?.message}
          >
            <input
              id="brand"
              type="text"
              placeholder="e.g. Mitsubishi, Toyota, Ashok Leyland"
              {...register('brand')}
              className={inputBaseClass}
            />
          </FormField>

          <FormField
            label={t('vehicle.model')}
            htmlFor="model"
            error={errors.model?.message}
          >
            <input
              id="model"
              type="text"
              placeholder="e.g. Rosa, Coaster, KDH High Roof"
              {...register('model')}
              className={inputBaseClass}
            />
          </FormField>

          <FormField
            label={t('vehicle.year')}
            htmlFor="year"
            error={errors.year?.message}
          >
            <input
              id="year"
              type="number"
              min={1985}
              max={new Date().getFullYear() + 1}
              {...register('year')}
              className={inputBaseClass}
            />
          </FormField>

          <FormField
            label={t('vehicle.seats')}
            htmlFor="seats"
            error={errors.seats?.message}
          >
            <input
              id="seats"
              type="number"
              min={1}
              max={80}
              {...register('seats')}
              className={inputBaseClass}
            />
          </FormField>

          <FormField
            label={t('vehicle.contactNumber')}
            htmlFor="contact"
            error={errors.contact?.message}
          >
            <input
              id="contact"
              type="tel"
              placeholder="0771234567"
              {...register('contact')}
              className={inputBaseClass}
            />
          </FormField>

          <FormField
            label={t('vehicle.address')}
            htmlFor="address"
            error={errors.address?.message}
          >
            <input
              id="address"
              type="text"
              placeholder="Main Street, Mullaitivu"
              {...register('address')}
              className={inputBaseClass}
            />
          </FormField>

          <FormField
            label={t('vehicle.locationDistrict')}
            htmlFor="districtId"
            error={errors.districtId?.message}
          >
            <select
              id="districtId"
              {...register('districtId')}
              onChange={(e) => {
                const nextId = e.target.value;
                setValue('districtId', nextId);
                const d = districts.find((x) => x.id === nextId);
                setValue('placeId', d?.places[0]?.id ?? nextId);
              }}
              className={inputBaseClass}
            >
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {getLocalizedName(d, currentLanguage)}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            label={t('vehicle.locationPlace')}
            htmlFor="placeId"
            error={errors.placeId?.message}
          >
            <select id="placeId" {...register('placeId')} className={inputBaseClass}>
              {selectedDistrict && selectedDistrict.places.length > 0 ? (
                selectedDistrict.places.map((p) => (
                  <option key={p.id} value={p.id}>
                    {getLocalizedName(p, currentLanguage)}
                  </option>
                ))
              ) : (
                <option value={selectedDistrictId}>
                  {selectedDistrict
                    ? getLocalizedName(selectedDistrict, currentLanguage)
                    : selectedDistrictId}
                </option>
              )}
            </select>
          </FormField>

          <FormField
            label={t('vehicle.price')}
            htmlFor="price"
            error={errors.price?.message}
          >
            <input
              id="price"
              type="number"
              min={1}
              {...register('price')}
              className={inputBaseClass}
            />
          </FormField>

          <FormField
            label={t('vehicle.priceUnit')}
            htmlFor="priceUnit"
            error={errors.priceUnit?.message}
          >
            <select id="priceUnit" {...register('priceUnit')} className={inputBaseClass}>
              <option value="day">{t('vehicle.unitDay')}</option>
              <option value="km">{t('vehicle.unitKm')}</option>
            </select>
          </FormField>
        </div>

        <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-slate-800 cursor-pointer">
          <input
            type="checkbox"
            {...register('isAC')}
            className="h-4 w-4 rounded border-slate-300 text-vehicleMaroon focus:ring-vehicleMaroon"
          />
          <span>{t('vehicle.isAC')}</span>
        </label>

        <FormField
          label={t('vehicle.extraDetails')}
          htmlFor="extraDetails"
          error={errors.extraDetails?.message}
        >
          <textarea
            id="extraDetails"
            rows={3}
            placeholder={t('vehicle.extraDetailsPlaceholder')}
            {...register('extraDetails')}
            className={inputBaseClass}
          />
        </FormField>

        {/* 1 to 10 Photo Upload */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="block text-sm font-semibold text-slate-800">
              {t('vehicle.uploadPhotos')}
            </span>
            <span className="text-xs font-bold text-vehicleMaroon">
              {photos.length} / {MAX_PHOTOS}
            </span>
          </div>
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-5 text-center hover:border-vehicleMaroon hover:bg-rose-50/30 transition-colors">
            <ImagePlus className="mb-1.5 h-6 w-6 text-vehicleMaroon" aria-hidden="true" />
            <span className="text-xs font-semibold text-slate-700">
              Click to choose images (PNG/JPG · {photos.length}/{MAX_PHOTOS})
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={photos.length >= MAX_PHOTOS}
              onChange={handlePhotoUpload}
              className="sr-only"
            />
          </label>
          {photoError && (
            <p role="alert" className="text-xs font-semibold text-red-700">
              {photoError}
            </p>
          )}
          {photos.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
              {photos.map((src, idx) => (
                <div
                  key={idx}
                  className="relative h-20 w-full overflow-hidden rounded-xl border border-slate-200 shadow-sm"
                >
                  <img
                    src={src}
                    alt={`Uploaded preview ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPhotos((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label={`Remove photo ${idx + 1}`}
                    className="absolute right-1 top-1 rounded-full bg-red-600 p-1 text-white shadow hover:bg-red-700"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-xl bg-vehicleMaroon px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-red-950 disabled:opacity-60 transition-colors"
        >
          {isEditMode ? t('vehicle.updateVehicle') : t('vehicle.submitVehicle')}
        </button>
      </form>
    </div>
  );
}
