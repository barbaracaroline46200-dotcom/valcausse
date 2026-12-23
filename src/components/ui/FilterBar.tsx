'use client'
import { useState } from 'react'
import { Filter, X, RotateCcw, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface FilterConfig {
  key: string
  label: string
  options: { value: string; label: string }[]
  value: string
  onChange: (v: string) => void
}

interface FilterBarProps {
  filters: FilterConfig[]
  onReset: () => void
  /** Contenu aligné à droite sur la même ligne (ex. bascule de vue) */
  right?: React.ReactNode
}

export default function FilterBar({ filters, onReset, right }: FilterBarProps) {
  const [open, setOpen] = useState(false)
  const activeFilters = filters.filter(f => f.value !== '')
  const hasActive = activeFilters.length > 0

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 flex-wrap">
        <button
          onClick={() => setOpen(o => !o)}
          className={cn(
            'btn',
            hasActive
              ? 'border border-accent/30 bg-accent-soft text-accent'
              : 'border border-gray-300 bg-white text-gray-900 font-medium hover:bg-gray-50'
          )}
        >
          <Filter size={16} />
          Filtres
          {hasActive && (
            <span className="bg-accent text-white text-[11px] rounded-full min-w-[20px] h-5 px-1 flex items-center justify-center font-bold tabular-nums">
              {activeFilters.length}
            </span>
          )}
          <ChevronDown size={14} className={cn('transition-transform', open && 'rotate-180')} />
        </button>

        {hasActive && (
          <button onClick={onReset} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800">
            <RotateCcw size={14} />
            Réinitialiser
          </button>
        )}
        {right && <div className="ml-auto flex items-center gap-2">{right}</div>}
      </div>

      {open && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3 p-4 bg-white rounded-xl border border-line">
          {filters.map(f => (
            <div key={f.key}>
              <label className="label">{f.label}</label>
              <select
                value={f.value}
                onChange={e => f.onChange(e.target.value)}
                className="input"
              >
                <option value="">Tous</option>
                {f.options.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}

      {hasActive && (
        <div className="flex flex-wrap gap-2">
          {activeFilters.map(f => (
            <span
              key={f.key}
              className="inline-flex items-center gap-1.5 h-7 pl-3 pr-2 bg-white border border-gray-300 rounded-full text-xs font-medium text-gray-900"
            >
              <span className="text-gray-500">{f.label} :</span>
              {f.options.find(o => o.value === f.value)?.label ?? f.value}
              <button
                onClick={() => f.onChange('')}
                aria-label={`Retirer le filtre ${f.label}`} className="text-gray-500 hover:text-gray-900 ml-0.5"
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
