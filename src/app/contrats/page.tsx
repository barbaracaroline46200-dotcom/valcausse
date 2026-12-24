'use client'
import { PageSkeleton } from '@/components/ui/Skeleton'
import { useEffect, useState, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import { Plus, ChevronUp, ChevronDown, ChevronsUpDown, List, LayoutGrid, Archive, Check, Search } from 'lucide-react'
import { BadgeFamille, BadgeStatut } from '@/components/ui/Badge'
import FilterBar from '@/components/ui/FilterBar'
import ProgressBar from '@/components/ui/ProgressBar'
import { formatDate, formatTonnes, formatEurosParTonne, joursAvantDebut, statutAffiche, OPTIONS_FILTRE_STATUT } from '@/lib/annee-agricole'
import DebutContrat from '@/components/ui/DebutContrat'
import { quantiteLivree, reliquat } from '@/lib/utils'
import Link from 'next/link'
import NouveauContratModal from '@/components/contrats/NouveauContratModal'
import { useAdmin } from '@/components/ui/AdminProvider'
import { useSortable } from '@/lib/useSortable'
import AlerteNote from '@/components/ui/AlerteNote'
import { couleurCereale, libelleCourtProduit } from '@/lib/theme'
import { cn } from '@/lib/utils'

function SortHeader({ label, col, sortKey, sortDir, onToggle, className }: {
  label: string; col: string; sortKey: string; sortDir: 'asc'|'desc'; onToggle: (k: any) => void; className?: string
}) {
  const active = sortKey === col
  return (
    <th
      className={`table-header cursor-pointer select-none hover:text-gray-900 ${active ? 'text-gray-900' : ''} ${className ?? ''}`}
      onClick={() => onToggle(col)}
    >
      <span className={`inline-flex items-center gap-1 ${className?.includes('text-right') ? 'flex-row-reverse' : ''}`}>
        {label}
        {active
          ? sortDir === 'asc' ? <ChevronUp size={13} /> : <ChevronDown size={13} />
          : <ChevronsUpDown size={13} className="opacity-30" />}
      </span>
    </th>
  )
}

export default function ContratsPage() {
  const { isAdmin } = useAdmin()
  const [contrats, setContrats] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const { sortKey, sortDir, toggle, sort } = useSortable<any>('')
  const searchParams = useSearchParams()
  const q = searchParams.get('q')?.toLowerCase().trim() ?? ''
  const [showModal, setShowModal] = useState(false)
  const [produits, setProduits] = useState<any[]>([])
  const [fournisseurs, setFournisseurs] = useState<any[]>([])
  const [transporteurs, setTransporteurs] = useState<any[]>([])

  const [filtFamille, setFiltFamille] = useState('')
  const [filtStatut, setFiltStatut] = useState('')
  const [filtProduit, setFiltProduit] = useState('')
  const [filtFournisseur, setFiltFournisseur] = useState('')
  const [filtTransporteur, setFiltTransporteur] = useState('')
  const [filtAgriculteur, setFiltAgriculteur] = useState('')
  const [filtCourtier, setFiltCourtier] = useState('')
  const [agriculteurs, setAgriculteurs] = useState<any[]>([])
  const [courtiers, setCourtiers] = useState<any[]>([])
  const [aArchiver, setAArchiver] = useState<any[]>([])
  const [vue, setVueState] = useState<'liste' | 'cartes'>('liste')
  useEffect(() => {
    const v = localStorage.getItem('valcausse_vue_contrats')
    if (v === 'cartes' || v === 'liste') setVueState(v)
  }, [])
  function setVue(v: 'liste' | 'cartes') {
    setVueState(v)
    try { localStorage.setItem('valcausse_vue_contrats', v) } catch {}
  }

  useEffect(() => {
    Promise.all([
      fetch('/api/contrats').then(r => r.json()),
      fetch('/api/referentiels/produits').then(r => r.json()),
      fetch('/api/referentiels/fournisseurs').then(r => r.json()),
      fetch('/api/referentiels/transporteurs').then(r => r.json()),
      fetch('/api/referentiels/agriculteurs').then(r => r.json()),
      fetch('/api/referentiels/courtiers').then(r => r.json()),
      fetch('/api/contrats/a-archiver').then(r => r.json()),
    ]).then(([c, p, f, t, a, co, aa]) => {
      setContrats(c)
      setProduits(p)
      setFournisseurs(f)
      setTransporteurs(t)
      setAgriculteurs(a)
      setCourtiers(Array.isArray(co) ? co : [])
      setAArchiver(Array.isArray(aa) ? aa : [])
      setLoading(false)
    })
  }, [])

  function reload() {
    fetch('/api/contrats').then(r => r.json()).then(setContrats)
  }

  async function marquerClasse(id: string) {
    await fetch(`/api/contrats/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ classeur_archive: true }),
    })
    setAArchiver(prev => prev.filter(c => c.id !== id))
  }

  // Filtre commun ; sansProduit = pour compter les contrats de chaque onglet céréale
  function passeFiltres(c: any, sansProduit = false): boolean {
    if (c.statut === 'clos' || c.statut === 'annule') return false
    if (filtFamille && c.famille !== filtFamille) return false
    if (filtStatut === 'alerte') {
      // En alerte = en cours + date fin dans 30j ou dépassée + reliquat > 0
      const dans30j = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      const rel = c.gere_par_silo ? 0 : (c.quantite_totale ?? 0) - (c.livraisons ?? []).filter((l: any) => l.type === 'realisee').reduce((s: number, l: any) => s + (l.quantite_reelle ?? 0), 0)
      if (c.statut !== 'en_cours' || !c.date_fin || new Date(c.date_fin) > dans30j || rel <= 0) return false
    } else if (filtStatut) {
      const isSilo = !!c.gere_par_silo
      const rel = isSilo ? 0 : reliquat(c.quantite_totale ?? 0, c.livraisons ?? [])
      const enRetard = !isSilo && !!c.date_fin && new Date(c.date_fin) < new Date() && c.statut === 'en_cours' && rel > 0
      if (statutAffiche(c.statut, c.date_debut, enRetard) !== filtStatut) return false
    }
    if (!sansProduit && filtProduit && c.produit_id !== filtProduit) return false
    if (filtFournisseur && c.fournisseur_id !== filtFournisseur) return false
    if (filtTransporteur && c.transporteur_id !== filtTransporteur) return false
    if (filtAgriculteur) {
      const agriIds = (c.contrats_vente ?? []).map((cv: any) => cv.agriculteur_id)
      if (!agriIds.includes(filtAgriculteur)) return false
    }
    if (filtCourtier && c.courtier_id !== filtCourtier) return false
    if (q) {
      const haystack = [
        c.numero_contrat,
        c.fournisseur?.nom,
        c.produit?.nom,
        c.famille,
        ...(c.contrats_vente ?? []).map((cv: any) => cv.agriculteur?.nom),
      ].filter(Boolean).join(' ').toLowerCase()
      if (!haystack.includes(q)) return false
    }
    return true
  }

  // Onglets céréales : un par produit présent, « Tous » d'abord
  const onglets = useMemo(() => {
    const m = new Map<string, { id: string; nom: string; n: number }>()
    let tous = 0
    for (const c of contrats) {
      if (!passeFiltres(c, true)) continue
      tous++
      const id = c.produit_id ?? ''
      const nom = c.produit?.nom ?? 'Sans produit'
      const o = m.get(id) ?? { id, nom, n: 0 }
      o.n++
      m.set(id, o)
    }
    return { tous, liste: Array.from(m.values()).sort((x, y) => y.n - x.n || x.nom.localeCompare(y.nom, 'fr')) }
  }, [contrats, filtFamille, filtStatut, filtFournisseur, filtTransporteur, filtAgriculteur, filtCourtier, q])

  const filtered = useMemo(() => {
    const base = contrats
      .filter(c => passeFiltres(c))
      .map(c => {
        // Calcul marge théorique €/t
        const ventes = c.contrats_vente ?? []
        const totalQteVendue = ventes.reduce((s: number, cv: any) => s + (cv.quantite ?? 0), 0)
        const prixVenteMoyen = totalQteVendue > 0
          ? ventes.reduce((s: number, cv: any) => s + (cv.prix_vente ?? 0) * (cv.quantite ?? 0), 0) / totalQteVendue
          : null
        // Transport : coût réel facturé si dispo (montant_transport_reel est un prix/tonne), sinon prix prévu estimé
        const livsRealisees = (c.livraisons ?? []).filter((l: any) => l.type === 'realisee')
        const transportRealTotal = livsRealisees.some((l: any) => l.montant_transport_reel != null)
          ? livsRealisees.reduce((s: number, l: any) => s + (l.montant_transport_reel ?? 0) * (l.quantite_reelle ?? 0), 0)
          : null
        const tonnesRealisees = livsRealisees.reduce((s: number, l: any) => s + (l.quantite_reelle ?? 0), 0)
        const prixTransportParTonne = transportRealTotal != null && tonnesRealisees > 0
          ? transportRealTotal / tonnesRealisees
          : (c.prix_transport_prevu ?? 0)
        const marge = prixVenteMoyen != null && c.prix_achat != null
          ? prixVenteMoyen - c.prix_achat - prixTransportParTonne
          : null
        return { ...c, _prixVenteMoyen: prixVenteMoyen, _marge: marge }
      })
    return sort(base)
  }, [contrats, filtFamille, filtStatut, filtProduit, filtFournisseur, filtTransporteur, filtAgriculteur, filtCourtier, q, sortKey, sortDir])

  // Totaux sur les contrats filtrés
  const totaux = useMemo(() => {
    let contractes = 0, livres = 0, restants = 0
    for (const c of filtered) {
      const isSilo = !!c.gere_par_silo
      const qt = c.quantite_totale ?? 0
      const lv = isSilo ? qt : quantiteLivree(c.livraisons ?? [])
      const re = isSilo ? 0 : reliquat(qt, c.livraisons ?? [])
      contractes += qt
      livres += lv
      restants += re
    }
    return { contractes, livres, restants }
  }, [filtered])

  const filters = [
    { key: 'famille', label: 'Famille', options: [{ value: 'negoce', label: 'Négoce' }, { value: 'appro', label: 'Appro' }], value: filtFamille, onChange: setFiltFamille },
    { key: 'statut', label: 'Statut', options: OPTIONS_FILTRE_STATUT, value: filtStatut, onChange: setFiltStatut },
    { key: 'produit', label: 'Produit', options: produits.map(p => ({ value: p.id, label: p.nom })), value: filtProduit, onChange: setFiltProduit },
    { key: 'fournisseur', label: 'Fournisseur', options: fournisseurs.map(f => ({ value: f.id, label: f.nom })), value: filtFournisseur, onChange: setFiltFournisseur },
    { key: 'transporteur', label: 'Transporteur', options: transporteurs.map(t => ({ value: t.id, label: t.nom })), value: filtTransporteur, onChange: setFiltTransporteur },
    { key: 'agriculteur', label: 'Agriculteur', options: agriculteurs.map(a => ({ value: a.id, label: a.nom })), value: filtAgriculteur, onChange: setFiltAgriculteur },
    ...(courtiers.length > 0 ? [{ key: 'courtier', label: 'Courtier', options: courtiers.map(c => ({ value: c.id, label: c.nom })), value: filtCourtier, onChange: setFiltCourtier }] : []),
  ]

  function resetFilters() {
    setFiltFamille(''); setFiltStatut(''); setFiltProduit(''); setFiltFournisseur(''); setFiltTransporteur(''); setFiltAgriculteur(''); setFiltCourtier('')
  }

  if (loading) return <PageSkeleton title={"Contrats d'achat"} />

  // Colonnes de la vue cartes (façon tableau Asana)
  const colonnes = [
    { id: 'demarrer', titre: 'À démarrer',        chip: 'chip-neutral', items: [] as any[] },
    { id: 'livraison', titre: 'En livraison',     chip: 'chip-info',    items: [] as any[] },
    { id: 'depasse',  titre: 'Échéance dépassée', chip: 'chip-danger',  items: [] as any[] },
    { id: 'livre',    titre: 'Livré, à clôturer', chip: 'chip-ok',      items: [] as any[] },
  ]
  if (vue === 'cartes') {
    for (const c of filtered) {
      const isSilo = !!c.gere_par_silo
      const qte = c.quantite_totale ?? 0
      const livre = isSilo ? 0 : quantiteLivree(c.livraisons ?? [])
      const rel = isSilo ? 0 : reliquat(qte, c.livraisons ?? [])
      const depasse = !isSilo && c.date_fin && new Date(c.date_fin) < new Date() && c.statut === 'en_cours' && rel > 0
      const col = depasse ? 2 : isSilo ? 1 : rel <= 0 && qte > 0 ? 3 : livre > 0 ? 1 : 0
      colonnes[col].items.push(c)
    }
  }
  const colonnesVisibles = colonnes.filter(c => c.id !== 'livre' || c.items.length > 0)

  return (
    <div className="space-y-5 pb-10">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="page-title">Contrats d&apos;achat</h1>
          <p className="page-subtitle">
            {filtered.length} contrat{filtered.length > 1 ? 's' : ''} en cours ·{' '}
            <Link href="/archives" className="text-gray-500 hover:text-accent underline underline-offset-2">voir les archives</Link>
          </p>
        </div>
        {isAdmin && (
          <button onClick={() => setShowModal(true)} className="btn-primary">
            <Plus size={16} /> Nouveau contrat
          </button>
        )}
      </div>

      {aArchiver.length > 0 && (
        <div className="card-section border-amber-200 overflow-hidden">
          <div className="flex items-center gap-2.5 px-5 py-3 bg-amber-50 border-b border-amber-200 text-sm font-semibold text-amber-800">
            <Archive size={16} />
            {aArchiver.length === 1
              ? '1 contrat terminé — pensez à le ranger dans votre classeur'
              : `${aArchiver.length} contrats terminés — pensez à les ranger dans votre classeur`}
          </div>
          <div className="divide-y divide-gray-100">
            {aArchiver.map(c => (
              <div key={c.id} className="flex items-center gap-3 px-5 py-2.5">
                <span className="font-semibold text-gray-900 tabular-nums">{c.numero_contrat}</span>
                {c.produit?.nom && <span className="text-[13px] text-gray-600">{c.produit.nom}</span>}
                {c.fournisseur?.nom && <span className="text-[13px] text-gray-500">· {c.fournisseur.nom}</span>}
                <span className="chip-neutral">{c.statut === 'annule' ? 'Annulé' : 'Clos'}</span>
                <button onClick={() => marquerClasse(c.id)} className="btn-secondary btn-sm ml-auto">
                  <Check size={14} className="text-green-600" /> Classé
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Onglets par céréale — reliés au filtre « Produit » */}
      <div role="tablist" aria-label="Céréales" className="flex items-end gap-1 overflow-x-auto border-b border-gray-200 -mb-1">
        {[{ id: '', nom: 'Tous', n: onglets.tous }, ...onglets.liste].map(o => {
          const actif = filtProduit === o.id
          const col = o.id ? couleurCereale(o.nom) : null
          return (
            <button
              key={o.id || 'tous'}
              role="tab"
              aria-selected={actif}
              onClick={() => setFiltProduit(o.id)}
              title={o.nom}
              className={cn(
                'relative flex items-center gap-2 h-10 px-3.5 rounded-t-lg text-sm whitespace-nowrap border border-b-0 transition-colors -mb-px',
                actif ? 'bg-white border-gray-200 font-semibold text-gray-900' : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-white/60'
              )}
              style={actif && col ? { boxShadow: `inset 0 3px 0 ${col.dot}` } : actif ? { boxShadow: 'inset 0 3px 0 var(--accent)' } : undefined}
            >
              {col && <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: col.dot }} />}
              {o.id ? libelleCourtProduit(o.nom) : o.nom}
              <span
                className="min-w-[22px] h-5 px-1.5 rounded-full text-[11px] font-semibold flex items-center justify-center tabular-nums"
                style={col ? { backgroundColor: col.bg, color: col.fg } : { backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                {o.n}
              </span>
            </button>
          )
        })}
      </div>

      {q && (
        <div className="flex items-center gap-2 px-3 h-9 rounded-lg text-sm bg-accent-soft text-accent">
          <Search size={14} />
          <span>Recherche : <strong>« {q} »</strong> — {filtered.length} résultat{filtered.length > 1 ? 's' : ''}</span>
          <Link href="/contrats" className="ml-auto text-xs underline underline-offset-2">Effacer</Link>
        </div>
      )}
      <FilterBar
        filters={filters}
        onReset={resetFilters}
        right={
          <div role="group" aria-label="Affichage" className="inline-flex p-0.5 rounded-lg border border-gray-300 bg-white">
            {([['liste', 'Liste', List], ['cartes', 'Cartes', LayoutGrid]] as const).map(([id, label, Icon]) => (
              <button
                key={id}
                onClick={() => setVue(id)}
                aria-pressed={vue === id}
                className={cn('flex items-center gap-1.5 h-8 px-3 rounded-md text-[13px] font-medium transition-colors',
                  vue === id ? 'bg-accent-soft text-accent font-semibold' : 'text-gray-600 hover:text-gray-900')}
              >
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>
        }
      />

      {vue === 'cartes' ? (
        <div className="grid gap-4 items-start" style={{ gridTemplateColumns: `repeat(${colonnesVisibles.length}, minmax(260px, 1fr))` }}>
          {colonnesVisibles.map(col => (
            <div key={col.id} className="rounded-xl bg-gray-100/70 p-2.5 space-y-2.5 min-w-0">
              <div className="flex items-center gap-2 px-1.5 pt-1">
                <h2 className="text-[13px] font-semibold text-gray-900">{col.titre}</h2>
                <span className={cn(col.chip, 'tabular-nums')}>{col.items.length}</span>
              </div>
              {col.items.length === 0 && <p className="text-[13px] text-gray-500 px-1.5 py-4 text-center">Aucun contrat</p>}
              {col.items.map((c: any) => <CarteContrat key={c.id} c={c} />)}
            </div>
          ))}
        </div>
      ) : (
      <div className="card-section overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <SortHeader label="N° contrat"  col="numero_contrat"  sortKey={sortKey} sortDir={sortDir} onToggle={toggle} />
                <SortHeader label="Famille"      col="famille"         sortKey={sortKey} sortDir={sortDir} onToggle={toggle} />
                <SortHeader label="Produit"      col="produit_id"      sortKey={sortKey} sortDir={sortDir} onToggle={toggle} />
                <SortHeader label="Fournisseur"  col="fournisseur_id"  sortKey={sortKey} sortDir={sortDir} onToggle={toggle} />
                <th className="table-header">Transporteur</th>
                <th className="table-header">Contrats de vente</th>
                <SortHeader label="Total"        col="quantite_totale" sortKey={sortKey} sortDir={sortDir} onToggle={toggle} className="text-right" />
                <th className="table-header">Livré</th>
                <th className="table-header text-right">Reliquat</th>
                <th className="table-header text-right">Non réservé</th>
                <SortHeader label="Prix achat"   col="prix_achat"      sortKey={sortKey} sortDir={sortDir} onToggle={toggle} className="text-right" />
                <SortHeader label="Marge est."   col="_marge"          sortKey={sortKey} sortDir={sortDir} onToggle={toggle} className="text-right" />
                <SortHeader label="Début"        col="date_debut"      sortKey={sortKey} sortDir={sortDir} onToggle={toggle} />
                <SortHeader label="Fin"          col="date_fin"        sortKey={sortKey} sortDir={sortDir} onToggle={toggle} />
                <th className="table-header">Statut</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={15} className="px-4 py-10 text-center text-gray-500">Aucun contrat trouvé</td></tr>
              )}
              {filtered.map(c => {
                const isSilo = !!c.gere_par_silo
                const qte = c.quantite_totale ?? 0
                const livre = isSilo ? qte : quantiteLivree(c.livraisons ?? [])
                const rel = isSilo ? 0 : reliquat(qte, c.livraisons ?? [])
                const depasse = !isSilo && c.date_fin && new Date(c.date_fin) < new Date() && c.statut === 'en_cours' && rel > 0
                const totalVendu = (c.contrats_vente ?? []).reduce((s: number, cv: any) => s + (cv.quantite ?? 0), 0)
                const nonReserve = Math.max(0, qte - totalVendu)
                return (
                  <tr key={c.id} className="table-row">
                    <td className="table-cell whitespace-nowrap">
                      <Link href={`/contrats/${c.id}`} className="text-accent hover:underline font-semibold">
                        {c.numero_contrat}
                      </Link>
                      {c.note_alerte && <span className="ml-1.5"><AlerteNote note={c.note_alerte} /></span>}
                      {isSilo && <span className="chip-info ml-1.5">Silo</span>}
                    </td>
                    <td className="table-cell"><BadgeFamille famille={c.famille} /></td>
                    <td className="table-cell">
                      <span className="inline-flex items-center gap-2 font-medium whitespace-nowrap">
                        <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: couleurCereale(c.produit?.nom).dot }} />
                        {c.produit?.nom ?? '—'}
                      </span>
                    </td>
                    <td className="table-cell">{c.fournisseur?.nom ?? '—'}</td>
                    <td className="table-cell text-gray-600">{c.transporteur?.nom ?? '—'}</td>
                    <td className="table-cell">
                      {(c.contrats_vente ?? []).length === 0
                        ? <span className="text-gray-400">—</span>
                        : (
                          <div className="flex flex-col gap-1">
                            {(c.contrats_vente as any[]).map((cv: any) => (
                              <span key={cv.id} className="text-xs leading-tight whitespace-nowrap">
                                {cv.destination_silo
                                  ? <span className="font-semibold text-amber-700">{cv.silo_nom}</span>
                                  : <>
                                      <span className="font-semibold text-gray-900">{cv.numero_contrat}</span>
                                      {cv.agriculteur?.nom && <span className="text-gray-500"> · {cv.agriculteur.nom}</span>}
                                      {cv.note_alerte && <span className="ml-1"><AlerteNote note={cv.note_alerte} size={13} /></span>}
                                    </>
                                }
                              </span>
                            ))}
                          </div>
                        )
                      }
                    </td>
                    <td className="table-cell text-right font-semibold whitespace-nowrap">{formatTonnes(qte)}</td>
                    <td className="table-cell">
                      <div className="min-w-[110px]">
                        <ProgressBar value={livre} total={qte} showLabel={false} />
                        <div className="text-xs text-gray-500 mt-1 tabular-nums">{formatTonnes(livre)}</div>
                      </div>
                    </td>
                    <td className="table-cell text-right whitespace-nowrap">
                      <span className={`font-semibold ${rel > 0 ? (depasse ? 'text-red-600' : 'text-gray-900') : 'text-green-600'}`}>
                        {formatTonnes(rel)}
                      </span>
                    </td>
                    <td className="table-cell text-right whitespace-nowrap">
                      {nonReserve > 0
                        ? <span className="font-semibold text-blue-600">{formatTonnes(nonReserve)}</span>
                        : <span className="text-xs text-green-600 font-medium">Complet</span>
                      }
                    </td>
                    <td className="table-cell text-right whitespace-nowrap">
                      {c.prix_achat != null
                        ? formatEurosParTonne(c.prix_achat)
                        : <span className="chip-danger">À définir</span>}
                    </td>
                    <td className="table-cell text-right whitespace-nowrap">
                      {c._marge != null ? (
                        <span className={`font-semibold ${c._marge > 0 ? 'text-green-600' : c._marge < 0 ? 'text-red-600' : 'text-gray-400'}`}>
                          {c._marge > 0 ? '+' : ''}{formatEurosParTonne(c._marge)}
                        </span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="table-cell whitespace-nowrap">
                      <DebutContrat dateDebut={c.date_debut} />
                    </td>
                    <td className="table-cell whitespace-nowrap">
                      <span className={depasse ? 'text-red-600 font-semibold' : ''}>
                        {formatDate(c.date_fin)}
                      </span>
                      {depasse && <span className="block text-[11px] text-red-600">dépassée</span>}
                    </td>
                    <td className="table-cell"><BadgeStatut statut={c.statut} dateDebut={c.date_debut} enRetard={!!depasse} /></td>
                  </tr>
                )
              })}
            </tbody>

            {/* ── Ligne de totaux ── */}
            {filtered.length > 0 && (
              <tfoot>
                <tr className="border-t border-gray-200 bg-gray-50">
                  <td colSpan={6} className="px-4 py-3 text-[13px] font-semibold text-gray-700">
                    Total — {filtered.length} contrat{filtered.length > 1 ? 's' : ''}
                  </td>
                  <td className="px-4 py-3 text-right text-[13px] font-bold text-gray-900 tabular-nums whitespace-nowrap">{formatTonnes(totaux.contractes)}</td>
                  <td className="px-4 py-3 text-[13px] tabular-nums whitespace-nowrap">
                    <span className="font-bold text-gray-900">{formatTonnes(totaux.livres)}</span>
                    <span className="block text-xs text-gray-500">
                      {totaux.contractes > 0 ? Math.round((totaux.livres / totaux.contractes) * 100) : 0} % livré
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-[13px] font-bold tabular-nums whitespace-nowrap text-gray-900">{formatTonnes(totaux.restants)}</td>
                  <td colSpan={5} />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
      )}

      {showModal && (
        <NouveauContratModal
          onClose={() => setShowModal(false)}
          onSaved={() => { setShowModal(false); reload() }}
        />
      )}
    </div>
  )
}

/** Carte d'un contrat dans la vue « Cartes ». */
function CarteContrat({ c }: { c: any }) {
  const isSilo = !!c.gere_par_silo
  const qte = c.quantite_totale ?? 0
  const livre = isSilo ? qte : quantiteLivree(c.livraisons ?? [])
  const rel = isSilo ? 0 : reliquat(qte, c.livraisons ?? [])
  const depasse = !isSilo && c.date_fin && new Date(c.date_fin) < new Date() && c.statut === 'en_cours' && rel > 0
  const col = couleurCereale(c.produit?.nom)
  const ventes = (c.contrats_vente ?? []) as any[]
  const pct = qte > 0 ? Math.min(100, Math.round((livre / qte) * 100)) : 0
  return (
    <Link
      href={`/contrats/${c.id}`}
      className="block bg-white rounded-lg border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all p-3.5 space-y-2.5"
      style={{ borderLeft: `3px solid ${col.dot}` }}
    >
      <div className="flex items-center gap-2">
        <span className="font-semibold text-gray-900 tabular-nums">{c.numero_contrat}</span>
        {c.note_alerte && <AlerteNote note={c.note_alerte} size={13} />}
        {isSilo && <span className="chip-info">Silo</span>}
        <span className="ml-auto"><BadgeFamille famille={c.famille} /></span>
      </div>
      <div className="text-[13px] leading-snug">
        <span className="font-medium text-gray-900">{c.produit?.nom ?? '—'}</span>
        <span className="text-gray-500"> · {c.fournisseur?.nom ?? '—'}</span>
        {ventes.length > 0 && (
          <span className="block text-gray-500 truncate">
            → {ventes.map(v => v.destination_silo ? (v.silo_nom ?? 'Silo') : (v.agriculteur?.nom ?? v.numero_contrat)).join(', ')}
          </span>
        )}
      </div>
      <div>
        <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
          <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: pct >= 100 ? '#2F6B3E' : col.dot }} />
        </div>
        <div className="flex items-center justify-between mt-1.5 text-xs tabular-nums">
          <span className="text-gray-600">{formatTonnes(livre)} / {formatTonnes(qte)}</span>
          <span className={cn(depasse ? 'text-red-600 font-semibold' : 'text-gray-500')}>
            {c.date_debut && `${formatDate(c.date_debut)} → `}{c.date_fin ? (c.date_debut ? formatDate(c.date_fin) : `fin ${formatDate(c.date_fin)}`) : 'sans date de fin'}
          </span>
        </div>
        {joursAvantDebut(c.date_debut) != null && (
          <div className="mt-1.5"><DebutContrat dateDebut={c.date_debut} compact /></div>
        )}
      </div>
      {c.prix_achat == null && <span className="chip-danger">Prix à définir</span>}
    </Link>
  )
}
