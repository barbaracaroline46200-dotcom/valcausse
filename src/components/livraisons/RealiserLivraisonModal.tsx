'use client'
import { useState, useEffect } from 'react'
import Modal from '@/components/ui/Modal'
import { getPrefixes } from '@/lib/prefixes'
import { formatTonnes } from '@/lib/annee-agricole'

interface Props {
  livraison: any
  contrat: any
  onClose: () => void
  onSaved: () => void
}

export default function RealiserLivraisonModal({ livraison, contrat, onClose, onSaved }: Props) {
  const prefixes = getPrefixes(contrat.famille)
  const [transporteurs, setTransporteurs] = useState<any[]>([])

  const [form, setForm] = useState({
    date_reelle: livraison.date_reelle ?? '',
    quantite_reelle: String(livraison.quantite_reelle ?? livraison.quantite_prevue ?? ''),
    numero_lettre_voiture: livraison.numero_lettre_voiture ?? '',
    ville_chargement: livraison.ville_chargement ?? contrat.ville_chargement ?? '',
    ville_destination: livraison.ville_destination ?? '',
    piece_fournisseur_prefixe: livraison.piece_fournisseur_prefixe ?? prefixes.fournisseur,
    piece_fournisseur_numero: livraison.piece_fournisseur_numero ?? '',
    piece_client_prefixe: livraison.piece_client_prefixe ?? prefixes.client,
    piece_client_numero: livraison.piece_client_numero ?? '',
    montant_transport_reel: livraison.montant_transport_reel ? String(livraison.montant_transport_reel) : '',
    transporteur_id: livraison.transporteur_id ?? '',
    numero_mise_a_disposition: livraison.numero_mise_a_disposition ?? '',
    contrat_vente_id: livraison.contrat_vente_id ?? '',
    destination_silo: livraison.destination_silo ?? false,
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/referentiels/transporteurs').then(r => r.json()).then(setTransporteurs)
  }, [])

  function f(key: string) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm(prev => ({ ...prev, [key]: e.target.value }))
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.date_reelle) { setError('La date réelle est obligatoire'); return }
    setSaving(true)
    setError('')
    const body = {
      type: 'realisee',
      date_reelle: form.date_reelle,
      quantite_reelle: parseFloat(form.quantite_reelle),
      numero_lettre_voiture: form.numero_lettre_voiture || null,
      ville_chargement: form.ville_chargement || null,
      ville_destination: form.ville_destination || null,
      piece_fournisseur_prefixe: form.piece_fournisseur_prefixe || null,
      piece_fournisseur_numero: form.piece_fournisseur_numero || null,
      piece_client_prefixe: form.piece_client_prefixe || null,
      piece_client_numero: form.piece_client_numero || null,
      montant_transport_reel: form.montant_transport_reel ? parseFloat(form.montant_transport_reel) : null,
      transporteur_id: form.transporteur_id || null,
      numero_mise_a_disposition: form.numero_mise_a_disposition || null,
      contrat_vente_id: form.destination_silo ? null : (form.contrat_vente_id || null),
      destination_silo: form.destination_silo,
    }
    const res = await fetch(`/api/livraisons/${livraison.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (res.ok) {
      onSaved()
    } else {
      let msg = 'Erreur lors de l\'enregistrement'
      try { const d = await res.json(); msg = d.error ?? msg } catch {}
      setError(msg)
    }
    setSaving(false)
  }

  const prevu = livraison.quantite_prevue && contrat.prix_transport_prevu != null
    ? livraison.quantite_prevue * contrat.prix_transport_prevu
    : null
  const ventesLiees = contrat.contrats_vente ?? []

  const siloActif = form.destination_silo
  const desactiverCMR = siloActif && contrat.famille !== 'appro'
  const desactiverLC  = siloActif

  return (
    <Modal title="Réaliser la livraison" onClose={onClose} size="md">
      <div className="bg-orange-50 border border-orange-100 rounded-lg px-4 py-2.5 text-sm text-orange-700 mb-4 space-y-0.5">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="font-bold text-green-700">{contrat.numero_contrat ?? '—'}</span>
          {contrat.fournisseur?.nom && <span className="text-gray-600">· {contrat.fournisseur.nom}</span>}
          {contrat.produit?.nom && <span className="text-gray-500">· {contrat.produit.nom}</span>}
        </div>
        <div className="text-xs text-orange-600">
          Livraison planifiée : <strong>{formatTonnes(livraison.quantite_prevue)}</strong>
          {prevu != null && <span className="ml-2 text-gray-500">· Transport prévu : {prevu.toFixed(2)} €</span>}
        </div>
      </div>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Date réelle *</label>
            <input type="date" className={`input ${!form.date_reelle ? 'border-red-300 bg-red-50' : ''}`} value={form.date_reelle} onChange={f('date_reelle')} required />
          </div>
          <div>
            <label className="label">Quantité réelle (t) *</label>
            <input type="number" step="0.001" className="input" value={form.quantite_reelle} onChange={f('quantite_reelle')} required />
          </div>
          <div className="col-span-2">
            <label className={`label flex items-center gap-2 ${desactiverCMR ? 'opacity-40' : ''}`}>
              N° lettre de voiture (CMR)
              {desactiverCMR && <span className="text-xs font-normal text-gray-400">— non applicable (négoce silo)</span>}
            </label>
            <input
              className={`input ${desactiverCMR ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : ''}`}
              value={desactiverCMR ? '' : form.numero_lettre_voiture}
              onChange={desactiverCMR ? undefined : f('numero_lettre_voiture')}
              placeholder={desactiverCMR ? 'N/A' : 'CMR...'}
              disabled={desactiverCMR}
            />
          </div>
          <div>
            <label className="label">Ville d'enlèvement</label>
            <input className="input" value={form.ville_chargement} onChange={f('ville_chargement')} />
          </div>
          <div>
            <label className="label">Ville de destination</label>
            <input className="input" value={form.ville_destination} onChange={f('ville_destination')} />
          </div>
          <div className="col-span-2">
            <label className="label">Affectation de cette livraison</label>
            <div className="flex gap-3 items-center mb-2">
              <label className="flex items-center gap-2 cursor-pointer text-sm">
                <input
                  type="checkbox"
                  checked={form.destination_silo}
                  onChange={e => {
                    const silo = e.target.checked
                    setForm(prev => ({
                      ...prev,
                      destination_silo: silo,
                      contrat_vente_id: '',
                      // Vider CMR si négoce → silo
                      numero_lettre_voiture: (silo && contrat.famille !== 'appro') ? '' : prev.numero_lettre_voiture,
                      // Vider LC dans tous les cas silo
                      piece_client_numero: silo ? '' : prev.piece_client_numero,
                    }))
                  }}
                  className="w-4 h-4 rounded"
                />
                Livraison vers notre silo (Silo / Silo Gare)
              </label>
            </div>
            {!form.destination_silo && ventesLiees.length > 0 && (
              <select className="input" value={form.contrat_vente_id} onChange={f('contrat_vente_id')}>
                <option value="">— Non affecté à un contrat de vente —</option>
                {ventesLiees.map((cv: any) => (
                  <option key={cv.id} value={cv.id}>
                    {cv.numero_contrat} · {cv.agriculteur?.nom} · {cv.quantite} t
                  </option>
                ))}
              </select>
            )}
          </div>
          {contrat.famille === 'appro' && (
            <div className="col-span-2">
              <label className="label">N° mise à disposition</label>
              <input className="input" value={form.numero_mise_a_disposition} onChange={f('numero_mise_a_disposition')} placeholder="Reçu avant chargement..." />
            </div>
          )}
          <div className="col-span-2">
            <label className="label">Transporteur pour cette livraison</label>
            <select className="input" value={form.transporteur_id} onChange={f('transporteur_id')}>
              <option value="">Par défaut ({contrat.transporteur?.nom ?? '—'})</option>
              {transporteurs.map(t => (
                <option key={t.id} value={t.id}>{t.nom}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Pièce fournisseur ({prefixes.fournisseur})</label>
            <div className="flex gap-1">
              <input className="input w-16 text-center" value={form.piece_fournisseur_prefixe} onChange={f('piece_fournisseur_prefixe')} />
              <input className="input flex-1" value={form.piece_fournisseur_numero} onChange={f('piece_fournisseur_numero')} placeholder="Numéro..." />
            </div>
          </div>
          <div>
            <label className={`label flex items-center gap-2 ${desactiverLC ? 'opacity-40' : ''}`}>
              Pièce client ({prefixes.client})
              {desactiverLC && <span className="text-xs font-normal text-gray-400">— pas de client à facturer (silo)</span>}
            </label>
            <div className={`flex gap-1 ${desactiverLC ? 'opacity-40' : ''}`}>
              <input className="input w-16 text-center" value={form.piece_client_prefixe} onChange={f('piece_client_prefixe')} disabled={desactiverLC} />
              <input
                className={`input flex-1 ${desactiverLC ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : ''}`}
                value={desactiverLC ? '' : form.piece_client_numero}
                onChange={desactiverLC ? undefined : f('piece_client_numero')}
                placeholder={desactiverLC ? 'N/A' : 'Numéro...'}
                disabled={desactiverLC}
              />
            </div>
          </div>
          <div>
            <label className="label">Montant transport réel (€)</label>
            <input type="number" step="0.01" className="input" value={form.montant_transport_reel} onChange={f('montant_transport_reel')} placeholder="Optionnel" />
          </div>
        </div>
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <div className="modal-footer flex justify-end gap-3">
          <button type="button" onClick={onClose} className="btn-secondary">Annuler</button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Enregistrement...' : 'Valider la livraison'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
