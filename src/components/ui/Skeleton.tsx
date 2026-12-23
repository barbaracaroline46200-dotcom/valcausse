import { cn } from '@/lib/utils'

/** Bloc gris qui « respire » pendant le chargement. */
export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <span aria-hidden="true" className={cn('skeleton block', className)} style={style} />
}

const LARGEURS = ['70%', '50%', '80%', '60%', '45%', '75%', '55%', '65%']

/** Forme de la page affichée tout de suite, en attendant les données. */
export function PageSkeleton({ title, kpis = 0, rows = 8 }: { title?: string; kpis?: number; rows?: number }) {
  return (
    <div className="space-y-6 max-w-[1400px]" aria-busy="true" aria-label={title ? `Chargement : ${title}` : 'Chargement'}>
      <div>
        {title
          ? <h1 className="page-title">{title}</h1>
          : <Skeleton className="h-8 w-64" />}
        <Skeleton className="h-4 w-48 mt-2" />
      </div>
      {kpis > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: kpis }).map((_, i) => (
            <div key={i} className="card space-y-3">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-7 w-24" />
              <Skeleton className="h-3 w-20" />
            </div>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <Skeleton className="h-9 w-32 rounded-lg" />
        <Skeleton className="h-9 w-36 rounded-lg" />
        <Skeleton className="h-9 w-28 rounded-lg" />
      </div>
      <div className="card-section overflow-hidden">
        <div className="h-10 bg-gray-50 border-b border-gray-200" />
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="grid grid-cols-[110px_1fr_1fr_90px_80px] gap-5 items-center px-5 py-4 border-b border-gray-100 last:border-0">
            <Skeleton className="h-3" />
            <Skeleton className="h-3" style={{ width: LARGEURS[i % LARGEURS.length] }} />
            <Skeleton className="h-3" style={{ width: LARGEURS[(i + 3) % LARGEURS.length] }} />
            <Skeleton className="h-3" />
            <Skeleton className="h-6 rounded-md" />
          </div>
        ))}
      </div>
    </div>
  )
}
