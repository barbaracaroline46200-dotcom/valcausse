import { cn } from '@/lib/utils'

interface ProgressBarProps {
  value: number
  total: number
  className?: string
  showLabel?: boolean
  /** Couleur de la barre (ex. couleur de la céréale). Par défaut : accent du thème, vert à 100 %. */
  color?: string
}

export default function ProgressBar({ value, total, className, showLabel = true, color }: ProgressBarProps) {
  const pct = total > 0 ? Math.min(100, (value / total) * 100) : 0
  const fill = pct >= 100 ? '#2F6B3E' : color ?? 'var(--accent)'

  return (
    <div className={cn('space-y-1', className)}>
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: fill }} />
      </div>
      {showLabel && (
        <div className="flex justify-between text-xs text-gray-500 tabular-nums">
          <span>{value.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} t livrées</span>
          <span className="font-medium">{pct.toFixed(0)} %</span>
        </div>
      )}
    </div>
  )
}
