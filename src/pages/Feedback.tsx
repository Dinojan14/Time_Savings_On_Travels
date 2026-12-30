import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, MessageSquareHeart, Star } from 'lucide-react';
import { submitFeedback } from '../services/api';
import { FormField, inputBaseClass } from '../components/FormFields';

export default function Feedback() {
  const { t } = useTranslation();
  const [rating, setRating] = useState(5);
  const [sent, setSent] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const schema = z.object({
    category: z.enum(['bus', 'vehicle', 'tourist', 'other']),
    comment: z.string().min(4, t('validation.required')),
  });

  type FormValues = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { category: 'bus', comment: '' },
  });

  const onSubmit = async (values: FormValues) => {
    setSubmitError(null);
    setSent(false);
    try {
      await submitFeedback({
        rating,
        category: values.category,
        comment: values.comment,
      });
      setSent(true);
      reset();
      setRating(5);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to submit feedback. Please try again.'
      );
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <div className="rounded-3xl border border-blue-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl sm:text-3xl font-extrabold text-accentPurple">
            <MessageSquareHeart className="h-7 w-7" aria-hidden="true" />
            <span>{t('pages.feedbackTitle')}</span>
          </h1>
          <p className="mt-1 text-sm text-slate-600">{t('pages.feedbackSubtitle')}</p>
        </div>

        {sent && (
          <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-bold text-emerald-900">
            <CheckCircle2 className="h-5 w-5 text-emerald-700" aria-hidden="true" />
            <span>{t('pages.feedbackSent')}</span>
          </div>
        )}

        {submitError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800"
          >
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          <div>
            <span className="mb-2 block text-sm font-semibold text-slate-800">
              {t('pages.ratingLabel')}
            </span>
            <div className="flex items-center gap-2" role="radiogroup" aria-label={t('pages.ratingLabel')}>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`${star} stars`}
                  aria-pressed={rating === star}
                  className="rounded-lg p-1 transition-transform hover:scale-110"
                >
                  <Star
                    className={`h-8 w-8 ${
                      star <= rating
                        ? 'fill-amber-400 text-amber-500'
                        : 'text-slate-300'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </div>

          <FormField label={t('pages.categoryLabel')} htmlFor="fb-cat">
            <select id="fb-cat" {...register('category')} className={inputBaseClass}>
              <option value="bus">{t('pages.catBus')}</option>
              <option value="vehicle">{t('pages.catVehicle')}</option>
              <option value="tourist">{t('pages.catTourist')}</option>
              <option value="other">{t('pages.catOther')}</option>
            </select>
          </FormField>

          <FormField
            label={t('pages.commentLabel')}
            htmlFor="fb-comment"
            error={errors.comment?.message}
          >
            <textarea
              id="fb-comment"
              rows={4}
              {...register('comment')}
              className={inputBaseClass}
            />
          </FormField>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-accentPurple px-5 py-3 text-sm font-bold text-white shadow hover:bg-purple-800 transition-colors"
          >
            {t('pages.submitFeedback')}
          </button>
        </form>
      </div>
    </div>
  );
}
