'use client'
import { PageSkeleton } from '@/components/ui/Skeleton'
import { useEffect, useState, Fragment } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, AlertTriangle, Plus, FileDown, Edit, CheckCircle, Pencil, Trash2, Link2Off, PackageOpen, MoreHorizontal, RotateCcw } from 'lucide-react'
import { couleurCereale } from '@/lib/theme'
import { BadgeFamille, BadgeStatut, BadgeAnnee } from '@/components/ui/Badge'
import ProgressBar from '@/components/ui/ProgressBar'
import { formatDate, formatTonnes, formatEurosParTonne, formatEuros } from '@/lib/annee-agricole'
import { quantiteLivree, reliquat, ecartTransport } from '@/lib/utils'
import { useAdmin } from '@/components/ui/AdminProvider'
import Link from 'next/link'
import AjouterLivraisonModal from '@/components/livraisons/AjouterLivraisonModal'
import RealiserLivraisonModal from '@/components/livraisons/RealiserLivraisonModal'
import ModifierLivraisonModal from '@/components/livraisons/ModifierLivraisonModal'
import ModifierLivraisonRealiseeModal from '@/components/livraisons/ModifierLivraisonRealiseeModal'
import ModifierContratModal from '@/components/contrats/ModifierContratModal'
import ModifierVenteModal from '@/components/contrats/ModifierVenteModal'
import LierVenteModal from '@/components/contrats/LierVenteModal'
import NouvelleVenteModal from '@/components/contrats/NouvelleVenteModal'
import AffecterSiloModal from '@/components/contrats/AffecterSiloModal'
import { getPrefixes } from '@/lib/prefixes'
import SoldeOuvertureModal from '@/components/livraisons/SoldeOuvertureModal'
import AlerteNote from '@/components/ui/AlerteNote'
import ModifierFactureFournisseurModal from '@/components/livraisons/ModifierFactureFournisseurModal'
import CalendrierContrat from '@/components/ui/CalendrierContrat'
import AvancementLivraison from '@/components/livraisons/AvancementLivraison'

