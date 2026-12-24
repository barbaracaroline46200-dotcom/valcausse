import { formatDate, joursAvantDebut } from '@/lib/annee-agricole'

/** Date de début d'un contrat, avec le compte à rebours s'il n'a pas encore démarré. */
export default function DebutContrat({ dateDebut, compact }: { dateDebut?: string | null; compact?: boolean }) {
  const jours = joursAvantDebut(dateDebut)
  if (compact) {
    return jours != null
      ? <span className="chip-neutral">Démarre dans {jours} j</span>
      : null
  }
  if (!dateDebut) return <span className="text-gray-300">—</span>
  return (
    <>
      <span className={jours != null ? 'text-gray-500' : 'text-gray-700'}>{formatDate(dateDebut)}</span>
      {jours != null && <span className="block text-[11px] text-gray-500">dans {jours} j</span>}
    </>
  )
}
