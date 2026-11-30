'use client';

import { ChevronDown, Dumbbell, Search } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '@/components/app-provider';
import { BodyMap } from '@/components/body-map';
import { catalog } from '@/data/catalog';
import { equipmentLabels, muscleLabels, patternLabels } from '@/domain/labels';
import type { EquipmentId, Exercise, MuscleId } from '@/domain/types';

const equipment = Object.keys(equipmentLabels) as EquipmentId[];
const muscles = Object.keys(muscleLabels) as MuscleId[];
const byId = new Map(catalog.exercises.map((exercise) => [exercise.id, exercise]));
const badgeTones = [
  { bg: 'rgba(250, 17, 79, 0.14)', color: 'var(--ring-move)' },
  { bg: 'var(--tint)', color: 'var(--accent)' },
  { bg: 'rgba(0, 163, 255, 0.14)', color: 'var(--ring-stand)' },
];

function searchText(exercise: Exercise) {
  const labels = [
    exercise.name,
    patternLabels[exercise.pattern],
    ...[...exercise.primary, ...exercise.secondary].map((id) => muscleLabels[id]),
    ...exercise.equipment.map((id) => equipmentLabels[id]),
  ];
  return [exercise.id, ...labels.flatMap(({ zh, en }) => [zh, en])].join(' ').normalize('NFKC').toLowerCase();
}

const searchIndex = new Map(catalog.exercises.map((exercise) => [exercise.id, searchText(exercise)]));

