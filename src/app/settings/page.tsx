'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useApp } from '@/components/app-provider';
import { emptyState } from '@/data/repository';
import { goalLabels } from '@/domain/labels';

const themes = [
  { id: 'system', zh: '跟随系统', en: 'System' },
  { id: 'light', zh: '浅色', en: 'Light' },
  { id: 'dark', zh: '深色', en: 'Dark' },
] as const;

export default function SettingsPage() {
  const { state, ready, pending, t, mutate, refresh, error, readSafetyHold, clearSafetyHold } = useApp();
  const [confirmClear, setConfirmClear] = useState(false);
  const [cleared, setCleared] = useState(false);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const clearButton = useRef<HTMLButtonElement>(null);
  const { profile } = state;

  useEffect(() => {
    if (confirmClear) cancelButton.current?.focus();
  }, [confirmClear]);

  async function clearLocalData() {
    const hold = readSafetyHold();
    const resetId = crypto.randomUUID();
    const saved = await mutate(() => ({ ...emptyState(), resetId }));
    if (saved) {
      clearSafetyHold(hold);
      setConfirmClear(false);
      setCleared(true);
    }
  }

  return (
    <section className="screen">
      <header className="screen-header">
        <div>
          <span className="eyebrow">{t('偏好与存储', 'Preferences and storage')}</span>
          <h1>{t('设置', 'Settings')}</h1>
          <p className="muted">{t('调整训练偏好、界面语言和显示方式。', 'Manage your training preferences, language, and appearance.')}</p>
        </div>
      </header>

      {!ready && !error && <p role="status" className="muted">{t('正在读取本机设置…', 'Loading your local preferences…')}</p>}
      {error && (
        <div className="alert">
          <p role="alert">{t('本机存储出现问题。重新读取后可以重试。', 'Local storage encountered a problem. Reload your local data to try again.')}</p>
          <button type="button" className="button secondary mt-3" onClick={() => void refresh()} disabled={pending}>{t('重新读取', 'Reload local data')}</button>
        </div>
      )}

      <section className="panel stack" aria-labelledby="training-preferences">
        <h2 id="training-preferences" className="text-xl font-bold">{t('训练偏好', 'Training preferences')}</h2>
        {state.painPaused && (
          <p className="alert danger">{t('你在训练中记录了异常疼痛。再次训练前，请重新完成筛查。', 'You reported unusual pain during training. Complete the screening again before starting another session.')}</p>
        )}
        {profile ? (
          <dl className="cols">
            <div><dt className="muted text-xs">{t('训练目标', 'Training goal')}</dt><dd className="font-bold mt-0.5">{goalLabels[profile.goal][state.locale]}</dd></div>
            <div><dt className="muted text-xs">{t('每周训练天数上限', 'Training days per week')}</dt><dd className="font-bold mt-0.5">{t(`${profile.maxDays} 天`, `${profile.maxDays} days`)}</dd></div>
            <div><dt className="muted text-xs">{t('单次时间上限', 'Time per session')}</dt><dd className="font-bold mt-0.5">{t(`${profile.minutes} 分钟`, `${profile.minutes} minutes`)}</dd></div>
          </dl>
        ) : ready && (
          <p className="muted">{t('完成问卷后，你的训练偏好会显示在这里。', 'Your training preferences will appear here once you complete the questionnaire.')}</p>
        )}
        <div>
          <Link className="button secondary" href="/onboarding/">
            {state.painPaused ? t('重新完成筛查', 'Review screening') : profile ? t('编辑训练偏好', 'Edit training preferences') : t('开始填写问卷', 'Start questionnaire')}
          </Link>
        </div>
      </section>

      <section className="panel stack" aria-labelledby="appearance-preferences">
        <h2 id="appearance-preferences" className="text-xl font-bold">{t('界面', 'Display')}</h2>
        <fieldset className="stack">
          <legend className="mb-2 font-semibold">{t('语言', 'Language')}</legend>
          <div className="choice-group">
            <button type="button" className="choice" lang="zh-CN" aria-pressed={state.locale === 'zh'} disabled={!ready || pending} onClick={() => void mutate((current) => ({ ...current, locale: 'zh' }))}>简体中文</button>
            <button type="button" className="choice" lang="en" aria-pressed={state.locale === 'en'} disabled={!ready || pending} onClick={() => void mutate((current) => ({ ...current, locale: 'en' }))}>English</button>
          </div>
        </fieldset>
        <fieldset className="stack">
          <legend className="mb-2 font-semibold">{t('主题', 'Theme')}</legend>
          <div className="choice-group">
            {themes.map(({ id, zh, en }) => (
              <button
                type="button"
                key={id}
                className="choice"
                data-testid={`theme-${id}`}
                aria-pressed={state.theme === id}
                disabled={!ready || pending}
                onClick={() => void mutate((current) => ({ ...current, theme: id }))}
              >
                {t(zh, en)}
              </button>
            ))}
          </div>
        </fieldset>
      </section>

      <section className="panel stack" aria-labelledby="data-preferences">
        <h2 id="data-preferences" className="text-xl font-bold">{t('本机数据', 'Local data')}</h2>
        <p className="muted">{t('你的资料、计划和训练记录保存在此设备的浏览器中。更换浏览器或清除网站数据后，此处的训练记录将无法从应用恢复。', 'Your preferences, plans, and workouts are stored in this browser. Changing browsers or clearing site data removes access to those records through the app.')}</p>
        {cleared && (
          <p className="pill" data-testid="clear-local-success" role="status">{t('已清除本机的 Adaptive Workout 数据。', 'Adaptive Workout data has been cleared from this browser.')}</p>
        )}
        {confirmClear ? (
          <div className="alert danger stack" role="group" aria-labelledby="confirm-local-clear">
            <p id="confirm-local-clear">{t('清除操作会删除这个浏览器内的所有资料、计划和训练记录。确认清除吗？', 'Clearing removes all preferences, plans, and workout records from this browser. Clear them now?')}</p>
            <div className="flex flex-wrap gap-2">
              <button ref={cancelButton} type="button" className="button secondary" disabled={pending} onClick={() => {
                setConfirmClear(false);
                requestAnimationFrame(() => clearButton.current?.focus());
              }}>{t('取消', 'Cancel')}</button>
              <button type="button" className="button danger" data-testid="confirm-clear-local-data" disabled={!ready || pending} onClick={() => void clearLocalData()}>{t('确认清除', 'Confirm clear')}</button>
            </div>
          </div>
        ) : (
          <div><button ref={clearButton} type="button" className="button danger" data-testid="clear-local-data" disabled={!ready || pending} onClick={() => { setCleared(false); setConfirmClear(true); }}>{t('清除本机数据', 'Clear local data')}</button></div>
        )}
      </section>
    </section>
  );
}
