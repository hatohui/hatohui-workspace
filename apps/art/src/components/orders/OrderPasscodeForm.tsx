'use client';

import { useTranslation } from '@hatohui/i18n';
import { Button, Input, Label, Spinner } from '@hatohui/ui';
import type { useClientPasscode } from '@/hooks/useClientPasscode';
import { PASSCODE_MAX_LENGTH, PASSCODE_MIN_LENGTH } from '@/constants/queue';
import {
  FIELD_CLASS,
  OUTLINE_BUTTON_CLASS,
  QUIET_BUTTON_CLASS,
} from '@/constants/ui';

export function OrderPasscodeForm({
  passcode,
}: {
  passcode: ReturnType<typeof useClientPasscode>;
}) {
  const { t } = useTranslation('art');

  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        passcode.submit();
      }}
    >
      <Label htmlFor="order-passcode" className="text-[14px]">
        {t('orders.passcode.newLabel')}
      </Label>
      <div className="flex flex-wrap gap-2">
        <Input
          id="order-passcode"
          type="password"
          autoFocus
          autoComplete="new-password"
          minLength={PASSCODE_MIN_LENGTH}
          maxLength={PASSCODE_MAX_LENGTH}
          value={passcode.passcode}
          aria-invalid={Boolean(passcode.error)}
          aria-describedby="order-passcode-hint"
          onChange={(event) => passcode.setPasscode(event.target.value)}
          className={`${FIELD_CLASS} min-w-0 flex-1 basis-48 sm:max-w-xs`}
        />
        <Button
          type="submit"
          variant="outline"
          disabled={!passcode.canSave || passcode.isSaving}
          className={OUTLINE_BUTTON_CLASS}
        >
          {passcode.isSaving && <Spinner />}
          {t('orders.passcode.save')}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={passcode.cancel}
          className={`${QUIET_BUTTON_CLASS} text-text-2`}
        >
          {t('gallery.upload.cancel')}
        </Button>
      </div>
      <p
        id="order-passcode-hint"
        role={passcode.error ? 'alert' : undefined}
        className={
          passcode.error
            ? 'text-[13px] text-destructive'
            : 'text-[13px] text-text-2'
        }
      >
        {passcode.error ??
          t('orders.passcode.hint', { min: PASSCODE_MIN_LENGTH })}
      </p>
    </form>
  );
}
