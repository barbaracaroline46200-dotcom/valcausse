'use client'
import { useState } from 'react'
import { formatDate } from '@/lib/annee-agricole'

interface Props {
  livraison: any
  isAdmin?: boolean
  /** Si omis, l'indicateur est en lecture seule (pas de clic). */
  onToggle?: (livraisonId: string, field: string, current: boolean) => void
  /** Si fourni (avec isAdmin), permet de saisir la date/semaine souhaitée directement ici,
   *  sans attendre que la livraison apparaisse dans l'onglet "à organiser". */
  onSaveDate?: (livraison: any, field: 'date_souhaitee' | 'semaine_souhaitee', value: string) => void
}

const ETAPES = [
  { field: 'agriculteur_contacte', label: 'Agriculteur contacté', color: 'bg-blue-500' },
  { field: 'pdf_envoye', label: 'PDF transporteur envoyé', color: 'bg-orange-500' },
  { field: 'transporteur_contacte', label: 'Transporteur confirmé', color: 'bg-green-500' },
] as const

/** Aperçu compact de l'avancement d'une livraison planifiée : date connue
 *  (prévue si ferme, sinon souhaitée) + les 3 étapes du suivi transport. */
export default function AvancementLivraison({ livraison: l, isAdmin, onToggle, onSaveDate }: Props) {
  const [dateSouhaitee, setDateSouhaitee] = useState(l.date_souhaitee ?? '')
  const [semaineSouhaitee, setSemaineSouhaitee] = useState(l.semaine_souhaitee ?? '')

  const editable = isAdmin && !!onSaveDate
  const dateFerme = l.date_prevue ? formatDate(l.date_prevue) : (l.semaine_prevue ? `Sem. ${l.semaine_prevue}` : null)
  const dateSouhaiteeAffichee = l.date_souhaitee ? formatDate(l.date_souhaitee) : (l.semaine_souhaitee ? `Sem. ${l.semaine_souhaitee}` : null)

  function save(field: 'date_souhaitee' | 'semaine_souhaitee', value: string) {
    if (field === 'date_souhaitee') setSemaineSouhaitee('')
    else setDateSouhaitee('')
    onSaveDate!(l, field, value)
  }

  return (
    <div className="flex flex-col gap-1.5 min-w-[140px]">
      {dateFerme ? (
        <span className="text-xs font-semibold text-green-700">📅 {dateFerme}</span>
      ) : editable ? (
        <div className="space-y-1">
          <input
            type="date"
            value={dateSouhaitee}
            onChange={e => setDateSouhaitee(e.target.value)}
            onBlur={e => save('date_souhaitee', e.target.value)}
            title="Date souhaitée"
            className="text-xs border border-gray-200 rounded px-1 py-0.5 w-full focus:outline-none focus:border-blue-400"
          />
          <input
            type="text"
            placeholder="ou sem. ex: S23"
            value={semaineSouhaitee}
            onChange={e => setSemaineSouhaitee(e.target.value)}
            onBlur={e => save('semaine_souhaitee', e.target.value)}
            className="text-xs border border-gray-200 rounded px-1 py-0.5 w-full focus:outline-none focus:border-blue-400"
          />
        </div>
      ) : dateSouhaiteeAffichee ? (
        <span className="text-xs font-medium text-blue-600">Souhait : {dateSouhaiteeAffichee}</span>
      ) : (
        <span className="text-xs text-gray-400">Aucune date</span>
      )}
      <div className="flex items-center gap-1">
        {ETAPES.map((etape, i) => {
          const done = !!l[etape.field]
          const clickable = !!onToggle && isAdmin
          return (
            <button
              key={etape.field}
              type="button"
              disabled={!clickable}
              onClick={() => onToggle && onToggle(l.id, etape.field, done)}
              title={`${etape.label}${done ? ' — fait' : ''}`}
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold transition-colors ${
                done ? `${etape.color} text-white` : 'bg-gray-200 text-gray-400'
              } ${clickable ? 'cursor-pointer hover:brightness-95' : 'cursor-default'}`}
            >
              {i + 1}
            </button>
          )
        })}
      </div>
    </div>
  )
}
