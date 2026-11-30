'use client';

import { Pause, Play } from 'lucide-react';
import { useEffect, useState } from 'react';

interface ExerciseDemoProps {
  exerciseId: string;
  name: string;
  t: (zh: string, en: string) => string;
  autoPlay?: boolean;
}

/**
 * Displays the two-frame start/peak demonstration photos from free-exercise-db
 * with interactive step selection and an optional looping animation toggle.
 */
export function ExerciseDemo({ exerciseId, name, t, autoPlay = false }: ExerciseDemoProps) {
  const [frame, setFrame] = useState<0 | 1>(0);
  const [playing, setPlaying] = useState(autoPlay);

  useEffect(() => {
    setFrame(0);
    setPlaying(autoPlay);
  }, [exerciseId, autoPlay]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setFrame((current) => (current === 0 ? 1 : 0));
    }, 950);
    return () => window.clearInterval(timer);
  }, [playing]);

  return (
    <div className="grid gap-2.5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3">
      <div className="grid grid-cols-2 gap-2">
        {[0, 1].map((idx) => {
          const step = idx as 0 | 1;
          const active = frame === step;
          return (
            <button
              key={step}
              type="button"
              onClick={() => {
                setPlaying(false);
                setFrame(step);
              }}
              className="group relative overflow-hidden rounded-xl border text-left transition-all cursor-pointer p-0 bg-black/5"
              style={{
                borderColor: active ? 'var(--accent)' : 'var(--line)',
                boxShadow: active ? '0 0 0 1px var(--accent)' : 'none',
              }}
              aria-pressed={active}
            >
              <img
                src={`/exercises/${exerciseId}/${step}.jpg`}
                alt={`${name} — ${step === 0 ? t('起始位置', 'Start position') : t('发力顶峰', 'Peak contraction')}`}
                loading="lazy"
                className="aspect-[4/3] w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <span
                className="absolute bottom-1.5 left-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold backdrop-blur-md"
                style={{
                  background: active ? 'var(--accent)' : 'rgba(0, 0, 0, 0.65)',
                  color: active ? 'var(--accent-ink)' : '#ffffff',
                }}
              >
                {step === 0 ? t('01 起始', '01 Start') : t('02 发力', '02 Peak')}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="muted">
          {frame === 0
            ? t('当前高亮：起始准备姿态', 'Highlighted: Starting position')
            : t('当前高亮：发力收缩位置', 'Highlighted: Peak position')}
        </span>
        <button
          type="button"
          className="quick-pill !h-7 !px-2.5 !text-[11px] inline-flex items-center gap-1"
          onClick={() => setPlaying((prev) => !prev)}
        >
          {playing ? <Pause size={11} aria-hidden="true" /> : <Play size={11} aria-hidden="true" />}
          {playing ? t('暂停轮播', 'Pause loop') : t('轮播演示', 'Play loop')}
        </button>
      </div>
    </div>
  );
}
