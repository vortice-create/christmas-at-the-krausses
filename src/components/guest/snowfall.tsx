import type { CSSProperties } from "react";

// Fixed values (no randomness) so the server and the browser draw the same flakes.
const FLAKES = Array.from({ length: 22 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  size: 2 + (i % 4),
  duration: 14 + ((i * 5) % 13),
  delay: -((i * 7) % 23),
  drift: ((i % 5) - 2) * 14,
  opacity: 0.35 + (i % 4) * 0.12,
}));

/** Light decorative snowfall; never blocks taps and is hidden for reduced-motion visitors. */
export function Snowfall() {
  return (
    <div aria-hidden="true" className="snowfall pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {FLAKES.map((f, i) => (
        <span
          key={i}
          className="snowflake bg-ivory"
          style={
            {
              left: `${f.left}%`,
              width: `${f.size}px`,
              height: `${f.size}px`,
              opacity: f.opacity,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              "--snow-drift": `${f.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
