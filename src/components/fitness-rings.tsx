"use client";

type RingConfig = {
  progress: number; // 0..1
  color: string;
  label?: string;
};

export function ActivityRings({
  size = 116,
  strokeWidth = 10,
  rings,
  centerText,
  ariaLabel,
}: {
  size?: number;
  strokeWidth?: number;
  rings: RingConfig[];
  centerText?: string;
  ariaLabel?: string;
}) {
  const center = size / 2;
  const gap = 3;

  return (
    <div
      className="relative inline-grid place-items-center shrink-0"
      style={{ width: size, height: size }}
      aria-label={ariaLabel}
      role={ariaLabel ? "img" : undefined}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        {rings.map((ring, index) => {
          const radius = Math.max(4, center - strokeWidth / 2 - index * (strokeWidth + gap));
          const circumference = 2 * Math.PI * radius;
          const clamped = Math.max(0, Math.min(1, ring.progress));
          const dashOffset = circumference * (1 - clamped);
          return (
            <g key={index}>
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={ring.color}
                strokeOpacity={0.18}
                strokeWidth={strokeWidth}
              />
              {clamped > 0 && (
                <circle
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke={ring.color}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  style={{ transition: "stroke-dashoffset 450ms ease" }}
                />
              )}
            </g>
          );
        })}
      </svg>
      {centerText && (
        <span className="absolute inset-0 grid place-items-center text-xs font-extrabold tabular-nums">
          {centerText}
        </span>
      )}
    </div>
  );
}

export function BrandRingsLogo({ size = 22 }: { size?: number }) {
  return (
    <ActivityRings
      size={size}
      strokeWidth={2.5}
      rings={[
        { progress: 0.82, color: "var(--ring-move)" },
        { progress: 0.72, color: "var(--ring-exercise)" },
        { progress: 0.65, color: "var(--ring-stand)" },
      ]}
    />
  );
}