export default function ExerciseLibraryPage() {
  const { state, t } = useApp();
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<MuscleId | ''>('');
  const [gear, setGear] = useState<EquipmentId | 'none' | 'mine' | ''>('');
  const locale = state.locale;
  const selectedGear = gear === 'mine' && !state.profile ? '' : gear;
  const words = query.normalize('NFKC').trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = catalog.exercises.filter((exercise) => {
    const text = searchIndex.get(exercise.id) ?? '';
    if (!words.every((word) => text.includes(word))) return false;
    if (muscle && !exercise.primary.includes(muscle) && !exercise.secondary.includes(muscle)) return false;
    if (selectedGear === 'none') return exercise.equipment.length === 0;
    if (selectedGear === 'mine') return exercise.equipment.every((id) => state.profile?.equipment.includes(id));
    return !selectedGear || exercise.equipment.includes(selectedGear);
  });

  function listEquipment(items: EquipmentId[]) {
    return items.length
      ? items.map((item) => equipmentLabels[item][locale]).join(t('、', ', '))
      : t('徒手', 'Bodyweight');
  }

  function listMuscles(items: MuscleId[]) {
    return items.map((item) => muscleLabels[item][locale]).join(t('、', ', '));
  }

  return (
    <section className="screen">
      <header className="screen-header">
        <div>
          <span className="eyebrow">{t('动作指南', 'Movement guide')}</span>
          <h1>{t('动作库', 'Exercise library')}</h1>
          <p className="muted">{t('点击人体肌群图或按器械筛选动作，查看动作要领与替换选项。', 'Tap the body map or filter by equipment to inspect technique and alternatives.')}</p>
        </div>
      </header>

      <div className="panel grid gap-5 lg:grid-cols-[1.35fr_0.9fr] items-center">
        <div className="stack">
          <label className="field">
            <span>{t('搜索动作', 'Search exercises')}</span>
            <div className="relative">
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true" />
              <input
                type="search"
                data-testid="exercise-search"
                className="!pl-10"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('搜索中英文动作名或肌群', 'Search an English or Chinese name or a muscle')}
              />
            </div>
          </label>

          {/* Quick Muscle Filter Chips */}
          <div className="flex flex-wrap gap-1.5" aria-label={t('快速按肌群筛选', 'Quick muscle filter')}>
            <button
              type="button"
              className="quick-pill !rounded-full"
              aria-pressed={muscle === ''}
              onClick={() => setMuscle('')}
            >
              {t('全部', 'All')}
            </button>
            {muscles.map((id) => (
              <button
                key={id}
                type="button"
                className="quick-pill !rounded-full"
                aria-pressed={muscle === id}
                onClick={() => setMuscle(muscle === id ? '' : id)}
              >
                {muscleLabels[id][locale]}
              </button>
            ))}
          </div>

          <div className="cols">
            <label className="field">
              <span>{t('肌群', 'Muscle')}</span>
              <select data-testid="exercise-muscle" value={muscle} onChange={(event) => setMuscle(event.target.value as MuscleId | '')}>
                <option value="">{t('全部肌群', 'All muscles')}</option>
                {muscles.map((id) => <option key={id} value={id}>{muscleLabels[id][locale]}</option>)}
              </select>
            </label>
            <label className="field">
              <span>{t('器械', 'Equipment')}</span>
              <select data-testid="exercise-equipment" value={selectedGear} onChange={(event) => setGear(event.target.value as typeof gear)}>
                <option value="">{t('全部器械', 'All equipment')}</option>
                <option value="none">{t('徒手', 'Bodyweight')}</option>
                {!!state.profile && <option value="mine">{t('适合我的器械', 'Fits my equipment')}</option>}
                {equipment.map((id) => <option key={id} value={id}>{equipmentLabels[id][locale]}</option>)}
              </select>
            </label>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-subtle)] p-3">
          <BodyMap
            locale={locale}
            mode="select"
            selected={muscle ? [muscle] : []}
            onToggle={(id) => setMuscle(muscle === id ? '' : id)}
          />
        </div>
      </div>

      <section className="stack" aria-label={t('搜索结果', 'Search results')}>
        <p className="muted text-sm font-medium" role="status">{t(`${matches.length} 个动作`, `${matches.length} ${matches.length === 1 ? 'exercise' : 'exercises'}`)}</p>
        {matches.length === 0 && (
          <div className="panel empty">
            <h2>{t('没有匹配的动作', 'No matching exercises')}</h2>
            <p className="muted">{t('试试其他关键词，或清除筛选条件。', 'Try another keyword or clear the filters.')}</p>
            <div>
              <button className="button secondary" type="button" onClick={() => { setQuery(''); setMuscle(''); setGear(''); }}>
                {t('清除筛选', 'Clear filters')}
              </button>
            </div>
          </div>
        )}
        <div className="grid gap-3 md:grid-cols-2">
          {matches.map((exercise, index) => {
            const tone = badgeTones[index % badgeTones.length];
            return (
              <details className="panel group self-start" key={exercise.id}>
                <summary className="flex cursor-pointer list-none items-start justify-between gap-3 [&::-webkit-details-marker]:hidden">
                  <span className="flex items-start gap-3 min-w-0">
                    <span
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-full"
                      style={{ background: tone.bg, color: tone.color }}
                      aria-hidden="true"
                    >
                      <Dumbbell size={18} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-base font-bold leading-snug">{exercise.name[locale]}</span>
                      <span className="muted block text-xs mt-0.5">{exercise.name[locale === 'zh' ? 'en' : 'zh']}</span>
                      <span className="mt-2.5 flex flex-wrap gap-1.5">
                        <span className="pill">{patternLabels[exercise.pattern][locale]}</span>
                        <span className="pill-muted">{listMuscles(exercise.primary)}</span>
                      </span>
                    </span>
                  </span>
                  <ChevronDown size={18} aria-hidden="true" className="muted shrink-0 mt-1 transition-transform group-open:rotate-180" />
                </summary>
                <div className="stack mt-4 border-t border-[var(--line)] pt-4">
                  <dl className="cols text-sm">
                    <div><dt className="muted text-xs">{t('所需器械', 'Equipment required')}</dt><dd className="font-medium mt-0.5">{listEquipment(exercise.equipment)}</dd></div>
                    <div><dt className="muted text-xs">{t('类型与难度', 'Type and difficulty')}</dt><dd className="font-medium mt-0.5">{exercise.kind === 'compound' ? t('复合', 'Compound') : t('孤立', 'Isolation')} · {exercise.difficulty === 1 ? t('入门', 'Introductory') : exercise.difficulty === 2 ? t('进阶', 'Intermediate') : t('熟练', 'Advanced')}</dd></div>
                    {!!exercise.secondary.length && <div><dt className="muted text-xs">{t('次要参与', 'Secondary muscles')}</dt><dd className="font-medium mt-0.5">{listMuscles(exercise.secondary)}</dd></div>}
                    {exercise.unilateral && <div><dt className="muted text-xs">{t('计次', 'Rep counting')}</dt><dd className="font-medium mt-0.5">{t('左右两侧分别完成', 'Perform on both sides')}</dd></div>}
                  </dl>
                  <div><h3 className="font-semibold text-sm">{t('怎么做', 'How to do it')}</h3><p className="muted text-sm mt-1">{exercise.instructions[locale]}</p></div>
                  <div><h3 className="font-semibold text-sm">{t('注意事项', 'Setup and precautions')}</h3><p className="muted text-sm mt-1">{exercise.cautions[locale]}</p></div>
                  {exercise.substitutes.length > 0 && (
                    <div>
                      <h3 className="font-semibold text-sm">{t('同类替代动作', 'Related substitutions')}</h3>
                      <ul className="mt-1.5 space-y-1 text-sm">
                        {exercise.substitutes.map((substitute) => {
                          const alternative = byId.get(substitute);
                          return alternative && <li key={alternative.id}>{alternative.name[locale]} <span className="muted text-xs">· {listEquipment(alternative.equipment)}</span></li>;
                        })}
                      </ul>
                    </div>
                  )}
                </div>
              </details>
            );
          })}
        </div>
      </section>
    </section>
  );
}
