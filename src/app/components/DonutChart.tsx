"use client";

export default function DonutChart({
  segments,
  size = 120,
}: {
  segments: { label: string; amount: number; color: string }[];
  size?: number;
}) {
  const total = segments.reduce((s, d) => s + d.amount, 0);
  if (total === 0)
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-full border-[14px] border-white/10 flex items-center justify-center"
      >
        <span className="text-[10px] text-white/30">데이터 없음</span>
      </div>
    );

  const radius = 35;
  const cx = 50;
  const cy = 50;
  const circ = 2 * Math.PI * radius;
  let cumulative = 0;

  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <circle
        cx={cx}
        cy={cy}
        r={radius}
        fill="none"
        stroke="rgba(255,255,255,0.07)"
        strokeWidth="20"
      />
      {segments
        .filter((s) => s.amount > 0)
        .map((seg, i) => {
          const ratio = seg.amount / total;
          const dash = ratio * circ;
          const gap = circ - dash;
          const rotation = (cumulative / circ) * 360 - 90;
          cumulative += dash;
          return (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth="20"
              strokeDasharray={`${dash} ${gap}`}
              transform={`rotate(${rotation} ${cx} ${cy})`}
            />
          );
        })}
    </svg>
  );
}
