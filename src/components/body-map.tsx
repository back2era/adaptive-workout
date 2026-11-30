"use client";

import { muscleLabels } from "@/domain/labels";
import type { Locale, MuscleId } from "@/domain/types";

type BodyMapProps = {
  locale: Locale;
  mode: "select" | "heatmap";
  selected?: MuscleId[];
  onToggle?: (muscle: MuscleId) => void;
  volume?: Record<MuscleId, { sets: number; frequency: number }>;
};

export function BodyMap({ locale, mode, selected = [], onToggle, volume }: BodyMapProps) {
  const maxSets = volume ? Math.max(1, ...Object.values(volume).map((v) => v.sets)) : 1;

  function fillFor(muscle: MuscleId) {
    if (mode === "select") {
      return selected.includes(muscle) ? "var(--accent)" : "var(--surface-alt)";
    }
    const sets = volume?.[muscle]?.sets ?? 0;
    if (sets === 0) return "var(--surface-alt)";
    const ratio = sets / maxSets;
    if (ratio >= 0.7) return "var(--ring-move)";
    if (ratio >= 0.35) return "var(--ring-exercise)";
    return "var(--ring-stand)";
  }

  function opacityFor(muscle: MuscleId) {
    if (mode === "select") return selected.includes(muscle) ? 0.92 : 0.7;
    const sets = volume?.[muscle]?.sets ?? 0;
    return sets === 0 ? 0.45 : 0.9;
  }

  function regionProps(muscle: MuscleId) {
    const label = muscleLabels[muscle][locale];
    const setsInfo = volume ? ` (${volume[muscle]?.sets ?? 0})` : "";
    const interactive = mode === "select" && Boolean(onToggle);
    return {
      fill: fillFor(muscle),
      fillOpacity: opacityFor(muscle),
      stroke: "var(--surface)",
      strokeWidth: 1.5,
      className: interactive ? "cursor-pointer transition-opacity hover:opacity-100" : "transition-all",
      role: interactive ? ("button" as const) : undefined,
      tabIndex: interactive ? 0 : undefined,
      "aria-label": `${label}${setsInfo}`,
      "aria-pressed": interactive ? selected.includes(muscle) : undefined,
      onClick: interactive ? () => onToggle?.(muscle) : undefined,
      onKeyDown: interactive
        ? (e: React.KeyboardEvent) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onToggle?.(muscle);
            }
          }
        : undefined,
    };
  }

  return (
    <div className="grid grid-cols-2 gap-4 items-center justify-items-center py-1">
      {/* Front Silhouette */}
      <figure className="grid justify-items-center gap-1.5">
        <svg viewBox="0 0 140 260" className="h-52 w-auto select-none" aria-label={locale === "zh" ? "正面肌群" : "Front muscles"}>
          {/* Head & Neck */}
          <circle cx="70" cy="24" r="14" fill="var(--surface-alt)" opacity="0.65" />
          <rect x="63" y="38" width="14" height="10" rx="4" fill="var(--surface-alt)" opacity="0.65" />
          {/* Shoulders */}
          <ellipse cx="38" cy="60" rx="13" ry="11" {...regionProps("shoulders")} />
          <ellipse cx="102" cy="60" rx="13" ry="11" {...regionProps("shoulders")} />
          {/* Chest */}
          <path d="M47 50 Q70 55 93 50 L91 78 Q70 82 49 78 Z" {...regionProps("chest")} />
          {/* Biceps */}
          <rect x="24" y="72" width="14" height="32" rx="7" {...regionProps("biceps")} />
          <rect x="102" y="72" width="14" height="32" rx="7" {...regionProps("biceps")} />
          {/* Forearms */}
          <rect x="22" y="106" width="12" height="30" rx="6" fill="var(--surface-alt)" opacity="0.5" />
          <rect x="106" y="106" width="12" height="30" rx="6" fill="var(--surface-alt)" opacity="0.5" />
          {/* Core / Abs */}
          <rect x="52" y="82" width="36" height="48" rx="9" {...regionProps("core")} />
          {/* Quads */}
          <path d="M46 134 L68 134 L65 190 L44 190 Z" {...regionProps("quads")} />
          <path d="M72 134 L94 134 L96 190 L75 190 Z" {...regionProps("quads")} />
          {/* Calves (front/lower leg) */}
          <rect x="46" y="196" width="16" height="44" rx="7" {...regionProps("calves")} />
          <rect x="78" y="196" width="16" height="44" rx="7" {...regionProps("calves")} />
        </svg>
        <figcaption className="muted text-xs font-semibold">
          {locale === "zh" ? "正面" : "Front"}
        </figcaption>
      </figure>

      {/* Back Silhouette */}
      <figure className="grid justify-items-center gap-1.5">
        <svg viewBox="0 0 140 260" className="h-52 w-auto select-none" aria-label={locale === "zh" ? "背面肌群" : "Back muscles"}>
          {/* Head & Neck */}
          <circle cx="70" cy="24" r="14" fill="var(--surface-alt)" opacity="0.65" />
          <rect x="63" y="38" width="14" height="10" rx="4" fill="var(--surface-alt)" opacity="0.65" />
          {/* Shoulders rear */}
          <ellipse cx="38" cy="60" rx="12" ry="10" {...regionProps("shoulders")} />
          <ellipse cx="102" cy="60" rx="12" ry="10" {...regionProps("shoulders")} />
          {/* Back / Lats */}
          <path d="M46 50 L94 50 L87 104 L53 104 Z" {...regionProps("back")} />
          {/* Triceps */}
          <rect x="24" y="72" width="14" height="32" rx="7" {...regionProps("triceps")} />
          <rect x="102" y="72" width="14" height="32" rx="7" {...regionProps("triceps")} />
          {/* Forearms */}
          <rect x="22" y="106" width="12" height="30" rx="6" fill="var(--surface-alt)" opacity="0.5" />
          <rect x="106" y="106" width="12" height="30" rx="6" fill="var(--surface-alt)" opacity="0.5" />
          {/* Lower Back */}
          <rect x="55" y="106" width="30" height="20" rx="6" fill="var(--surface-alt)" opacity="0.55" />
          {/* Glutes */}
          <ellipse cx="57" cy="138" rx="14" ry="13" {...regionProps("glutes")} />
          <ellipse cx="83" cy="138" rx="14" ry="13" {...regionProps("glutes")} />
          {/* Hamstrings */}
          <path d="M46 154 L67 154 L65 192 L45 192 Z" {...regionProps("hamstrings")} />
          <path d="M73 154 L94 154 L95 192 L75 192 Z" {...regionProps("hamstrings")} />
          {/* Calves */}
          <rect x="46" y="196" width="16" height="44" rx="7" {...regionProps("calves")} />
          <rect x="78" y="196" width="16" height="44" rx="7" {...regionProps("calves")} />
        </svg>
        <figcaption className="muted text-xs font-semibold">
          {locale === "zh" ? "背面" : "Back"}
        </figcaption>
      </figure>
    </div>
  );
}
