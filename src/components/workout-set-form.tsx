'use client';

import { ChevronDown } from 'lucide-react';
import type { FormEvent } from 'react';
import type { LoadMode } from '../domain/types';

export type SetDraftFields = {
  kilograms: string;
  band: string;
  reps: string;
  rir: string;
  fatigue: string;
  notes: string;
};

export const emptySetFields: SetDraftFields = {
  kilograms: '',
  band: '',
  reps: '',
  rir: '',
  fatigue: '',
  notes: '',
};

type SetFormProps = {
  t: (zh: string, en: string) => string;
  fields: SetDraftFields;
  mode: LoadMode;
  suggestedGrams: number | null;
  disabled: boolean;
  onChange: (fields: SetDraftFields) => void;
  onComplete: () => void;
  onSkip: () => void;
};

export function WorkoutSetForm({
  t,
  fields,
  mode,
  suggestedGrams,
  disabled,
  onChange,
  onComplete,
  onSkip,
}: SetFormProps) {
  const weightLabel = mode === 'perHand'
    ? t('单手重量（kg）', 'Weight per hand (kg)')
    : mode === 'stack'
      ? t('器械读数（kg）', 'Machine setting (kg)')
      : t('总重量（kg）', 'Total weight (kg)');
  const update = (field: keyof SetDraftFields, value: string) => onChange({ ...fields, [field]: value });
  const weighted = mode !== 'bodyweight' && mode !== 'band';

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onComplete();
  }

  return (
    <form onSubmit={submit} className="mt-5 grid gap-4">
      <div className={`grid gap-3 ${mode === 'bodyweight' ? '' : 'min-[360px]:grid-cols-2'}`}>
        {weighted && (
          <div className="grid content-start gap-1">
            <label className="field">
              <span>{weightLabel}</span>
              <input
                name="weight"
                data-testid="set-weight"
                type="number"
                inputMode="decimal"
                min="0"
                max="1000"
                step="0.001"
                required
                value={fields.kilograms}
                disabled={disabled}
                onChange={(event) => update('kilograms', event.target.value)}
              />
            </label>
            {suggestedGrams !== null && fields.kilograms === '' && (
              <button className="button quiet compact justify-self-start" type="button" disabled={disabled} onClick={() => update('kilograms', String(suggestedGrams / 1000))}>
                {t('填入', 'Use')} {suggestedGrams / 1000} kg
              </button>
            )}
          </div>
        )}
        {mode === 'band' && (
          <label className="field">
            <span>{t('弹力带阻力（选填）', 'Band resistance (optional)')}</span>
            <input
              name="band"
              type="text"
              maxLength={60}
              value={fields.band}
              placeholder={t('例如：中等阻力', 'E.g. medium')}
              disabled={disabled}
              onChange={(event) => update('band', event.target.value)}
            />
          </label>
        )}
        <label className="field">
          <span>{t('完成次数', 'Reps completed')}</span>
          <input
            name="reps"
            data-testid="set-reps"
            type="number"
            inputMode="numeric"
            min="1"
            max="100"
            step="1"
            required
            value={fields.reps}
            disabled={disabled}
            onChange={(event) => update('reps', event.target.value)}
          />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <button className="button primary grow" type="submit" disabled={disabled} data-testid="save-set">
          {t('确认本组', 'Save set')}
        </button>
        <button className="button secondary" type="button" disabled={disabled} onClick={onSkip}>
          {t('跳过本组', 'Skip set')}
        </button>
      </div>
      <details className="rounded-xl border border-[var(--line)] p-3.5">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">
          {t('记录 RIR、疲劳和备注', 'Log RIR, fatigue, and notes')}
          <ChevronDown aria-hidden="true" size={17} />
        </summary>
        <div className="mt-3 grid gap-3 min-[480px]:grid-cols-2">
          <label className="field">
            <span>{t('还可完成几次（RIR）', 'Reps in reserve (RIR)')}</span>
            <select name="rir" value={fields.rir} disabled={disabled} onChange={(event) => update('rir', event.target.value)}>
              <option value="">{t('未记录', 'Not recorded')}</option>
              {[0, 1, 2, 3, 4, 5].map((value) => (
                <option key={value} value={value}>{value === 5 ? '5+' : value}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{t('主观疲劳', 'Perceived fatigue')}</span>
            <select name="fatigue" value={fields.fatigue} disabled={disabled} onChange={(event) => update('fatigue', event.target.value)}>
              <option value="">{t('未记录', 'Not recorded')}</option>
              {[t('很低', 'Very low'), t('低', 'Low'), t('中等', 'Moderate'), t('高', 'High'), t('很高', 'Very high')].map((label, index) => (
                <option key={index} value={index + 1}>{label}</option>
              ))}
            </select>
          </label>
          <label className="field min-[480px]:col-span-2">
            <span>{t('本组备注', 'Set notes')}</span>
            <textarea
              name="notes"
              rows={2}
              maxLength={240}
              value={fields.notes}
              disabled={disabled}
              onChange={(event) => update('notes', event.target.value)}
            />
          </label>
        </div>
      </details>
    </form>
  );
}
