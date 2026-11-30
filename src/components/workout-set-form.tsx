'use client';

import { ChevronDown, Flame, Minus, Plus } from 'lucide-react';
import type { FormEvent } from 'react';
import { calculateBarbellPlates } from '../domain/progression';
import type { LoadMode } from '../domain/types';

export type SetDraftFields = {
  kilograms: string;
  band: string;
  reps: string;
  rir: string;
  fatigue: string;
  notes: string;
  isWarmup: boolean;
};

export const emptySetFields: SetDraftFields = {
  kilograms: '',
  band: '',
  reps: '',
  rir: '',
  fatigue: '',
  notes: '',
  isWarmup: false,
};

type SetFormProps = {
  t: (zh: string, en: string) => string;
  fields: SetDraftFields;
  mode: LoadMode;
  isBarbell?: boolean;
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
  isBarbell = false,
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
  const update = <K extends keyof SetDraftFields>(field: K, value: SetDraftFields[K]) =>
    onChange({ ...fields, [field]: value });
  const weighted = mode !== 'bodyweight' && mode !== 'band';

  const enteredGrams = fields.kilograms.trim() !== '' && Number.isFinite(Number(fields.kilograms))
    ? Math.round(Number(fields.kilograms) * 1000)
    : suggestedGrams;
  const plates = isBarbell && enteredGrams !== null ? calculateBarbellPlates(enteredGrams) : null;

  function stepWeight(delta: number) {
    const base = fields.kilograms.trim() === ''
      ? (suggestedGrams !== null ? suggestedGrams / 1000 : 0)
      : Number(fields.kilograms);
    const current = Number.isFinite(base) ? base : 0;
    const next = Math.max(0, Math.min(1000, Math.round((current + delta) * 100) / 100));
    update('kilograms', String(next));
  }

  function stepReps(delta: number) {
    const base = fields.reps.trim() === '' ? 8 : Number(fields.reps);
    const current = Number.isFinite(base) ? Math.round(base) : 8;
    const next = Math.max(1, Math.min(100, current + delta));
    update('reps', String(next));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onComplete();
  }

  return (
    <form onSubmit={submit} className="mt-5 grid gap-4">
      <div className={`grid gap-3 ${mode === 'bodyweight' ? '' : 'min-[440px]:grid-cols-2'}`}>
        {weighted && (
          <div className="stepper-box">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-[var(--muted)]" htmlFor="workout-set-weight">
                {weightLabel}
              </label>
              {suggestedGrams !== null && fields.kilograms === '' && (
                <button
                  className="pill cursor-pointer border-0"
                  type="button"
                  disabled={disabled}
                  onClick={() => update('kilograms', String(suggestedGrams / 1000))}
                >
                  {t('填入', 'Use')} {suggestedGrams / 1000} kg
                </button>
              )}
            </div>
            <div className="stepper-row">
              <button
                type="button"
                className="stepper-btn"
                disabled={disabled}
                onClick={() => stepWeight(-2.5)}
                aria-label={t('减少 2.5 公斤', 'Decrease 2.5 kg')}
              >
                <Minus size={16} />
              </button>
              <input
                id="workout-set-weight"
                name="weight"
                data-testid="set-weight"
                className="stepper-input"
                type="number"
                inputMode="decimal"
                min="0"
                max="1000"
                step="0.001"
                required
                placeholder={suggestedGrams !== null ? String(suggestedGrams / 1000) : '0'}
                value={fields.kilograms}
                disabled={disabled}
                onChange={(event) => update('kilograms', event.target.value)}
              />
              <button
                type="button"
                className="stepper-btn"
                disabled={disabled}
                onClick={() => stepWeight(2.5)}
                aria-label={t('增加 2.5 公斤', 'Increase 2.5 kg')}
              >
                <Plus size={16} />
              </button>
            </div>
            {plates && plates.length > 0 && (
              <p className="text-[11px] font-semibold text-[var(--accent)] tabular-nums">
                {t(`20kg 杠 · 每边挂 ${plates.join(' + ')} kg`, `20kg bar · ${plates.join(' + ')} kg/side`)}
              </p>
            )}
          </div>
        )}

        {mode === 'band' && (
          <div className="stepper-box">
            <label className="field">
              <span className="text-xs font-semibold text-[var(--muted)]">{t('弹力带阻力（选填）', 'Band resistance (optional)')}</span>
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
          </div>
        )}

        <div className="stepper-box">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-semibold text-[var(--muted)]" htmlFor="workout-set-reps">
              {t('完成次数', 'Reps completed')}
            </label>
          </div>
          <div className="stepper-row">
            <button
              type="button"
              className="stepper-btn"
              disabled={disabled}
              onClick={() => stepReps(-1)}
              aria-label={t('减少 1 次', 'Decrease 1 rep')}
            >
              <Minus size={16} />
            </button>
            <input
              id="workout-set-reps"
              name="reps"
              data-testid="set-reps"
              className="stepper-input"
              type="number"
              inputMode="numeric"
              min="1"
              max="100"
              step="1"
              required
              placeholder="10"
              value={fields.reps}
              disabled={disabled}
              onChange={(event) => update('reps', event.target.value)}
            />
            <button
              type="button"
              className="stepper-btn"
              disabled={disabled}
              onClick={() => stepReps(1)}
              aria-label={t('增加 1 次', 'Increase 1 rep')}
            >
              <Plus size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Quick RIR & Warm-up Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--line)] bg-[var(--surface-subtle)] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[var(--muted)]">
            {t('余力（RIR）', 'RIR')}
          </span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('快速选择 RIR', 'Quick RIR select')}>
            {[0, 1, 2, 3, 4, 5].map((value) => {
              const strVal = String(value);
              const active = fields.rir === strVal;
              return (
                <button
                  key={value}
                  type="button"
                  className="quick-pill"
                  aria-pressed={active}
                  disabled={disabled}
                  onClick={() => update('rir', active ? '' : strVal)}
                >
                  {value === 5 ? '5+' : value}
                </button>
              );
            })}
          </div>
        </div>
        <button
          type="button"
          className="quick-pill !rounded-full flex items-center gap-1"
          aria-pressed={fields.isWarmup}
          disabled={disabled}
          onClick={() => update('isWarmup', !fields.isWarmup)}
        >
          <Flame size={13} />
          {t('热身组', 'Warm-up')}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button className="button primary grow min-h-[48px]" type="submit" disabled={disabled} data-testid="save-set">
          {fields.isWarmup ? t('记录热身组', 'Log warm-up set') : t('确认本组', 'Save set')}
        </button>
        <button className="button secondary min-h-[48px]" type="button" disabled={disabled} onClick={onSkip}>
          {t('跳过本组', 'Skip set')}
        </button>
      </div>

      <details className="rounded-2xl border border-[var(--line)] bg-[var(--surface-subtle)] p-3.5">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold">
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