export default function ContratDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { isAdmin } = useAdmin()
  const [contrat, setContrat] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [showAjoutLiv, setShowAjoutLiv] = useState(false)
  const [realiserLiv, setRealiserLiv] = useState<any>(null)
  const [showLierVente, setShowLierVente] = useState(false)
  const [showNouvelleVente, setShowNouvelleVente] = useState(false)
  const [modifierLiv, setModifierLiv] = useState<any>(null)
  const [modifierLivRealisee, setModifierLivRealisee] = useState<any>(null)
  const [showModifierContrat, setShowModifierContrat] = useState(false)
  const [modifierVente, setModifierVente] = useState<any>(null)
  const [showSoldeOuverture, setShowSoldeOuverture] = useState(false)
  const [showAffecterSilo, setShowAffecterSilo] = useState(false)
  const [modifierSilo, setModifierSilo] = useState<any>(null)
  const [showAffecterVenteMasse, setShowAffecterVenteMasse] = useState(false)
  const [modifierFactureFourn, setModifierFactureFourn] = useState<any>(null)
  const [menuOpen, setMenuOpen] = useState(false)

  async function chargerContrat() {
    const data = await fetch(`/api/contrats/${id}?t=${Date.now()}`, { cache: 'no-store' }).then(r => r.json())
    setContrat(data)
    setLoading(false)
  }

  useEffect(() => { chargerContrat() }, [id])

  async function toggleStatut() {
    const nouveau = contrat.statut === 'en_cours' ? 'clos' : 'en_cours'
    await fetch(`/api/contrats/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ statut: nouveau }),
    })
    window.location.reload()
  }

  async function supprimerContrat() {
    if (!confirm(`Supprimer le contrat ${contrat.numero_contrat} et TOUTES ses données (livraisons, contrats de vente, factures) ?\n\nCette action est irréversible.`)) return
    if (!confirm('Dernière confirmation — supprimer définitivement ?')) return
    const res = await fetch(`/api/contrats/${id}`, { method: 'DELETE' })
    if (res.ok) {
      router.push('/contrats')
    } else {
      const d = await res.json()
      alert('Erreur : ' + (d.error ?? 'impossible de supprimer'))
    }
  }

  async function supprimerLivraison(livId: string) {
    if (!confirm('Supprimer cette livraison ?')) return
    await fetch(`/api/livraisons/${livId}`, { method: 'DELETE' })
    window.location.reload()
  }

  async function supprimerFactureFournisseur(factureId: string) {
    if (!confirm('Supprimer cette facture fournisseur ? Les livraisons liées repasse­ront en attente de facturation.')) return
    await fetch(`/api/factures/fournisseur/${factureId}`, { method: 'DELETE' })
    window.location.reload()
  }

  async function supprimerFactureTransport(livId: string) {
    if (!confirm('Supprimer la facture transport de cette livraison ? Elle repassera en attente de facturation.')) return
    await fetch(`/api/livraisons/${livId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transport_facture: false, numero_facture_transport: null, date_facture_transport: null }),
    })
    window.location.reload()
  }

  async function supprimerFactureClient(factureId: string) {
    if (!confirm('Supprimer cette facture client ? Les livraisons concernées repasseront dans "à saisir".')) return
    await fetch(`/api/factures/client/${factureId}`, { method: 'DELETE' })
    window.location.reload()
  }

  async function toggleLivraisonFlag(livId: string, field: string, current: boolean) {
    await fetch(`/api/livraisons/${livId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: !current }),
    })
    window.location.reload()
  }

  // Saisir la date/semaine souhaitée directement depuis le planning du contrat
  // (sans attendre que la livraison apparaisse dans l'onglet "Livraisons à organiser").
  async function saveLivraisonDate(livraison: any, field: 'date_souhaitee' | 'semaine_souhaitee', value: string) {
    const body: Record<string, any> = {
      date_souhaitee: field === 'date_souhaitee' ? (value || null) : null,
      semaine_souhaitee: field === 'semaine_souhaitee' ? (value || null) : null,
      agriculteur_contacte: !!value || !!livraison.agriculteur_contacte,
    }
    await fetch(`/api/livraisons/${livraison.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    window.location.reload()
  }

  if (loading) return <PageSkeleton />
  if (!contrat) return <div className="text-red-600 p-6">Contrat introuvable</div>

  const livre = quantiteLivree(contrat.livraisons ?? [])
  const qteTotale: number = contrat.quantite_totale ?? 0
  const rel = reliquat(qteTotale, contrat.livraisons ?? [])
  const prefixes = getPrefixes(contrat.famille)
  const totalVentes = (contrat.contrats_vente ?? []).reduce((s: number, cv: any) => s + (cv.quantite_liee ?? cv.quantite ?? 0), 0)
  const depassementVente = totalVentes > qteTotale

  const livraisonsPlanifiees = (contrat.livraisons ?? []).filter((l: any) => l.type === 'planifiee')
  const livraisonsRealisees = (contrat.livraisons ?? [])
    .filter((l: any) => l.type === 'realisee')
    .sort((a: any, b: any) => (a.date_reelle ?? '').localeCompare(b.date_reelle ?? ''))

  const cereale = couleurCereale(contrat.produit?.nom)
  const pctLivre = qteTotale > 0 ? Math.min(100, Math.round((livre / qteTotale) * 100)) : 0
  const nonReserve = Math.max(0, qteTotale - totalVentes)
  const depasseFin = contrat.statut === 'en_cours' && contrat.date_fin && new Date(contrat.date_fin) < new Date() && rel > 0

  return (
    <div className="space-y-5 pb-10 max-w-7xl">
      {/* En-tête */}
      <div>
        <button onClick={() => router.back()} className="inline-flex items-center gap-1.5 text-[13px] text-gray-500 hover:text-gray-900 mb-3">
          <ArrowLeft size={15} /> Contrats d&apos;achat
        </button>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="page-title tabular-nums">{contrat.numero_contrat}</h1>
              <BadgeFamille famille={contrat.famille} />
              <BadgeStatut statut={contrat.statut} dateDebut={contrat.date_debut} enRetard={!!depasseFin} />
              <BadgeAnnee dateStr={contrat.date_debut} />
            </div>
            <p className="page-subtitle flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cereale.dot }} />
              <span className="text-gray-900 font-medium">{contrat.produit?.nom}</span>
              <span>· {contrat.fournisseur?.nom}</span>
              {contrat.reference_fournisseur && <span>· réf. {contrat.reference_fournisseur}</span>}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <button onClick={() => setShowModifierContrat(true)} className="btn-secondary">
                <Edit size={15} /> Modifier
              </button>
            )}
            <a href={`/api/pdf/recap-contrat?contrat_id=${id}`} target="_blank" rel="noopener noreferrer" className="btn-secondary">
              <FileDown size={15} /> Récap PDF
            </a>
            {isAdmin && (
              <button onClick={toggleStatut} className={contrat.statut === 'en_cours' ? 'btn-primary' : 'btn-secondary'}>
                {contrat.statut === 'en_cours' ? <><CheckCircle size={16} /> Clôturer</> : <><RotateCcw size={15} /> Rouvrir</>}
              </button>
            )}
            {isAdmin && (
              <div className="relative">
                <button
                  onClick={() => setMenuOpen(o => !o)}
                  onBlur={() => setTimeout(() => setMenuOpen(false), 150)}
                  aria-label="Plus d'actions"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  className="btn-secondary w-9 px-0"
                >
                  <MoreHorizontal size={17} />
                </button>
                {menuOpen && (
                  <div role="menu" className="absolute right-0 top-11 z-40 w-64 rounded-xl border border-gray-200 bg-white shadow-xl p-1.5">
                    {contrat.statut === 'en_cours' && !contrat.gere_par_silo && (
                      <button
                        role="menuitem"
                        onMouseDown={e => e.preventDefault()}
                        onClick={() => { setMenuOpen(false); setShowSoldeOuverture(true) }}
                        className="w-full flex items-start gap-2.5 px-2.5 py-2 rounded-lg hover:bg-gray-50 text-left"
                      >
                        <PackageOpen size={16} className="text-gray-500 mt-0.5" />
                        <span>
                          <span className="block text-sm text-gray-900">Solde d&apos;ouverture</span>
                          <span className="block text-xs text-gray-500">Tonnage déjà livré avant le logiciel</span>
                        </span>
                      </button>
                    )}
                    <div className="h-px bg-gray-100 my-1" />
                    <button
                      role="menuitem"
                      onMouseDown={e => e.preventDefault()}
                      onClick={() => { setMenuOpen(false); supprimerContrat() }}
                      className="w-full flex items-center gap-2.5 px-2.5 h-9 rounded-lg hover:bg-red-50 text-left text-sm text-red-600 font-medium"
                    >
                      <Trash2 size={16} /> Supprimer le contrat
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Contrat clôturé → proposer le récap à archiver */}
      {isAdmin && contrat.statut === 'clos' && (
        <div className="flex items-center justify-between gap-3 bg-green-50 border border-green-200 rounded-xl px-5 py-3">
          <div className="flex items-center gap-3">
            <CheckCircle size={18} className="text-green-600 flex-shrink-0" />
            <span className="text-green-800 text-sm">
              <span className="font-semibold">Contrat clôturé.</span> Téléchargez le récapitulatif à imprimer et archiver.
            </span>
          </div>
          <a href={`/api/pdf/recap-contrat?contrat_id=${id}`} target="_blank" rel="noopener noreferrer" className="btn-primary shrink-0">
            <FileDown size={15} /> Télécharger le récap PDF
          </a>
        </div>
      )}

      {/* Alerte prix d'achat non défini */}
      {!contrat.prix_achat && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-5 py-3 text-sm">
          <AlertTriangle size={18} className="text-red-600 flex-shrink-0" />
          <div className="text-red-700">
            <span className="font-semibold">Prix d&apos;achat non défini.</span>{' '}
            Pensez à le renseigner{contrat.date_debut ? ` avant le début du contrat (${formatDate(contrat.date_debut)})` : ''}{isAdmin ? ' via « Modifier ».' : '.'}
          </div>
        </div>
      )}

      {/* Alerte dépassement vente */}
      {depassementVente && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-5 py-3 text-sm">
          <AlertTriangle size={18} className="text-red-600 flex-shrink-0" />
          <div className="text-red-700">
            <span className="font-semibold">Dépassement :</span>{' '}
            les contrats de vente ({formatTonnes(totalVentes)}) dépassent la quantité achetée ({formatTonnes(qteTotale)}).
          </div>
        </div>
      )}

      {/* Avancement — bandeau */}
      <section className="card-section">
        <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-gray-100">
          {[
            { label: 'Contrat total', value: formatTonnes(qteTotale), cls: 'text-gray-900', sub: contrat.prix_achat ? formatEurosParTonne(contrat.prix_achat) : 'prix à définir' },
            { label: 'Livré', value: formatTonnes(livre), cls: 'text-gray-900', sub: `${pctLivre} % du contrat` },
            { label: 'Reliquat à livrer', value: formatTonnes(rel), cls: depasseFin ? 'text-red-600' : rel > 0 ? 'text-gray-900' : 'text-green-600', sub: contrat.date_fin ? `${depasseFin ? 'échéance dépassée · ' : 'fin '}${formatDate(contrat.date_fin)}` : 'sans date de fin' },
            { label: totalVentes > qteTotale ? 'Dépassement ventes' : 'Non réservé', value: formatTonnes(totalVentes > qteTotale ? totalVentes - qteTotale : nonReserve), cls: totalVentes > qteTotale ? 'text-red-600' : nonReserve > 0 ? 'text-blue-600' : 'text-green-600', sub: `vendu : ${formatTonnes(totalVentes)}` },
          ].map(k => (
            <div key={k.label} className="px-5 py-4">
              <div className="text-[13px] text-gray-500">{k.label}</div>
              <div className={`text-2xl font-bold tracking-tight tabular-nums mt-0.5 ${k.cls}`}>{k.value}</div>
              <div className="text-xs text-gray-500 mt-0.5">{k.sub}</div>
            </div>
          ))}
        </div>
        <div className="px-5 pb-4">
          <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
            <div className="h-full rounded-full transition-all" style={{ width: `${pctLivre}%`, backgroundColor: pctLivre >= 100 ? '#2F6B3E' : cereale.dot }} />
          </div>
        </div>
      </section>

      {/* Informations du contrat */}
      <section className="card-section">
        <div className="card-header">
          <h2 className="card-title">Informations du contrat</h2>
          {contrat.famille === 'negoce' && (
            <span className={contrat.mbm_autorise ? 'chip-ok' : 'chip-neutral'}>
              MBM {contrat.mbm_autorise ? 'autorisées' : 'non autorisées'}
            </span>
          )}
        </div>
        <dl className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-8 gap-y-4 px-5 py-4 text-sm">
          {[
            ['Fournisseur', contrat.fournisseur?.nom],
            ['Référence fournisseur', contrat.reference_fournisseur],
            ['Transporteur', contrat.transporteur?.nom],
            ['Prix achat', formatEurosParTonne(contrat.prix_achat)],
            ['Prix transport prévu', formatEurosParTonne(contrat.prix_transport_prevu)],
            ['Point de chargement', contrat.point_chargement],
            ['Ville chargement', contrat.ville_chargement],
            ['Date de conclusion', formatDate(contrat.date_conclusion)],
            ['Date début', formatDate(contrat.date_debut)],
            ['Date fin', formatDate(contrat.date_fin)],
            ...(contrat.courtier ? [['Courtier', `${contrat.courtier.nom}${contrat.courtier.numero_courtier ? ` (n° ${contrat.courtier.numero_courtier})` : ''}`]] : []),
            ...(contrat.famille === 'appro' && contrat.numero_mise_a_disposition ? [['N° mise à disposition', contrat.numero_mise_a_disposition]] : []),
            ...(contrat.famille === 'negoce' && contrat.base_prix ? [['Base prix', contrat.base_prix.replace('juillet_', 'Base Juillet ')]] : []),
          ].filter(([, v]) => v).map(([label, value]) => (
            <div key={label as string}>
              <dt className="text-[13px] text-gray-500">{label}</dt>
              <dd className="text-gray-900 font-medium mt-0.5">{value}</dd>
            </div>
          ))}
        </dl>
        {contrat.notes && (
          <div className="mx-5 mb-4 bg-gray-50 rounded-lg p-3 text-sm text-gray-700 border border-gray-100 whitespace-pre-line">
            {contrat.notes}
          </div>
        )}
      </section>

      {/* Contrats de vente liés */}
      <div className="card-section">
        <div className="card-header justify-between flex-wrap">
          <h2 className="card-title">Contrats de vente liés</h2>
          {isAdmin && (
            <div className="flex gap-2">
              <button onClick={() => setShowLierVente(true)} className="btn-secondary btn-sm">
                <Plus size={14} /> Lier existant
              </button>
              <button onClick={() => setShowAffecterSilo(true)} className="btn-secondary btn-sm">
                <Plus size={14} /> Silo
              </button>
              <button onClick={() => setShowNouvelleVente(true)} className="btn-primary btn-sm">
                <Plus size={14} /> Nouveau
              </button>
            </div>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                {['N° Contrat', 'Agriculteur', 'Produit', 'Quantité', 'Prix vente', 'Début', 'Fin', 'Statut', 'Facture client', ''].map(h => (
                  <th key={h} className="table-header">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(contrat.contrats_vente ?? []).length === 0 && (
                <tr><td colSpan={9} className="px-4 py-6 text-center text-gray-400 text-sm">Aucun contrat de vente lié</td></tr>
              )}
              {(contrat.contrats_vente ?? []).map((cv: any) => {
                if (cv.destination_silo) {
                  return (
                    <tr key={cv.id} className="table-row bg-amber-50/40">
                      <td className="table-cell">
                        <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-amber-100 text-amber-800 text-xs font-semibold">
                          {cv.silo_nom}
                        </span>
                      </td>
                      <td className="table-cell text-gray-400 text-xs italic">Stock propre</td>
                      <td className="table-cell">{cv.produit?.nom ?? '—'}</td>
                      <td className="table-cell font-semibold">{formatTonnes(cv.quantite)}</td>
                      <td className="table-cell text-gray-300">—</td>
                      <td className="table-cell text-gray-300">—</td>
                      <td className="table-cell text-gray-300">—</td>
                      <td className="table-cell">
                        <span className="badge-appro text-xs">Silo</span>
                      </td>
                      <td className="table-cell text-xs text-gray-400 italic">Pas de facturation</td>
                      {isAdmin && (
                        <td className="table-cell">
                          <div className="flex gap-1">
                            <button onClick={() => setModifierSilo(cv)} className="btn-secondary btn-sm" title="Modifier">
                              <Pencil size={12} />
                            </button>
                            <button onClick={async () => {
                              if (!confirm(`Supprimer l'affectation silo "${cv.silo_nom}" (${cv.quantite} t) ?`)) return
                              await fetch(`/api/ventes/${cv.id}`, { method: 'DELETE' })
                              window.location.reload()
                            }} className="btn-danger btn-sm" title="Supprimer">
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  )
                }
                return (
                <tr key={cv.id} className="table-row">
                  <td className="table-cell font-medium">
                    <Link href={`/ventes/${cv.id}`} className="text-accent hover:underline font-semibold">
                      {cv.numero_contrat || <span className="italic text-gray-400 text-xs">Sans n°</span>}
                    </Link>
                  </td>
                  <td className="table-cell">{cv.agriculteur?.nom ?? '—'}</td>
                  <td className="table-cell">{cv.produit?.nom ?? '—'}</td>
                  <td className="table-cell font-semibold">
                    {formatTonnes(cv.quantite_liee ?? cv.quantite)}
                    {cv.quantite_totale_vente != null && cv.quantite_liee !== cv.quantite_totale_vente && (
                      <span className="block text-xs font-normal text-gray-400">sur {formatTonnes(cv.quantite_totale_vente)} au total</span>
                    )}
                  </td>
                  <td className="table-cell">{formatEurosParTonne(cv.prix_vente)}</td>
                  <td className="table-cell text-sm">{cv.date_debut ? formatDate(cv.date_debut) : <span className="text-gray-300">—</span>}</td>
                  <td className="table-cell text-sm">{cv.date_fin ? formatDate(cv.date_fin) : <span className="text-gray-300">—</span>}</td>
                  <td className="table-cell"><BadgeStatut statut={cv.statut} /></td>
                  <td className="table-cell text-xs">
                    {cv.factures_client?.length > 0
                      ? <div className="flex flex-col gap-0.5">
                          {cv.factures_client.map((f: any) => (
                            <div key={f.id} className="flex items-center gap-1.5">
                              <span className="font-medium text-green-700">{f.numero_facture_logiciel ?? f.numero_facture ?? '—'}</span>
                              {isAdmin && (
                                <button onClick={() => supprimerFactureClient(f.id)} className="text-gray-300 hover:text-red-500 transition-colors p-0.5 rounded" title="Supprimer cette facture client">
                                  <Trash2 size={11} />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      : (() => {
                          const livsCv = (contrat.livraisons ?? []).filter((l: any) => l.contrat_vente_id === cv.id)
                          if (livsCv.length === 0) return <span className="text-gray-400">—</span>
                          const toutesRealisees = livsCv.every((l: any) => l.type === 'realisee')
                          if (!toutesRealisees) return <span className="text-gray-400">En attente fin de livraisons</span>
                          const derniere = livsCv.map((l: any) => l.date_reelle).filter(Boolean).sort().at(-1)
                          if (!derniere) return <span className="text-gray-400">—</span>
                          const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
                          if (derniere > cutoff) {
                            const dispo = new Date(new Date(derniere).getTime() + 30 * 24 * 60 * 60 * 1000)
                            return <span className="text-gray-400">Disponible le {dispo.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</span>
                          }
                          return <span className="text-amber-700 font-medium">À récupérer dans Atys</span>
                        })()
                    }
                  </td>
                  {isAdmin && (
                    <td className="table-cell">
                      <div className="flex gap-1">
                        <button onClick={() => setModifierVente(cv)} className="btn-secondary btn-sm" title="Modifier">
                          <Pencil size={12} />
                        </button>
                        <button
                          onClick={async () => {
                            if (!confirm(`Délier "${cv.numero_contrat}" de ce contrat d'achat ?\nLe contrat de vente sera conservé, avec ses éventuels autres liens.`)) return
                            await fetch(`/api/ventes/${cv.id}/liens?contrat_achat_id=${id}`, { method: 'DELETE' })
                            window.location.reload()
                          }}
                          className="btn-secondary btn-sm text-orange-600 hover:bg-orange-50"
                          title="Délier ce contrat de vente"
                        >
                          <Link2Off size={12} />
                        </button>
                        <button onClick={async () => {
                          if (!confirm(`Supprimer le contrat de vente ${cv.numero_contrat} ?`)) return
                          await fetch(`/api/ventes/${cv.id}`, { method: 'DELETE' })
                          window.location.reload()
                        }} className="btn-danger btn-sm" title="Supprimer">
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Calendrier */}
      {(contrat.livraisons ?? []).length > 0 && (
        <CalendrierContrat
          livraisons={contrat.livraisons ?? []}
          produitNom={contrat.produit?.nom}
        />
      )}

      {/* Planning des livraisons */}
      <div className="card-section">
        <div className="card-header justify-between flex-wrap">
          <h2 className="card-title">Planning des livraisons</h2>
          {isAdmin && (
            <div className="flex gap-2">
              {livraisonsPlanifiees.some((l: any) => !l.contrat_vente_id) && (
                <button onClick={() => setShowAffecterVenteMasse(true)} className="btn-secondary btn-sm">
                  <Link2Off size={14} /> Affecter toutes à un agriculteur
                </button>
              )}
              <button onClick={() => setShowAjoutLiv(true)} className="btn-primary btn-sm">
                <Plus size={14} /> Ajouter livraison planifiée
              </button>
            </div>
          )}
        </div>

        {/* Planifiées */}
        {livraisonsPlanifiees.length > 0 && (
          <div>
            <div className="px-5 py-2 bg-orange-50 text-xs font-semibold text-orange-700 uppercase tracking-wide">
              Planifiées ({livraisonsPlanifiees.length})
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    {['Mois prévu', 'Client / Destination', 'Tonnes prévues', 'Ville enlèv.', 'Ville dest.', 'Transporteur', 'Pièce fourn.', 'Pièce client', 'Avancement', 'Actions'].map(h => (
                      <th key={h} className="table-header">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {livraisonsPlanifiees.map((l: any) => (
                    <tr key={l.id} className="table-row">
                      <td className="table-cell font-medium">{formatDate(l.mois_prevu)}{l.note_alerte && <span className="ml-1"><AlerteNote note={l.note_alerte} size={13} /></span>}</td>
                      <td className="table-cell text-xs">
                        {(() => {
                          const cv = l.contrat_vente_id ? (contrat.contrats_vente ?? []).find((v: any) => v.id === l.contrat_vente_id) : null
                          if (cv?.destination_silo) return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-medium text-xs">{cv.silo_nom}</span>
                          if (cv) return <span className="text-green-700 font-medium">{cv.agriculteur?.nom ?? '—'}</span>
                          return <span className="text-gray-400">Non affecté</span>
                        })()}
                      </td>
                      <td className="table-cell">{formatTonnes(l.quantite_prevue)}</td>
                      <td className="table-cell text-gray-500">{l.ville_chargement ?? contrat.ville_chargement ?? '—'}</td>
                      <td className="table-cell text-gray-500">{l.ville_destination ?? '—'}</td>
                      <td className="table-cell text-gray-500">{l.transporteur?.nom ?? contrat.transporteur?.nom ?? '—'}</td>
                      <td className="table-cell text-xs">
                        {l.piece_fournisseur_prefixe && l.piece_fournisseur_numero
                          ? `${l.piece_fournisseur_prefixe} ${l.piece_fournisseur_numero}`
                          : <span className="text-gray-300">{prefixes.fournisseur} —</span>}
                      </td>
                      <td className="table-cell text-xs">
                        {l.piece_client_prefixe && l.piece_client_numero
                          ? `${l.piece_client_prefixe} ${l.piece_client_numero}`
                          : <span className="text-gray-300">{prefixes.client} —</span>}
                      </td>
                      <td className="table-cell">
                        <AvancementLivraison livraison={l} isAdmin={isAdmin} onToggle={toggleLivraisonFlag} onSaveDate={saveLivraisonDate} />
                      </td>
                      <td className="table-cell">
                        <div className="flex gap-1 flex-wrap">
                          {isAdmin && (
                            <button onClick={() => setRealiserLiv(l)} className="btn-primary btn-sm">
                              Réaliser
                            </button>
                          )}
                          {isAdmin && (
                            <button onClick={() => setModifierLiv(l)} className="btn-secondary btn-sm">
                              <Pencil size={11} />
                            </button>
                          )}
                          {isAdmin && (
                            <button onClick={() => supprimerLivraison(l.id)} className="btn-danger btn-sm">
                              <Trash2 size={11} />
                            </button>
                          )}
                          <a href={`/api/pdf/transporteur?livraison_id=${l.id}`} target="_blank" className="btn-secondary btn-sm">
                            <FileDown size={12} /> PDF
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Réalisées */}
        {livraisonsRealisees.length > 0 && (
          <div className="border-t-4 border-green-200">
            <div className="px-5 py-2.5 bg-green-600 text-xs font-bold text-white uppercase tracking-wide flex items-center gap-2">
              <span className="inline-block w-2 h-2 rounded-full bg-white/70" />
              Réalisées ({livraisonsRealisees.length})
            </div>
            <div className="overflow-x-auto bg-green-50/30">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-green-100 bg-green-50/60">
                    {['Date réelle', 'Destinataire', 'Tonnes réelles', 'Ville enlèv.', 'Ville dest.', 'CMR', 'Pièce fourn.', 'Pièce client', 'Transport prévu', 'Transport réel', 'Écart', 'Fact. transport', 'Fact. fournisseur', ''].map(h => (
                      <th key={h} className="table-header">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {livraisonsRealisees.map((l: any) => {
                    const ecart = ecartTransport(l.montant_transport_reel, contrat.prix_transport_prevu)
                    const prevu = contrat.prix_transport_prevu ?? null
                    // Vente liée : seul un lien direct (contrat_vente_id) fait foi pour le nom
                    // du silo — piocher une vente "silo" quelconque du même contrat a déjà
                    // produit un faux positif (CA.0401326 : livraison négoce cochée "silo" à
                    // la volée, mais seule vente silo du contrat nommée par erreur "Silo gare").
                    const cv = (contrat.contrats_vente ?? []).find((v: any) => v.id === l.contrat_vente_id)
                    const estSilo = l.destination_silo || cv?.destination_silo
                    // Silo gare (appro, ou vente liée dont le nom contient "gare") : CMR requis
                    // comme pour une livraison normale. Silo simple (négoce) : pas de CMR, seul
                    // le BA (piece_fournisseur_numero) fait foi — cf. commit 4d3ded7.
                    const gare = cv?.silo_nom ? cv.silo_nom.toLowerCase().includes('gare') : contrat.famille === 'appro'
                    const cmrRequis = !estSilo || gare
                    return (
                      <tr key={l.id} className="table-row bg-green-50/40 hover:bg-green-50/80">
                        <td className="table-cell font-medium">{formatDate(l.date_reelle)}{l.note_alerte && <span className="ml-1"><AlerteNote note={l.note_alerte} size={13} /></span>}</td>
                        <td className="table-cell text-xs">
                          {cv?.destination_silo
                            ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-medium">{cv.silo_nom}</span>
                            : l.destination_silo
                              ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-medium">Silo</span>
                              : cv
                                ? <span className="text-green-700 font-medium">{cv.agriculteur?.nom ?? '—'}</span>
                                : <span className="text-gray-400">—</span>}
                        </td>
                        <td className="table-cell font-semibold">{formatTonnes(l.quantite_reelle)}</td>
                        <td className="table-cell text-gray-500">{l.ville_chargement ?? '—'}</td>
                        <td className="table-cell text-gray-500">{l.ville_destination ?? '—'}</td>
                        <td className="table-cell">
                          {l.numero_lettre_voiture
                            ? <span className="badge-clos text-xs">{l.numero_lettre_voiture}</span>
                            : !cmrRequis
                              ? <span className="text-gray-400">—</span>
                              : <span className="badge-alerte text-xs">Manquant</span>}
                        </td>
                        <td className="table-cell text-xs">
                          {l.piece_fournisseur_prefixe && l.piece_fournisseur_numero
                            ? `${l.piece_fournisseur_prefixe} ${l.piece_fournisseur_numero}`
                            : '—'}
                        </td>
                        <td className="table-cell text-xs">
                          {l.piece_client_prefixe && l.piece_client_numero
                            ? `${l.piece_client_prefixe} ${l.piece_client_numero}`
                            : '—'}
                        </td>
                        <td className="table-cell text-xs text-gray-500">{prevu != null ? formatEurosParTonne(prevu) : '—'}</td>
                        <td className="table-cell text-xs">{l.montant_transport_reel != null ? formatEurosParTonne(l.montant_transport_reel) : '—'}</td>
                        <td className="table-cell">
                          {ecart != null && (
                            <span className={`text-xs font-bold ${ecart <= 0 ? 'text-green-600' : 'text-red-600'}`}>
                              {ecart >= 0 ? '+' : ''}{formatEurosParTonne(ecart)}
                            </span>
                          )}
                        </td>
                        <td className="table-cell">
                          {l.transport_facture ? (
                            <div className="flex items-center gap-1.5">
                              <span className="badge-clos text-xs">✓</span>
                              {isAdmin && (
                                <button onClick={() => supprimerFactureTransport(l.id)} className="text-gray-300 hover:text-red-500 transition-colors p-0.5 rounded" title="Supprimer la facture transport">
                                  <Trash2 size={12} />
                                </button>
                              )}
                            </div>
                          ) : (
                            <span className="badge-en_cours text-xs">Non</span>
                          )}
                        </td>
                        <td className="table-cell">
                          {l.facture_fournisseur_id ? (
                            <span className="badge-negoce text-xs">✓</span>
                          ) : (
                            <span className="badge-en_cours text-xs">Non</span>
                          )}
                        </td>
                        <td className="table-cell">
                          {isAdmin && (
                            <div className="flex gap-1">
                              <button onClick={() => setModifierLivRealisee(l)} className="btn-secondary btn-sm">
                                <Pencil size={11} />
                              </button>
                              <button onClick={() => supprimerLivraison(l.id)} className="btn-danger btn-sm">
                                <Trash2 size={11} />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {(livraisonsPlanifiees.length === 0 && livraisonsRealisees.length === 0) && (
          <div className="px-5 py-8 text-center text-gray-400 text-sm">Aucune livraison enregistrée</div>
        )}
      </div>

      {/* Bilan financier */}
      {(() => {
        const coutFournisseur = (contrat.factures_fournisseur ?? []).reduce((s: number, f: any) => s + (f.montant_ht ?? 0), 0)
        const coutTransport = (contrat.livraisons ?? []).filter((l: any) => l.type === 'realisee').reduce((s: number, l: any) => s + (l.montant_transport_reel ?? 0) * (l.quantite_reelle ?? 0), 0)
        const caClient = (contrat.contrats_vente ?? []).flatMap((cv: any) => cv.factures_client ?? []).reduce((s: number, f: any) => s + (f.montant_ht ?? 0), 0)
        const marge = caClient - coutFournisseur - coutTransport
        const margePct = caClient > 0 ? (marge / caClient) * 100 : null
        const tonnesRealisees = (contrat.livraisons ?? []).filter((l: any) => l.type === 'realisee').reduce((s: number, l: any) => s + (l.quantite_reelle ?? 0), 0)
        const margeParTonne = tonnesRealisees > 0 ? marge / tonnesRealisees : null
        const hasData = coutFournisseur > 0 || coutTransport > 0 || caClient > 0
        if (!hasData) return null
        return (
          <div className="card">
            <h2 className="card-title mb-4">Bilan financier réel</h2>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="bg-green-50 border border-green-100 rounded-xl p-3 text-center">
                <p className="text-xs text-green-600 font-medium mb-1">CA client</p>
                <p className="text-lg font-bold text-green-700">{caClient > 0 ? formatEuros(caClient) : <span className="text-gray-300 text-sm">Non facturé</span>}</p>
              </div>
              <div className="bg-red-50 border border-red-100 rounded-xl p-3 text-center">
                <p className="text-xs text-red-600 font-medium mb-1">Coût fournisseur</p>
                <p className="text-lg font-bold text-red-700">{coutFournisseur > 0 ? formatEuros(coutFournisseur) : <span className="text-gray-300 text-sm">—</span>}</p>
              </div>
              <div className="bg-amber-50 border border-amber-100 rounded-xl p-3 text-center">
                <p className="text-xs text-amber-600 font-medium mb-1">Coût transport</p>
                <p className="text-lg font-bold text-amber-700">{coutTransport > 0 ? formatEuros(coutTransport) : <span className="text-gray-300 text-sm">—</span>}</p>
              </div>
              <div className={`border rounded-xl p-3 text-center ${caClient === 0 ? 'bg-gray-50 border-gray-100' : marge >= 0 ? 'bg-blue-50 border-blue-100' : 'bg-red-50 border-red-200'}`}>
                <p className={`text-xs font-medium mb-1 ${caClient === 0 ? 'text-gray-400' : marge >= 0 ? 'text-blue-600' : 'text-red-600'}`}>Marge nette</p>
                <p className={`text-lg font-bold ${caClient === 0 ? 'text-gray-300' : marge >= 0 ? 'text-blue-700' : 'text-red-600'}`}>
                  {caClient > 0 ? formatEuros(marge) : '—'}
                </p>
                {margePct !== null && caClient > 0 && (
                  <p className={`text-xs font-semibold mt-0.5 ${marge >= 0 ? 'text-blue-500' : 'text-red-500'}`}>{margePct.toFixed(1)} %</p>
                )}
              </div>
              <div className="bg-purple-50 border border-purple-100 rounded-xl p-3 text-center">
                <p className="text-xs text-purple-600 font-medium mb-1">Marge / tonne</p>
                <p className="text-lg font-bold text-purple-700">
                  {margeParTonne !== null && caClient > 0 ? formatEurosParTonne(margeParTonne) : <span className="text-gray-300 text-sm">—</span>}
                </p>
              </div>
            </div>
            {caClient === 0 && (coutFournisseur > 0 || coutTransport > 0) && (
              <p className="text-xs text-amber-600 mt-3">Aucune facture client saisie — la marge ne peut pas être calculée.</p>
            )}
          </div>
        )
      })()}

      {/* Factures fournisseur */}
      <div className="card-section">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="card-title">Factures fournisseur</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                {['N° Facture', 'N° Pièce Atys', 'Montant HT', 'Montant TTC', 'Mode paiement', 'Date paiement', ''].map(h => (
                  <th key={h} className="table-header">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(contrat.factures_fournisseur ?? []).length === 0 && (
                <tr><td colSpan={6} className="px-4 py-6 text-center text-gray-400 text-sm">
                  {livraisonsRealisees.length > 0
                    ? <span className="text-amber-700 font-medium">Des livraisons réalisées n'ont pas encore de facture</span>
                    : 'Aucune facture'}
                </td></tr>
              )}
              {(contrat.factures_fournisseur ?? []).map((f: any) => {
                const livraisonsLiees = (contrat.livraisons ?? []).filter((l: any) => l.facture_fournisseur_id === f.id)
                return (
                <Fragment key={f.id}>
                <tr className="table-row">
                  <td className="table-cell font-medium">{f.numero_facture}</td>
                  <td className="table-cell">{f.numero_piece_logiciel ?? '—'}</td>
                  <td className="table-cell">{formatEuros(f.montant_ht)}</td>
                  <td className="table-cell font-semibold">{formatEuros(f.montant_ttc)}</td>
                  <td className="table-cell">{f.mode_paiement ?? '—'}</td>
                  <td className="table-cell">{formatDate(f.date_paiement)}</td>
                  <td className="table-cell">
                    <div className="flex items-center gap-1">
                      <button onClick={() => setModifierFactureFourn(f)} className="text-gray-300 hover:text-blue-500 transition-colors p-1 rounded" title="Modifier cette facture">
                        <Pencil size={14} />
                      </button>
                      {isAdmin && (
                        <button onClick={() => supprimerFactureFournisseur(f.id)} className="text-gray-300 hover:text-red-500 transition-colors p-1 rounded" title="Supprimer cette facture">
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
                <tr className="border-b border-gray-100">
                  <td colSpan={7} className="px-4 pb-2 pt-0 text-xs text-gray-500">
                    {livraisonsLiees.length === 0 ? (
                      <span className="italic text-gray-400">↳ Aucune livraison liée</span>
                    ) : (
                      livraisonsLiees.map((l: any) => (
                        <span key={l.id} className="inline-flex items-center mr-3">
                          ↳ Livraison du {formatDate(l.date_reelle)} — {formatTonnes(l.quantite_reelle)}
                        </span>
                      ))
                    )}
                  </td>
                </tr>
                </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      {showAjoutLiv && (
        <AjouterLivraisonModal
          contrat={contrat}
          onClose={() => setShowAjoutLiv(false)}
          onSaved={() => { setShowAjoutLiv(false); window.location.reload() }}
        />
      )}
      {realiserLiv && (
        <RealiserLivraisonModal
          livraison={realiserLiv}
          contrat={contrat}
          onClose={() => setRealiserLiv(null)}
          onSaved={() => { setRealiserLiv(null); window.location.reload() }}
        />
      )}
      {modifierLiv && (
        <ModifierLivraisonModal
          livraison={modifierLiv}
          contrat={contrat}
          onClose={() => setModifierLiv(null)}
          onSaved={() => { setModifierLiv(null); window.location.reload() }}
        />
      )}
      {modifierLivRealisee && (
        <ModifierLivraisonRealiseeModal
          livraison={modifierLivRealisee}
          contrat={contrat}
          onClose={() => setModifierLivRealisee(null)}
          onSaved={() => { setModifierLivRealisee(null); window.location.reload() }}
        />
      )}
      {modifierVente && (
        <ModifierVenteModal
          vente={modifierVente}
          contrat={contrat}
          onClose={() => setModifierVente(null)}
          onSaved={() => { setModifierVente(null); window.location.reload() }}
        />
      )}
      {showModifierContrat && (
        <ModifierContratModal
          contrat={contrat}
          onClose={() => setShowModifierContrat(false)}
          onSaved={() => { setShowModifierContrat(false); window.location.reload() }}
        />
      )}
      {showLierVente && (
        <LierVenteModal
          contratAchatId={id}
          onClose={() => setShowLierVente(false)}
          onSaved={() => { setShowLierVente(false); window.location.reload() }}
        />
      )}
      {showNouvelleVente && (
        <NouvelleVenteModal
          contrat={contrat}
          onClose={() => setShowNouvelleVente(false)}
          onSaved={() => { setShowNouvelleVente(false); window.location.reload() }}
        />
      )}
      {(showAffecterSilo || modifierSilo) && (
        <AffecterSiloModal
          contrat={contrat}
          siloExistant={modifierSilo ?? undefined}
          onClose={() => { setShowAffecterSilo(false); setModifierSilo(null) }}
          onSaved={() => { setShowAffecterSilo(false); setModifierSilo(null); window.location.reload() }}
        />
      )}
      {showSoldeOuverture && (
        <SoldeOuvertureModal
          contratId={id}
          contratNumero={contrat.numero_contrat}
          quantiteTotale={qteTotale ?? 0}
          quantiteDejaLivree={quantiteLivree(contrat.livraisons ?? [])}
          onClose={() => setShowSoldeOuverture(false)}
          onSaved={() => { setShowSoldeOuverture(false); chargerContrat() }}
        />
      )}
      {showAffecterVenteMasse && (
        <AffecterVenteMasseModal
          contrat={contrat}
          livraisonsNonAffectees={(contrat.livraisons ?? []).filter((l: any) => l.type === 'planifiee' && !l.contrat_vente_id)}
          onClose={() => setShowAffecterVenteMasse(false)}
          onSaved={() => { setShowAffecterVenteMasse(false); chargerContrat() }}
        />
      )}
      {modifierFactureFourn && (
        <ModifierFactureFournisseurModal
          facture={modifierFactureFourn}
          onClose={() => setModifierFactureFourn(null)}
          onSaved={() => { setModifierFactureFourn(null); chargerContrat() }}
        />
      )}
    </div>
  )
}

function AffecterVenteMasseModal({ contrat, livraisonsNonAffectees, onClose, onSaved }: {
  contrat: any
  livraisonsNonAffectees: any[]
  onClose: () => void
  onSaved: () => void
}) {
  const ventes: any[] = contrat.contrats_vente ?? []
  const [selectedVente, setSelectedVente] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedVente) return
    setSaving(true)
    try {
      for (const l of livraisonsNonAffectees) {
        await fetch(`/api/livraisons/${l.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contrat_vente_id: selectedVente }),
        })
      }
      onSaved()
    } catch {
      setError('Erreur lors de l\'affectation')
      setSaving(false)
    }
  }

  const venteChoisie = ventes.find(v => v.id === selectedVente)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md mx-4 p-6 space-y-4">
        <h2 className="text-lg font-bold" style={{ color: 'var(--accent)' }}>Affecter toutes les livraisons non affectées</h2>
        <div className="bg-orange-50 border border-orange-100 rounded-lg px-4 py-2 text-sm text-orange-700">
          {livraisonsNonAffectees.length} livraison{livraisonsNonAffectees.length > 1 ? 's' : ''} non affectée{livraisonsNonAffectees.length > 1 ? 's' : ''} seront liées au contrat de vente sélectionné.
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">Contrat de vente (en cours)</label>
            <select className="input" value={selectedVente} onChange={e => setSelectedVente(e.target.value)} required>
              <option value="">Choisir...</option>
              {/* Silos en premier */}
              {ventes.filter((v: any) => v.destination_silo).length > 0 && (
                <optgroup label="── Silos ──">
                  {ventes.filter((v: any) => v.destination_silo).map((v: any) => (
                    <option key={v.id} value={v.id}>
                      {v.silo_nom ?? 'Silo'} — {v.produit?.nom}{v.numero_contrat ? ` (${v.numero_contrat})` : ''}
                    </option>
                  ))}
                </optgroup>
              )}
              {/* Agriculteurs */}
              {ventes.filter((v: any) => !v.destination_silo).length > 0 && (
                <optgroup label="── Agriculteurs ──">
                  {ventes.filter((v: any) => !v.destination_silo).map((v: any) => (
                    <option key={v.id} value={v.id}>
                      {v.numero_contrat ? `${v.numero_contrat} — ` : ''}{v.agriculteur?.nom ?? '—'} — {v.produit?.nom}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            {ventes.length === 0 && (
              <p className="text-sm text-gray-400 mt-1">Aucun contrat de vente lié à ce contrat d'achat. Liez-en un d'abord depuis la section "Contrats de vente liés".</p>
            )}
          </div>
          {venteChoisie && (
            <div className="bg-blue-50 border border-blue-100 rounded-lg px-3 py-2 text-xs text-blue-700 space-y-0.5">
              {venteChoisie.destination_silo
                ? <p><strong>Destination :</strong> {venteChoisie.silo_nom ?? 'Silo'}</p>
                : <p><strong>Agriculteur :</strong> {venteChoisie.agriculteur?.nom ?? '—'}</p>
              }
              <p><strong>Produit :</strong> {venteChoisie.produit?.nom ?? '—'}</p>
              <p><strong>Quantité contrat :</strong> {venteChoisie.quantite} t</p>
            </div>
          )}
          {error && <p className="text-red-600 text-sm">{error}</p>}
          <div className="flex justify-end gap-3 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary">Annuler</button>
            <button type="submit" disabled={saving || !selectedVente} className="btn-primary">
              {saving ? 'Affectation...' : `Affecter les ${livraisonsNonAffectees.length} livraisons`}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
