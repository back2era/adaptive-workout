'use client';

import { Download, Upload } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useApp } from '@/components/app-provider';
import { emptyState } from '@/data/repository';
import { goalLabels, splitLabels } from '@/domain/labels';
import type { AppState } from '@/domain/types';

const themes = [
  { id: 'system', zh: '跟随系统', en: 'System' },
  { id: 'light', zh: '浅色', en: 'Light' },
  { id: 'dark', zh: '深色', en: 'Dark' },
] as const;

export default function SettingsPage() {
  const { state, ready, pending, t, mutate, refresh, error, readSafetyHold, clearSafetyHold } = useApp();
  const [confirmClear, setConfirmClear] = useState(false);
  const [cleared, setCleared] = useState(false);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const clearButton = useRef<HTMLButtonElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { profile } = state;

  useEffect(() => {
    if (confirmClear) cancelButton.current?.focus();
  }, [confirmClear]);

  function exportBackup() {
    const payload = JSON.stringify({ exportedAt: new Date().toISOString(), app: 'adaptive-workout', state }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `adaptive-workout-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setBackupMessage(t('已导出本机备份文件（JSON）。', 'Backup JSON downloaded.'));
  }

  async function importBackup(file: File | undefined) {
    if (!file) return;
    setBackupMessage(null);
    try {
      const parsed = JSON.parse(await file.text()) as { state?: AppState };
      const imported = parsed?.state;
      if (!imported || !Array.isArray(imported.plans) || !Array.isArray(imported.sessions)) {
        setBackupMessage(t('备份文件格式无效，未更改现有数据。', 'Invalid backup file format. No data changed.'));
        return;
      }
      const saved = await mutate((current) => ({
        ...imported,
        revision: current.revision,
        resetId: current.resetId,
      }));
      if (saved) {
        setBackupMessage(t('备份已成功恢复到本机。', 'Backup restored to this browser.'));
      }
    } catch {
      setBackupMessage(t('读取备份文件失败，请确认文件为有效的 JSON 备份。', 'Could not read backup file. Check that it is valid JSON.'));
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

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
          <p className="muted">{t('调整训练偏好、界面语言、备份和显示方式。', 'Manage your training preferences, language, backups, and appearance.')}</p>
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
          <p className="alert danger">{t('你在训练中记录了异常疼痛。再次训练前，请重新完成安全确认。', 'You reported unusual pain during training. Complete the safety check again before starting another session.')}</p>
        )}
        {profile ? (
          <dl className="cols">
            <div><dt className="muted text-xs">{t('训练目标', 'Training goal')}</dt><dd className="font-bold mt-0.5">{goalLabels[profile.goal][state.locale]}</dd></div>
            <div><dt className="muted text-xs">{t('分化模式', 'Training split')}</dt><dd className="font-bold mt-0.5">{splitLabels[profile.splitPreference ?? 'auto'][state.locale]}</dd></div>
            <div><dt className="muted text-xs">{t('单次时间上限', 'Time per session')}</dt><dd className="font-bold mt-0.5">{t(`${profile.minutes} 分钟`, `${profile.minutes} minutes`)}</dd></div>
          </dl>
        ) : ready && (
          <p className="muted">{t('完成快速配置后，你的训练偏好会显示在这里。', 'Your training preferences will appear here once you complete quick setup.')}</p>
        )}
        <div>
          <Link className="button secondary" href="/onboarding/">
            {state.painPaused ? t('重新完成筛查', 'Review screening') : profile ? t('编辑训练偏好', 'Edit training preferences') : t('开始快速定制', 'Start quick setup')}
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
        <h2 id="data-preferences" className="text-xl font-bold">{t('本机数据与备份', 'Local data & backup')}</h2>
        <p className="muted">{t('你的资料、计划和训练记录均保留在当前浏览器。可随时导出 JSON 备份文件用于换机或防丢。', 'Your preferences, plans, and logs stay in this browser. Export a JSON backup anytime to move devices safely.')}</p>

        <div className="button-row">
          <button type="button" className="button secondary" disabled={!ready || pending} onClick={exportBackup}>
            <Download size={16} />
            {t('导出 JSON 备份', 'Export JSON backup')}
          </button>
          <label className="button secondary cursor-pointer">
            <Upload size={16} />
            <span>{t('导入备份恢复', 'Import backup')}</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              disabled={!ready || pending}
              onChange={(e) => void importBackup(e.target.files?.[0])}
            />
          </label>
        </div>
        {backupMessage && <p className="pill" role="status">{backupMessage}</p>}

        <div className="divider" />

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
