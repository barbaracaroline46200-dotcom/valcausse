import { cn } from '@/lib/utils'
import type { FamilleType, StatutContrat } from '@/types'
import { getAnneeAgricoleLabel, statutAffiche } from '@/lib/annee-agricole'
import { couleurCereale } from '@/lib/theme'

export function BadgeFamille({ famille }: { famille: FamilleType }) {
  const negoce = famille === 'negoce'
  return (
    <span className={negoce ? 'badge-negoce' : 'badge-appro'}>
      <span className={cn('w-1.5 h-1.5 rounded-full', negoce ? 'bg-brun-600' : 'bg-or-500')} />
      {negoce ? 'Négoce' : 'Appro'}
    </span>
  )
}

export function BadgeAnnee({ dateStr }: { dateStr?: string | null }) {
  if (!dateStr) return null
  return <span className="chip-neutral">{getAnneeAgricoleLabel(new Date(dateStr))}</span>
}

/**
 * Statut affiché d'un contrat. Un contrat « en cours » en base est précisé :
 * - « Pas démarré » si sa date de début est dans le futur ;
 * - « En retard » s'il a passé sa date de fin avec encore du reliquat (`enRetard`).
 */
export function BadgeStatut({ statut, dateDebut, enRetard }: {
  statut: StatutContrat; dateDebut?: string | null; enRetard?: boolean
}) {
  switch (statutAffiche(statut, dateDebut, enRetard)) {
    case 'clos':        return <span className="badge-clos">Clos</span>
    case 'en_retard':   return <span className="chip-danger">En retard</span>
    case 'pas_demarre': return <span className="chip-neutral">Pas démarré</span>
    default:            return <span className="badge-en_cours">En cours</span>
  }
}

export function BadgeAlerte({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn('badge-alerte', className)}>{children}</span>
}

export function BadgeNombre({ n, rouge }: { n: number; rouge?: boolean }) {
  return (
    <span className={cn(
      'inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-xs font-semibold tabular-nums',
      rouge ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-700'
    )}>
      {n}
    </span>
  )
}

/** Point de couleur + nom du produit (couleur fixe par céréale). */
export function ProduitPastille({ nom, className }: { nom?: string | null; className?: string }) {
  const c = couleurCereale(nom)
  return (
    <span className={cn('inline-flex items-center gap-1.5 min-w-0', className)}>
      <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: c.dot }} />
      <span className="truncate">{nom ?? '—'}</span>
    </span>
  )
}

/** Étiquette produit teintée (cartes, en-têtes). */
export function BadgeProduit({ nom }: { nom?: string | null }) {
  const c = couleurCereale(nom)
  return (
    <span className="chip" style={{ backgroundColor: c.bg, color: c.fg }}>{nom ?? '—'}</span>
  )
}
