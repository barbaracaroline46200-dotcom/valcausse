'use client'
import { useState } from 'react'
import { Trash2, AlertTriangle, Check, ChevronDown, Phone, FileDown, Truck } from 'lucide-react'
import { couleurCereale } from '@/lib/theme'
import { cn } from '@/lib/utils'
import { formatTonnes, formatMois } from '@/lib/annee-agricole'
import AlerteNote from '@/components/ui/AlerteNote'
import Link from 'next/link'

interface Props {
  livraison: any
  moisCourant: string
  moisSuivant: string
  isAdmin?: boolean
  onConfirme: () => void  // appelé quand transporteur_contacte → reload dashboard
  onDelete?: () => void
  selected?: boolean
  onToggleSelect?: () => void
}

export default function LivraisonAOrganiser({ livraison: l, moisCourant, moisSuivant, isAdmin, onConfirme, onDelete, selected, onToggleSelect }: Props) {
  // État local propre à cette livraison — initialisé depuis le serveur, géré localement
  const [agri, setAgri] = useState(!!l.agriculteur_contacte)
  const [pdf, setPdf] = useState(!!l.pdf_envoye)
  const [transporteur, setTransporteur] = useState(!!l.transporteur_contacte)
  const [dateSouhaitee, setDateSouhaitee] = useState(l.date_souhaitee ?? '')
  const [semaineSouhaitee, setSemaineSouhaitee] = useState(l.semaine_souhaitee ?? '')
  const [datePrevue, setDatePrevue] = useState(l.date_prevue ?? '')
  const [semainePrevue, setSemainePrevue] = useState(l.semaine_prevue ?? '')
  const [saving, setSaving] = useState(false)

  const ca = l.contrat_achat
  // Vente départ silo : pas de contrat d'achat, les infos viennent directement du contrat de vente lié
  const cv = l.contrat_vente
  // Vente liée à une livraison : seul le lien direct (contrat_vente_id, → cv) fait foi. Pas
  // de repli sur ca.contrats_vente[0] — une livraison "Silo" sans vente précise se
  // retrouvait sinon attribuée à l'agriculteur de la première vente du contrat.
  const agriDest = cv?.agriculteur
  const produitNom = ca?.produit?.nom ?? cv?.produit?.nom
  const origineLabel = ca?.fournisseur?.nom ?? (cv ? 'Vente directe (départ silo)' : undefined)
  // Contrat d'achat clos : plus rien à y organiser, l'action se passe sur la vente
  // (reliquat resté sans source — cf. "Ventes à resourcer" sur le tableau de bord)
  const achatActionnable = ca && ca.statut !== 'clos'
  const lienContrat = achatActionnable ? `/contrats/${ca.id}` : cv ? `/ventes/${cv.id}` : ca ? `/contrats/${ca.id}` : '#'
  const numeroContratAffiche = achatActionnable ? ca.numero_contrat : (cv?.numero_contrat ?? ca?.numero_contrat)
  // Le transporteur de la livraison peut avoir été réaffecté, différent du transporteur par défaut du contrat
  const transporteurEffectif = l.transporteur ?? ca?.transporteur
  const moisLiv = l.mois_prevu?.slice(0, 7) ?? ''
  const isRetard = moisLiv < moisCourant.slice(0, 7)
  const isProchain = moisSuivant && moisLiv >= moisSuivant.slice(0, 7)

  const step1ok = agri || !!dateSouhaitee || !!semaineSouhaitee
  const step2ok = step1ok && pdf
  const step3ok = transporteur
  const etapeActive = step3ok ? 0 : step2ok ? 3 : step1ok ? 2 : 1

  async function patch(body: object) {
    await fetch(`/api/livraisons/${l.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  }

  async function toggleAgri() {
    const val = !agri
    setAgri(val)
    await patch({ agriculteur_contacte: val })
  }

  async function togglePdf() {
    const val = !pdf
    setPdf(val)
    await patch({ pdf_envoye: val })
  }

  async function toggleTransporteur() {
    const val = !transporteur
    setTransporteur(val)
    setSaving(true)
    await patch({ transporteur_contacte: val })
    if (val) {
      // Case cochée → passe en CMR → recharger le dashboard
      onConfirme()
    }
    setSaving(false)
  }

  async function saveDate(field: string, value: string) {
    if (field === 'date_souhaitee') {
      setDateSouhaitee(value)
      await patch({ date_souhaitee: value || null, semaine_souhaitee: value ? null : undefined, agriculteur_contacte: !!value || agri })
      if (value) setAgri(true)
    } else if (field === 'semaine_souhaitee') {
      setSemaineSouhaitee(value)
      await patch({ semaine_souhaitee: value || null, date_souhaitee: value ? null : undefined, agriculteur_contacte: !!value || agri })
      if (value) setAgri(true)
    } else if (field === 'date_prevue') {
      setDatePrevue(value)
      await patch({ date_prevue: value || null, semaine_prevue: null })
    } else if (field === 'semaine_prevue') {
      setSemainePrevue(value)
      await patch({ semaine_prevue: value || null, date_prevue: null })
    }
  }

  const [ouvert, setOuvert] = useState(false)
  const couleur = couleurCereale(produitNom)
  const agriNom = [agriDest?.civilite, agriDest?.nom].filter(Boolean).join(' ') || (cv?.destination_silo ? (cv.silo_nom ?? 'Silo') : '—')
  const souhait = dateSouhaitee ? new Date(dateSouhaitee).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }) : semaineSouhaitee
  const prevu = datePrevue ? new Date(datePrevue).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }) : semainePrevue

  const etapes = [
    { n: 1, label: 'Agri', ok: step1ok },
    { n: 2, label: 'PDF', ok: step2ok },
    { n: 3, label: 'Transp.', ok: step3ok },
  ]
  const champ = 'h-8 rounded-md border border-gray-300 bg-white px-2 text-[13px] focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/15'

  return (
    <div className={cn(selected ? 'bg-accent-soft/60' : isRetard ? 'bg-red-50/40' : '', step3ok && 'opacity-60')}>
      {/* Ligne compacte */}
      <div className="flex items-center gap-3 px-5 py-2.5 min-h-[56px]">
        {onToggleSelect && (
          <input
            type="checkbox"
            checked={!!selected}
            onChange={onToggleSelect}
            className="w-4 h-4 cursor-pointer accent-[var(--accent)] shrink-0"
            aria-label="Sélectionner pour un envoi groupé"
            title="Sélectionner pour un envoi groupé"
          />
        )}
        <span className={cn('w-[86px] shrink-0', isRetard ? 'chip-danger' : isProchain ? 'chip-info' : 'chip-neutral', 'justify-center')}>
          {formatMois(l.mois_prevu)}
        </span>

        <div
          role="button" tabIndex={0}
          onClick={() => setOuvert(o => !o)}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOuvert(o => !o) } }}
          aria-expanded={ouvert}
          className="flex-1 min-w-0 text-left cursor-pointer grid grid-cols-[minmax(190px,1.6fr)_minmax(130px,1fr)_minmax(100px,0.7fr)] gap-4 items-center">
          <span className="min-w-0">
            <span className="flex items-center gap-2 text-sm font-semibold text-gray-900 truncate">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: couleur.dot }} />
              <span className="truncate">{produitNom}</span>
              <span className="tabular-nums font-semibold text-gray-900 shrink-0">{formatTonnes(l.quantite_prevue)}</span>
            </span>
            <span className="flex items-center gap-1.5 text-xs text-gray-500 min-w-0 pl-4">
              <span className="truncate">{origineLabel}</span>
              {numeroContratAffiche && (
                <Link
                  href={lienContrat}
                  onClick={e => e.stopPropagation()}
                  className="shrink-0 font-semibold text-accent hover:underline tabular-nums"
                  title="Ouvrir le contrat"
                >
                  {numeroContratAffiche}
                </Link>
              )}
            </span>
          </span>
          <span className="min-w-0">
            <span className="block text-[13px] text-gray-900 truncate">{agriNom}</span>
            <span className="block text-xs text-gray-500 truncate">{souhait ? `souhaité ${souhait}` : 'pas de date souhaitée'}</span>
          </span>
          <span className="min-w-0">
            <span className="block text-[13px] text-gray-700 truncate">{transporteurEffectif?.nom ?? '—'}</span>
            <span className="block text-xs text-gray-500 truncate">{prevu ? `prévu ${prevu}` : ' '}</span>
          </span>
        </div>

        {/* Étapes 1-2-3 */}
        <div className="hidden md:flex items-center shrink-0" aria-label="Avancement">
          {etapes.map((e, i) => {
            const actif = etapeActive === e.n
            return (
              <div key={e.n} className="flex items-center">
                {i > 0 && <span className={cn('w-3 h-px', etapes[i - 1].ok ? 'bg-green-400' : 'bg-gray-300')} />}
                <span
                  title={['Agri contacté', 'PDF envoyé au transporteur', 'Transporteur confirmé'][i]}
                  className={cn('inline-flex items-center gap-1 h-6 pl-1 pr-2 rounded-full text-[11px] font-semibold border',
                    e.ok ? 'bg-green-100 text-green-700 border-green-200'
                      : actif ? 'bg-accent text-white border-accent'
                      : 'bg-white text-gray-500 border-gray-200')}
                >
                  <span className={cn('w-4 h-4 rounded-full flex items-center justify-center text-[10px]', e.ok ? 'bg-green-600 text-white' : actif ? 'bg-white/25' : 'bg-gray-100')}>
                    {e.ok ? <Check size={10} strokeWidth={3} /> : e.n}
                  </span>
                  {e.label}
                </span>
              </div>
            )
          })}
        </div>

        {/* Action du moment */}
        <div className="w-[150px] shrink-0 flex justify-end">
          {etapeActive === 1 && (
            <button onClick={toggleAgri} className="btn-secondary btn-sm">
              <Phone size={13} /> Agri contacté
            </button>
          )}
          {etapeActive === 2 && (
            <a
              href={`/api/pdf/transporteur?livraison_id=${l.id}`}
              target="_blank" rel="noopener noreferrer"
              onClick={() => { if (!pdf) { setPdf(true); patch({ pdf_envoye: true }) } }}
              className="btn-primary btn-sm"
            >
              <FileDown size={13} /> PDF transporteur
            </a>
          )}
          {etapeActive === 3 && (
            <button onClick={toggleTransporteur} disabled={saving} className="btn-primary btn-sm">
              <Truck size={13} /> {saving ? 'Passage en CMR…' : 'Confirmé'}
            </button>
          )}
          {etapeActive === 0 && <span className="chip-ok">Confirmé → CMR</span>}
        </div>

        <div className="flex items-center justify-end gap-1 shrink-0 w-[96px]">
          {ca && !achatActionnable && (
            <span title={`Le contrat d'achat ${ca.numero_contrat} qui devait fournir ce reliquat est clos — à resourcer`} className="text-red-600"><AlertTriangle size={15} /></span>
          )}
          {ca?.famille === 'appro' && !l.numero_mise_a_disposition && (
            <span title="N° de mise à disposition manquant — requis pour le transporteur" className="chip-warn">MAD</span>
          )}
          {l.note_alerte && <AlerteNote note={l.note_alerte} size={14} />}
          {ca?.note_alerte && <AlerteNote note={`Contrat : ${ca.note_alerte}`} size={14} />}
          <button onClick={() => setOuvert(o => !o)} aria-label={ouvert ? 'Replier le détail' : 'Déplier le détail'} aria-expanded={ouvert}
            className="w-8 h-8 rounded-md flex items-center justify-center text-gray-500 hover:bg-gray-100">
            <ChevronDown size={16} className={cn('transition-transform', ouvert && 'rotate-180')} />
          </button>
        </div>
      </div>

      {/* Détail déplié : les 3 étapes complètes */}
      {ouvert && (
        <div className="px-5 pb-4 pl-[60px]">
          <div className="flex items-center gap-3 text-xs text-gray-500 mb-2.5 flex-wrap">
            <a href={lienContrat} className="font-semibold text-accent hover:underline">Contrat {numeroContratAffiche}</a>
            {ca && !achatActionnable && <span className="chip-danger">Source clôturée — à resourcer</span>}
            {ca?.famille === 'appro' && !l.numero_mise_a_disposition && <span className="chip-warn">N° MAD manquant</span>}
            {isAdmin && onDelete && (
              <button onClick={onDelete} className="ml-auto inline-flex items-center gap-1 text-gray-500 hover:text-red-600">
                <Trash2 size={13} /> Supprimer la livraison
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Étape 1 */}
            <div className={cn('rounded-lg border p-3 space-y-2', step1ok ? 'border-green-200 bg-green-50/50' : etapeActive === 1 ? 'border-accent/40 bg-white' : 'border-gray-200 bg-white')}>
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold text-gray-900">1 · Agriculteur contacté</span>
                {agriDest?.telephone && (
                  <a href={`tel:${agriDest.telephone}`} className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline">
                    <Phone size={12} /> {agriDest.telephone}
                  </a>
                )}
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-[13px] text-gray-700">
                <input type="checkbox" checked={agri} onChange={toggleAgri} className="w-4 h-4 accent-[var(--accent)]" />
                Agri contacté
              </label>
              <div className="grid grid-cols-[64px_1fr] gap-1.5 items-center text-xs text-gray-500">
                <span>Date</span>
                <input type="date" value={dateSouhaitee} onChange={e => setDateSouhaitee(e.target.value)} onBlur={e => saveDate('date_souhaitee', e.target.value)} className={champ} />
                <span>ou semaine</span>
                <input type="text" placeholder="ex : S23" value={semaineSouhaitee} onChange={e => setSemaineSouhaitee(e.target.value)} onBlur={e => saveDate('semaine_souhaitee', e.target.value)} className={champ} />
              </div>
            </div>

            {/* Étape 2 */}
            <div className={cn('rounded-lg border p-3 space-y-2', step2ok ? 'border-green-200 bg-green-50/50' : etapeActive === 2 ? 'border-accent/40 bg-white' : 'border-gray-200 bg-white', !step1ok && 'opacity-60')}>
              <span className="block text-[13px] font-semibold text-gray-900">2 · PDF au transporteur</span>
              {step1ok ? (
                <>
                  <a
                    href={`/api/pdf/transporteur?livraison_id=${l.id}`}
                    target="_blank" rel="noopener noreferrer"
                    onClick={() => { if (!pdf) { setPdf(true); patch({ pdf_envoye: true }) } }}
                    className={pdf ? 'btn-secondary btn-sm' : 'btn-primary btn-sm'}
                  >
                    <FileDown size={13} /> {pdf ? 'Retélécharger le PDF' : 'Télécharger le PDF'}
                  </a>
                  <label className="flex items-center gap-2 cursor-pointer text-[13px] text-gray-700">
                    <input type="checkbox" checked={pdf} onChange={togglePdf} className="w-4 h-4 accent-[var(--accent)]" />
                    Demande envoyée
                  </label>
                </>
              ) : (
                <p className="text-xs text-gray-500">Compléter l&apos;étape 1 d&apos;abord</p>
              )}
            </div>

            {/* Étape 3 */}
            <div className={cn('rounded-lg border p-3 space-y-2', step3ok ? 'border-green-200 bg-green-50/50' : etapeActive === 3 ? 'border-accent/40 bg-white' : 'border-gray-200 bg-white', !step1ok && 'opacity-60')}>
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold text-gray-900">3 · Transporteur confirmé</span>
                {transporteurEffectif?.telephone && (
                  <a href={`tel:${transporteurEffectif.telephone}`} className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline">
                    <Phone size={12} /> {transporteurEffectif.telephone}
                  </a>
                )}
              </div>
              {step1ok ? (
                <>
                  <label className="flex items-center gap-2 cursor-pointer text-[13px] text-gray-700">
                    <input type="checkbox" checked={transporteur} onChange={toggleTransporteur} disabled={saving} className="w-4 h-4 accent-[var(--accent)] disabled:opacity-50" />
                    {saving ? 'Passage en CMR…' : transporteur ? 'Confirmé → CMR' : 'Transporteur confirmé'}
                  </label>
                  <div className="grid grid-cols-[64px_1fr] gap-1.5 items-center text-xs text-gray-500">
                    <span>Date</span>
                    <input type="date" value={datePrevue} onChange={e => setDatePrevue(e.target.value)} onBlur={e => saveDate('date_prevue', e.target.value)} className={champ} />
                    <span>ou semaine</span>
                    <input type="text" placeholder="ex : S23" value={semainePrevue} onChange={e => setSemainePrevue(e.target.value)} onBlur={e => saveDate('semaine_prevue', e.target.value)} className={champ} />
                  </div>
                </>
              ) : (
                <p className="text-xs text-gray-500">Compléter l&apos;étape 1 d&apos;abord</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
