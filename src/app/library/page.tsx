'use client';

import { useState } from 'react';
import { useApp } from '@/components/app-provider';
import { catalog } from '@/data/catalog';
import { equipmentLabels, muscleLabels, patternLabels } from '@/domain/labels';
import type { EquipmentId, Exercise, MuscleId } from '@/domain/types';

const equipment = Object.keys(equipmentLabels) as EquipmentId[];
const muscles = Object.keys(muscleLabels) as MuscleId[];
const byId = new Map(catalog.exercises.map((exercise) => [exercise.id, exercise]));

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
          <p className="muted">{t('按肌群和器械查找动作，了解怎么练以及可以用什么替换。', 'Find exercises by muscle or equipment, then see how they work and what you can swap in.')}</p>
        </div>
      </header>

      <div className="panel stack">
        <label className="field">
          <span>{t('搜索动作', 'Search exercises')}</span>
          <input
            type="search"
            data-testid="exercise-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('搜索中英文动作名或肌群', 'Search an English or Chinese name or a muscle')}
          />
        </label>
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

      <section className="stack" aria-label={t('搜索结果', 'Search results')}>
        <p className="muted" role="status">{t(`${matches.length} 个动作`, `${matches.length} ${matches.length === 1 ? 'exercise' : 'exercises'}`)}</p>
        {matches.length === 0 && (
          <div className="panel stack">
            <h2>{t('没有匹配的动作', 'No matching exercises')}</h2>
            <p className="muted">{t('试试其他关键词，或清除筛选条件。', 'Try another keyword or clear the filters.')}</p>
            <div><button className="button" type="button" onClick={() => { setQuery(''); setMuscle(''); setGear(''); }}>{t('清除筛选', 'Clear filters')}</button></div>
          </div>
        )}
        {matches.map((exercise) => (
          <details className="panel group" key={exercise.id}>
            <summary className="flex cursor-pointer list-none items-start justify-between gap-4 [&::-webkit-details-marker]:hidden">
              <span>
                <span className="block text-lg font-semibold">{exercise.name[locale]}</span>
                <span className="muted block text-sm">{exercise.name[locale === 'zh' ? 'en' : 'zh']}</span>
                <span className="mt-3 flex flex-wrap gap-2">
                  <span className="pill">{patternLabels[exercise.pattern][locale]}</span>
                  <span className="pill">{listMuscles(exercise.primary)}</span>
                </span>
              </span>
              <span aria-hidden="true" className="muted text-xl group-open:rotate-180">⌄</span>
            </summary>
            <div className="stack mt-5">
              <dl className="cols text-sm">
                <div><dt className="muted">{t('所需器械', 'Equipment required')}</dt><dd>{listEquipment(exercise.equipment)}</dd></div>
                <div><dt className="muted">{t('类型与难度', 'Type and difficulty')}</dt><dd>{exercise.kind === 'compound' ? t('复合', 'Compound') : t('孤立', 'Isolation')} · {exercise.difficulty === 1 ? t('入门', 'Introductory') : exercise.difficulty === 2 ? t('进阶', 'Intermediate') : t('熟练', 'Advanced')}</dd></div>
                {!!exercise.secondary.length && <div><dt className="muted">{t('次要参与', 'Secondary muscles')}</dt><dd>{listMuscles(exercise.secondary)}</dd></div>}
                {exercise.unilateral && <div><dt className="muted">{t('计次', 'Rep counting')}</dt><dd>{t('左右两侧分别完成', 'Perform on both sides')}</dd></div>}
              </dl>
              <div><h3 className="font-semibold">{t('怎么做', 'How to do it')}</h3><p className="muted">{exercise.instructions[locale]}</p></div>
              <div><h3 className="font-semibold">{t('注意事项', 'Setup and precautions')}</h3><p className="muted">{exercise.cautions[locale]}</p></div>
              {exercise.substitutes.length > 0 && (
                <div>
                  <h3 className="font-semibold">{t('同类替代动作', 'Related substitutions')}</h3>
                  <ul className="mt-2 space-y-1">
                    {exercise.substitutes.map((substitute) => {
                      const alternative = byId.get(substitute);
                      return alternative && <li key={alternative.id}>{alternative.name[locale]} <span className="muted text-sm">· {listEquipment(alternative.equipment)}</span></li>;
                    })}
                  </ul>
                </div>
              )}
            </div>
          </details>
        ))}
      </section>
    </section>
  );
}
