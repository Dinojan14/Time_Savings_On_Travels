import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { submitContact } from '../services/api';
import { FormField, inputBaseClass } from '../components/FormFields';

export default function Contact() {
  const { t } = useTranslation();
  const [sent, setSent] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const schema = z.object({
    name: z.string().min(2, t('validation.required')),
    email: z.string().email(t('validation.invalidEmail')),
    subject: z.string().min(3, t('validation.required')),
    message: z.string().min(5, t('validation.required')),
  });

  type FormValues = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (values: FormValues) => {
    setSubmitError(null);
    setSent(false);
    try {
      await submitContact(values);
      setSent(true);
      reset();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to send your message. Please try again.'
      );
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-3xl bg-busNavy p-6 sm:p-8 text-white shadow-md flex flex-col justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">
              {t('pages.contactTitle')}
            </h1>
            <p className="mt-2 text-sm text-blue-100 leading-relaxed">
              {t('pages.contactSubtitle')}
            </p>

            <ul className="mt-8 space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true" />
                <span>Central Bus Stand Road, Mullaitivu 42000, Northern Province, Sri Lanka</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true" />
                <a href="tel:0776403863" className="font-semibold hover:underline">
                  +94 77 640 3863 (0776403863)
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true" />
                <a href="mailto:dtnsiblingsdino@gmail.com" className="hover:underline break-all">
                  dtnsiblingsdino@gmail.com
                </a>
              </li>
            </ul>
            <div className="mt-5">
              <a
                href="https://wa.me/94776403863"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow hover:bg-emerald-700 transition-colors"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Chat with M. Dinojan on WhatsApp</span>
              </a>
            </div>
          </div>

          <div className="mt-8 rounded-2xl bg-white/10 p-4 text-xs text-blue-100">
            Managed by M. Dinojan · SLTB & Private bus operators can send updated seasonal schedules anytime.
          </div>
        </div>

        <div className="lg:col-span-7 rounded-3xl border border-blue-200 bg-white p-6 sm:p-8 shadow-sm">
          {sent && (
            <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-bold text-emerald-900">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" aria-hidden="true" />
              <span>{t('pages.contactSent')}</span>
            </div>
          )}

          {submitError && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800"
            >
              {submitError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <FormField label={t('auth.name')} htmlFor="c-name" error={errors.name?.message}>
              <input id="c-name" type="text" {...register('name')} className={inputBaseClass} />
            </FormField>

            <FormField label={t('auth.email')} htmlFor="c-email" error={errors.email?.message}>
              <input id="c-email" type="email" {...register('email')} className={inputBaseClass} />
            </FormField>

            <FormField
              label={t('pages.subject')}
              htmlFor="c-subject"
              error={errors.subject?.message}
            >
              <input
                id="c-subject"
                type="text"
                {...register('subject')}
                className={inputBaseClass}
              />
            </FormField>

            <FormField
              label={t('pages.message')}
              htmlFor="c-message"
              error={errors.message?.message}
            >
              <textarea
                id="c-message"
                rows={4}
                {...register('message')}
                className={inputBaseClass}
              />
            </FormField>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-busNavy px-5 py-3 text-sm font-bold text-white shadow hover:bg-blue-950 transition-colors"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{t('pages.sendBtn')}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
