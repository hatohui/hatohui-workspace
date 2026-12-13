'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { ImagePlus, Loader2 } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { useImageUpload } from '@hatohui/libs';
import { cn } from '@hatohui/ui';

/** A choice's picture; pressing it uploads a new one. */
export function OrderFormChoicePicture({
  imageUrl,
  name,
  onChange,
}: {
  imageUrl: string | null;
  name: string;
  onChange: (imageUrl: string) => void;
}) {
  const { t } = useTranslation('art');
  const { uploadImage } = useImageUpload();
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<'idle' | 'uploading' | 'failed'>('idle');

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setState('uploading');
    try {
      const uploaded = await uploadImage(file);
      onChange(uploaded.publicUrl);
      setState('idle');
    } catch {
      setState('failed');
    }
  };

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={state === 'uploading'}
        aria-label={
          imageUrl
            ? t('app.orderForms.choices.changePicture', { label: name })
            : t('app.orderForms.choices.addPicture')
        }
        className={cn(
          'relative flex aspect-[8/7] w-full cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-lg bg-sunken text-[13px] text-text-2',
          'focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
          !imageUrl &&
            'border border-dashed border-control hover:text-foreground',
        )}
      >
        {imageUrl && (
          <Image
            src={imageUrl}
            alt=""
            fill
            unoptimized
            sizes="160px"
            className="object-cover"
          />
        )}
        {state === 'uploading' ? (
          <span className="relative flex flex-col items-center gap-1 rounded-md bg-surface/90 px-2 py-1">
            <Loader2
              aria-hidden
              className="size-5 animate-spin motion-reduce:animate-none"
            />
            {t('app.orderForms.choices.uploading')}
          </span>
        ) : (
          !imageUrl && (
            <>
              <ImagePlus aria-hidden className="size-5" strokeWidth={1.75} />
              {t('app.orderForms.choices.addPicture')}
            </>
          )
        )}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => {
          void upload(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      {state === 'failed' && (
        <p role="alert" className="text-[13px] text-destructive">
          {t('app.orderForms.choices.uploadFailed')}
        </p>
      )}
    </div>
  );
}
