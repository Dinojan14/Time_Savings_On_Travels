import '@google/model-viewer';
import { useTranslation } from 'react-i18next';
import { Box } from 'lucide-react';

declare global {
  namespace JSX {
    interface IntrinsicElements {
      'model-viewer': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & {
          src?: string;
          alt?: string;
          'auto-rotate'?: boolean;
          'camera-controls'?: boolean;
          'shadow-intensity'?: string;
          exposure?: string;
          poster?: string;
          ar?: boolean;
        },
        HTMLElement
      >;
    }
  }
}

type Props = {
  src: string;
  alt: string;
  poster?: string;
};

export default function ModelViewer({ src, alt, poster }: Props) {
  const { t } = useTranslation();

  return (
    <div className="rounded-2xl border border-purple-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-base font-bold text-touristPurple">
          <Box className="h-5 w-5" aria-hidden="true" />
          <span>{t('tourist.model3dTitle')}</span>
        </h3>
        <span className="text-xs font-medium text-slate-600">
          {t('tourist.model3dHint')}
        </span>
      </div>
      <div className="h-72 sm:h-80 w-full">
        <model-viewer
          src={src}
          alt={alt}
          poster={poster}
          auto-rotate
          camera-controls
          shadow-intensity="0.8"
          exposure="1.0"
        />
      </div>
    </div>
  );
}
