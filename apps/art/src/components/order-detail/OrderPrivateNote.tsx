'use client';

import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Button, Textarea, cn, useToast } from '@hatohui/ui';
import {
  OUTLINE_BUTTON_CLASS,
  PRIMARY_BUTTON_CLASS,
  QUIET_BUTTON_CLASS,
} from '@/constants/ui';

export function OrderPrivateNote({
  onAdd,
}: {
  onAdd: (body: string) => Promise<unknown>;
}) {
  const { t } = useTranslation('art');
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          QUIET_BUTTON_CLASS,
          '-ml-3 inline-flex items-center gap-1.5',
        )}
      >
        <Plus aria-hidden className="size-4" />
        {t('commission.artistOrder.note.add')}
      </button>
    );
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!body.trim()) return;
    setSaving(true);
    try {
      await onAdd(body.trim());
      setBody('');
      setOpen(false);
    } catch {
      toast.error(t('commission.artistOrder.saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={(event) => void submit(event)}
      className="space-y-2 rounded-xl bg-sunken px-5 py-4 sm:px-6"
    >
      <label className="block space-y-1.5">
        <span className="text-[13px] font-semibold text-text-2">
          {t('commission.artistOrder.onlyYouSee')}
        </span>
        <Textarea
          autoFocus
          value={body}
          onChange={(event) => setBody(event.target.value)}
          className="min-h-20 rounded-lg border-control bg-field text-[15px] shadow-none md:text-[15px] dark:bg-field"
        />
      </label>
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => setOpen(false)}
          className={OUTLINE_BUTTON_CLASS}
        >
          {t('commission.artistOrder.cancel')}
        </Button>
        <Button
          type="submit"
          disabled={!body.trim() || saving}
          className={PRIMARY_BUTTON_CLASS}
        >
          {t('commission.artistOrder.note.save')}
        </Button>
      </div>
    </form>
  );
}
