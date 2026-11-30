'use client';

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

type WeeklyChartProps = {
  weeks: { key: string; label: string; count: number }[];
  t: (zh: string, en: string) => string;
};

export function AnalyticsWeeklyChart({ weeks, t }: WeeklyChartProps) {
  const title = t('每周完成的训练', 'Completed workouts by week');
  const workouts = t('训练次数', 'Workouts');
  return (
    <figure
      className="panel grid min-w-0 gap-3 p-5 sm:p-6"
      aria-label={title}
      data-testid="weekly-workout-chart"
    >
      <figcaption className="grid gap-1">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="muted text-sm">{t('最近八周，按训练开始时的本地日期统计。', 'Last eight weeks, grouped by local workout start date.')}</p>
      </figcaption>
      <div className="h-55 min-w-0" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart data={weeks} margin={{ top: 10, right: 3, bottom: 5, left: -20 }}>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} tick={{ fill: 'var(--muted)' }} tickMargin={10} minTickGap={12} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} tick={{ fill: 'var(--muted)' }} />
            <Tooltip
              contentStyle={{ background: 'var(--surface)', borderColor: 'var(--line)', borderRadius: 10 }}
              labelStyle={{ color: 'var(--ink)' }}
              itemStyle={{ color: 'var(--ink)' }}
              cursor={{ fill: 'var(--tint)', opacity: 0.6 }}
            />
            <Bar dataKey="count" name={workouts} fill="var(--accent)" radius={[4, 4, 0, 0]} maxBarSize={42} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ul className="sr-only" aria-label={workouts}>
        {weeks.map((week) => <li key={week.key}>{week.label} · {week.count} {workouts}</li>)}
      </ul>
    </figure>
  );
}
