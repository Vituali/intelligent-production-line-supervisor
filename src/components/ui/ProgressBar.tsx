interface ProgressBarProps {
  value: number
  max: number
  color?: string
  className?: string
}

export function ProgressBar({ value, max, color = 'bg-emerald-500', className = '' }: ProgressBarProps) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div className={`h-1.5 w-full overflow-hidden rounded-full bg-zinc-800 ${className}`}>
      <div
        className={`h-full rounded-full transition-all duration-300 ease-out ${color}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}
