import { TONE_CLASSES, scoreTone } from "./score";

/**
 * A meter ring for a 0-100 score: the arc length is the score, its color carries the band
 * (always paired with a text label by the caller), and the track is a lighter step of the
 * same hue. The number itself is the headline, in the UI sans.
 */
export function ScoreRing({
  score,
  size = 168,
  stroke = 14,
  label,
  numberClass = "text-5xl",
  caption,
}: {
  score: number;
  size?: number;
  stroke?: number;
  /** Accessible name, e.g. "Uyum skoru 77/100: Güçlü uyum". */
  label: string;
  numberClass?: string;
  caption?: string;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const tone = TONE_CLASSES[scoreTone(clamped)];

  return (
    <div role="img" aria-label={label} className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className={tone.track} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped / 100)}
          className={`${tone.stroke} transition-[stroke-dashoffset] duration-700 ease-out`}
        />
      </svg>
      <div aria-hidden className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`leading-none font-semibold tracking-tight text-ink ${numberClass}`}>{clamped}</span>
        {caption ? <span className="mt-1 text-xs font-medium text-ink-3">{caption}</span> : null}
      </div>
    </div>
  );
}
