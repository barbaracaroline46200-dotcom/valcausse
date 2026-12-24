'use client'
import { PageSkeleton } from '@/components/ui/Skeleton'
import { useEffect, useState, useCallback, useMemo, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { ChevronDown, X, FileText, Layers } from 'lucide-react'
import { formatTonnes, formatMois } from '@/lib/annee-agricole'
import { couleurCereale } from '@/lib/theme'
import { cn } from '@/lib/utils'
import LivraisonAOrganiser from '@/components/livraisons/LivraisonAOrganiser'
import { useAdmin } from '@/components/ui/AdminProvider'
import Link from 'next/link'

// ── Dropdown multi-sélection ──────────────────────────────────────────────────
function MultiSelect({
  label,
  options,
  selected,
  onChange,
}: {
  label: string
  options: string[]
  selected: string[]
  onChange: (v: string[]) => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  function toggle(val: string) {
    onChange(selected.includes(val) ? selected.filter(v => v !== val) : [...selected, val])
  }

  const label2 = selected.length === 0
    ? label
    : selected.length === 1
      ? selected[0]
      : `${selected.length} sélectionnés`

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className={`input flex items-center gap-1 min-w-[11rem] justify-between ${selected.length > 0 ? '!border-accent/40 bg-accent-soft' : ''}`}
      >
        <span className={`truncate text-left flex-1 ${selected.length > 0 ? 'text-accent font-semibold' : 'text-gray-700'}`}>
          {label2}
        </span>
        {selected.length > 0
          ? <X size={13} className="flex-shrink-0 text-accent" onClick={e => { e.stopPropagation(); onChange([]) }} />
          : <ChevronDown size={13} className="flex-shrink-0 text-gray-400" />
        }
      </button>

      {open && (
        <div className="absolute z-50 mt-1 bg-white border border-gray-200 rounded-xl shadow-xl min-w-[14rem] py-1 max-h-64 overflow-y-auto">
          {options.length === 0 && (
            <p className="px-3 py-2 text-xs text-gray-400">Aucune option</p>
          )}
          {options.map(opt => (
            <label key={opt} className="flex items-center gap-2.5 px-3 py-2 hover:bg-gray-50 cursor-pointer text-sm">
              <input
                type="checkbox"
                checked={selected.includes(opt)}
                onChange={() => toggle(opt)}
                className="rounded border-gray-300 accent-[var(--accent)]"
              />
              <span className="leading-tight">{opt}</span>
            </label>
          ))}
          {selected.length > 0 && (
            <div className="border-t border-gray-100 mt-1 pt-1">
              <button
                type="button"
                onClick={() => { onChange([]); setOpen(false) }}
                className="w-full text-left px-3 py-1.5 text-xs text-gray-400 hover:text-gray-600"
              >
                Effacer la sélection
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// Les 3 étapes d'organisation d'une livraison (même logique que dans
// LivraisonAOrganiser.tsx — 1: appel agri, 2: PDF transporteur, 3: confirmation
// transporteur). On y accède ici pour pouvoir filtrer la liste par étape en cours.
const ETAPES_LABELS = ['Agri à contacter', 'PDF à envoyer', 'Transporteur à confirmer']

function getEtapeLabel(l: any): string {
  const step1ok = !!l.agriculteur_contacte || !!l.date_souhaitee || !!l.semaine_souhaitee
  const step2ok = step1ok && !!l.pdf_envoye
  if (step2ok) return 'Transporteur à confirmer'
  if (step1ok) return 'PDF à envoyer'
  return 'Agri à contacter'
}

// Camions identiques (même contrat, même vente, même mois, même tonnage, même transporteur,
// même étape et mêmes dates) : regroupés sous une seule ligne dépliable.
function cleGroupe(l: any): string {
  return [
    l.contrat_achat?.id ?? '', l.contrat_vente?.id ?? l.contrat_vente_id ?? '', l.mois_prevu ?? '', l.quantite_prevue ?? '',
    l.transporteur?.id ?? l.contrat_achat?.transporteur?.id ?? '', getEtapeLabel(l), !!l.transporteur_contacte,
    l.date_souhaitee ?? '', l.semaine_souhaitee ?? '', l.date_prevue ?? '', l.semaine_prevue ?? '', l.note_alerte ?? '',
  ].join('|')
}

function GroupeCamions({ items, moisCourant, render, selectedIds, onSelectAll }: {
  items: any[]
  moisCourant: string
  render: (l: any) => React.ReactNode
  selectedIds: string[]
  onSelectAll: (ids: string[], val: boolean) => void
}) {
  const [ouvert, setOuvert] = useState(false)
  const l = items[0]
  const produit = l.contrat_achat?.produit?.nom ?? l.contrat_vente?.produit?.nom
  const agri = l.contrat_vente?.agriculteur?.nom ?? (l.contrat_vente?.destination_silo ? (l.contrat_vente?.silo_nom ?? 'Silo') : '—')
  const transporteur = l.transporteur?.nom ?? l.contrat_achat?.transporteur?.nom ?? '—'
  // Même règle que sur chaque ligne : contrat d'achat s'il est encore ouvert, sinon la vente
  const ca = l.contrat_achat, cv = l.contrat_vente
  const contratLien = ca && ca.statut !== 'clos'
    ? { href: `/contrats/${ca.id}`, numero: ca.numero_contrat }
    : cv ? { href: `/ventes/${cv.id}`, numero: cv.numero_contrat ?? ca?.numero_contrat }
    : ca ? { href: `/contrats/${ca.id}`, numero: ca.numero_contrat } : null
  const total = items.reduce((s, x) => s + (Number(x.quantite_prevue) || 0), 0)
  const ids = items.map(x => x.id)
  const nbSel = ids.filter(id => selectedIds.includes(id)).length
  const isRetard = (l.mois_prevu?.slice(0, 7) ?? '') < moisCourant.slice(0, 7)
  return (
    <div>
      <div className="flex items-center gap-3 px-5 py-2.5 min-h-[56px] bg-gray-50/70">
        <input
          type="checkbox"
          checked={nbSel === ids.length}
          ref={el => { if (el) el.indeterminate = nbSel > 0 && nbSel < ids.length }}
          onChange={e => onSelectAll(ids, e.target.checked)}
          className="w-4 h-4 cursor-pointer accent-[var(--accent)] shrink-0"
          aria-label="Sélectionner tous les camions du groupe"
        />
        <span className={cn('w-[86px] shrink-0 justify-center', isRetard ? 'chip-danger' : 'chip-neutral')}>{formatMois(l.mois_prevu)}</span>
        <div
          role="button" tabIndex={0}
          onClick={() => setOuvert(o => !o)}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOuvert(o => !o) } }}
          aria-expanded={ouvert}
          className="flex-1 min-w-0 text-left cursor-pointer flex items-center gap-3 flex-wrap">
          <span className="inline-flex items-center gap-1.5 h-6 px-2 rounded-md bg-white border border-gray-200 text-xs font-semibold text-gray-900 tabular-nums">
            <Layers size={12} className="text-gray-500" /> {items.length} camions × {formatTonnes(l.quantite_prevue)}
          </span>
          <span className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: couleurCereale(produit).dot }} />
            {produit}
          </span>
          <span className="text-[13px] text-gray-600">
            {l.contrat_achat?.fournisseur?.nom}
            {contratLien && (
              <Link href={contratLien.href} onClick={e => e.stopPropagation()} title="Ouvrir le contrat"
                className="ml-1.5 font-semibold text-accent hover:underline tabular-nums">
                {contratLien.numero}
              </Link>
            )}
            {' '}→ {agri}
          </span>
          <span className="text-[13px] text-gray-500">· {transporteur}</span>
          <span className="text-[13px] text-gray-500">· {getEtapeLabel(l).toLowerCase()}</span>
        </div>
        <span className="text-sm font-semibold text-gray-900 tabular-nums shrink-0">{formatTonnes(total)}</span>
        <button onClick={() => setOuvert(o => !o)} aria-label={ouvert ? 'Replier le groupe' : 'Déplier le groupe'} aria-expanded={ouvert}
          className="w-8 h-8 rounded-md flex items-center justify-center text-gray-500 hover:bg-gray-100 shrink-0">
          <ChevronDown size={16} className={cn('transition-transform', ouvert && 'rotate-180')} />
        </button>
      </div>
      {ouvert && <div className="divide-y divide-gray-100 border-t border-gray-100 pl-6">{items.map(render)}</div>}
    </div>
  )
}

// ── Page principale ───────────────────────────────────────────────────────────
export default function LivraisonsPage() {
  const { isAdmin } = useAdmin()
  const pathname = usePathname()
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  // Filtres multi-sélection
  const [filtStatuts, setFiltStatuts] = useState<string[]>([])
  const [filtFournisseurs, setFiltFournisseurs] = useState<string[]>([])
  const [filtProduits, setFiltProduits] = useState<string[]>([])
  const [filtAgriculteurs, setFiltAgriculteurs] = useState<string[]>([])
  const [filtTransporteurs, setFiltTransporteurs] = useState<string[]>([])
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const reload = useCallback(async () => {
    const res = await fetch('/api/livraisons/a-organiser')
    const d = await res.json()
    setData(d)
    setLoading(false)
  }, [])

  useEffect(() => { reload() }, [])
  useEffect(() => { if (!loading) reload() }, [pathname])
  useEffect(() => {
    function onVisible() { if (document.visibilityState === 'visible') reload() }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])

  function toggleSelect(id: string) {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  async function envoyerPdfGroupe() {
    const livsSelectionnees = planifiees.filter((l: any) => selectedIds.includes(l.id))
    const noms = new Set(livsSelectionnees.map((l: any) => l.transporteur?.nom ?? l.contrat_achat?.transporteur?.nom ?? '—'))
    if (noms.size > 1) {
      alert('Les livraisons sélectionnées appartiennent à plusieurs transporteurs différents.\nSélectionnez uniquement des livraisons du même transporteur pour un PDF groupé.')
      return
    }
    window.open(`/api/pdf/transporteur/groupe?livraison_ids=${selectedIds.join(',')}`, '_blank')
    await Promise.all(selectedIds.map(id =>
      fetch(`/api/livraisons/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pdf_envoye: true }),
      })
    ))
    setSelectedIds([])
    reload()
  }

  async function deleteLivraison(id: string) {
    if (!window.confirm('Supprimer cette livraison ? Action irréversible.')) return
    const res = await fetch(`/api/livraisons/${id}`, { method: 'DELETE' })
    if (res.ok) reload()
    else alert('Erreur : impossible de supprimer')
  }

  const planifiees = data?.livraisonsPlanifiees ?? []
  const moisCourant = data?.moisCourant ?? ''
  const moisSuivant = data?.moisSuivant ?? ''

  // Seul le lien direct (contrat_vente_id, → l.contrat_vente) fait foi. Pas de repli sur
  // contrat_achat.contrats_vente[0] — une livraison "Silo" sans vente précise se retrouvait
  // sinon attribuée à l'agriculteur de la première vente du contrat.
  function getAgriNom(l: any) {
    return l.contrat_vente?.agriculteur?.nom ?? null
  }

  const optFournisseurs = useMemo(() => [...new Set(planifiees.map((l: any) => l.contrat_achat?.fournisseur?.nom).filter(Boolean))].sort() as string[], [planifiees])
  const optProduits = useMemo(() => [...new Set(planifiees.map((l: any) => l.contrat_achat?.produit?.nom).filter(Boolean))].sort() as string[], [planifiees])
  const optAgriculteurs = useMemo(() => [...new Set(planifiees.map((l: any) => getAgriNom(l)).filter(Boolean))].sort() as string[], [planifiees])
  const optTransporteurs = useMemo(() => [...new Set(planifiees.map((l: any) => l.transporteur?.nom ?? l.contrat_achat?.transporteur?.nom).filter(Boolean))].sort() as string[], [planifiees])

  const filtrees = useMemo(() => planifiees.filter((l: any) => {
    if (filtStatuts.length > 0 && !filtStatuts.includes(getEtapeLabel(l))) return false
    if (filtFournisseurs.length > 0 && !filtFournisseurs.includes(l.contrat_achat?.fournisseur?.nom)) return false
    if (filtProduits.length > 0 && !filtProduits.includes(l.contrat_achat?.produit?.nom)) return false
    if (filtAgriculteurs.length > 0 && !filtAgriculteurs.includes(getAgriNom(l))) return false
    if (filtTransporteurs.length > 0 && !filtTransporteurs.includes(l.transporteur?.nom ?? l.contrat_achat?.transporteur?.nom)) return false
    return true
  }), [planifiees, filtStatuts, filtFournisseurs, filtProduits, filtAgriculteurs, filtTransporteurs])

  // Regroupement des camions identiques, ordre d'origine conservé
  const blocs = useMemo(() => {
    const ordre: string[] = []
    const m = new Map<string, any[]>()
    for (const l of filtrees) {
      const k = cleGroupe(l)
      if (!m.has(k)) { m.set(k, []); ordre.push(k) }
      m.get(k)!.push(l)
    }
    return ordre.map(k => m.get(k)!)
  }, [filtrees])

  function selectionGroupe(ids: string[], val: boolean) {
    setSelectedIds(prev => val ? Array.from(new Set([...prev, ...ids])) : prev.filter(x => !ids.includes(x)))
  }

  const selectionnees = useMemo(() => planifiees.filter((l: any) => selectedIds.includes(l.id)), [planifiees, selectedIds])
  const totalSelection = selectionnees.reduce((sum: number, l: any) => sum + (Number(l.quantite_prevue) || 0), 0)

  const hasFiltres = filtStatuts.length > 0 || filtFournisseurs.length > 0 || filtProduits.length > 0 || filtAgriculteurs.length > 0 || filtTransporteurs.length > 0
  const nbActifs = filtStatuts.length + filtFournisseurs.length + filtProduits.length + filtAgriculteurs.length + filtTransporteurs.length

  if (loading) return <PageSkeleton title="Livraisons à organiser" />

  const tonnageTotal = filtrees.reduce((sum: number, l: any) => sum + (Number(l.quantite_prevue) || 0), 0)
  const renderLigne = (l: any) => (
    <LivraisonAOrganiser
      key={l.id}
      livraison={l}
      moisCourant={moisCourant}
      moisSuivant={moisSuivant}
      isAdmin={isAdmin}
      onConfirme={reload}
      onDelete={() => deleteLivraison(l.id)}
      selected={selectedIds.includes(l.id)}
      onToggleSelect={() => toggleSelect(l.id)}
    />
  )

  return (
    <div className="space-y-5 pb-10">
      <div>
        <h1 className="page-title">Livraisons à organiser</h1>
        <p className="page-subtitle">
          {hasFiltres ? `${filtrees.length} sur ${planifiees.length}` : planifiees.length} livraison{planifiees.length > 1 ? 's' : ''} · {formatTonnes(tonnageTotal)} · mois passés non livrés, mois en cours et mois prochain (dès le 20)
        </p>
      </div>

      {planifiees.length > 0 && (
        <div className="flex gap-2 flex-wrap items-center">
          <MultiSelect label="Étape" options={ETAPES_LABELS} selected={filtStatuts} onChange={setFiltStatuts} />
          <MultiSelect label="Fournisseurs" options={optFournisseurs} selected={filtFournisseurs} onChange={setFiltFournisseurs} />
          <MultiSelect label="Transporteurs" options={optTransporteurs} selected={filtTransporteurs} onChange={setFiltTransporteurs} />
          <MultiSelect label="Produits" options={optProduits} selected={filtProduits} onChange={setFiltProduits} />
          <MultiSelect label="Agriculteurs" options={optAgriculteurs} selected={filtAgriculteurs} onChange={setFiltAgriculteurs} />
          {hasFiltres && (
            <button
              onClick={() => { setFiltStatuts([]); setFiltFournisseurs([]); setFiltProduits([]); setFiltAgriculteurs([]); setFiltTransporteurs([]) }}
              className="btn-ghost btn-sm"
            >
              <X size={13} /> Tout effacer ({nbActifs})
            </button>
          )}
        </div>
      )}

      {selectedIds.length > 0 && (
        <div className="sticky top-[72px] z-20 flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl shadow-lg flex-wrap bg-gray-900">
          <span className="text-white text-sm font-medium tabular-nums">
            {selectedIds.length} livraison{selectedIds.length > 1 ? 's' : ''} sélectionnée{selectedIds.length > 1 ? 's' : ''} — {totalSelection.toLocaleString('fr-FR')} t
          </span>
          <div className="flex items-center gap-2">
            <button onClick={() => setSelectedIds([])} className="btn btn-sm text-white/80 hover:text-white hover:bg-white/10">
              Annuler
            </button>
            <button onClick={envoyerPdfGroupe} className="btn btn-sm bg-white text-gray-900 hover:bg-gray-100">
              <FileText size={14} /> Télécharger le PDF groupé
            </button>
          </div>
        </div>
      )}

      <div className="card-section overflow-hidden">
        {planifiees.length === 0 ? (
          <div className="px-5 py-12 text-center text-gray-500 text-sm">Aucune livraison en attente</div>
        ) : filtrees.length === 0 ? (
          <div className="px-5 py-10 text-center text-gray-500 text-sm">Aucune livraison pour ces filtres</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {blocs.map(items => items.length > 1
              ? <GroupeCamions key={items[0].id} items={items} moisCourant={moisCourant} render={renderLigne} selectedIds={selectedIds} onSelectAll={selectionGroupe} />
              : renderLigne(items[0])
            )}
          </div>
        )}
      </div>
    </div>
  )
}
