import { NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { getAnneeAgricoleISO } from '@/lib/annee-agricole'
import { fenetreAOrganiser, chargerLivraisonsAOrganiser } from '@/lib/livraisons-a-organiser'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export async function GET() {
  const supabase = getServiceClient()
  const { debut, fin } = getAnneeAgricoleISO()

  const now = new Date()
  const { moisFin, moisCourant, moisSuivant } = fenetreAOrganiser(now)

  const cmrSelect = `
    *,
    transporteur:transporteurs(id,nom,email,telephone),
    contrat_vente:contrats_vente(id, numero_contrat, quantite, destination_silo, silo_nom, produit:produits(nom,famille), agriculteur:agriculteurs(id,civilite,nom,ville_livraison)),
    contrat_achat:contrats_achat(
      id, numero_contrat, famille, prix_transport_prevu,
      produit:produits(nom),
      fournisseur:fournisseurs(nom),
      transporteur:transporteurs(id,nom,email,telephone),
      contrats_vente(id, numero_contrat, quantite, destination_silo, silo_nom, agriculteur:agriculteurs(id,civilite,nom,ville_livraison))
    )
  `

  const facturationSelect = `
    *,
    transporteur:transporteurs(id,nom),
    contrat_vente:contrats_vente(id, numero_contrat, destination_silo, prix_vente, produit:produits(id,nom), agriculteur:agriculteurs(id,civilite,nom)),
    contrat_achat:contrats_achat(
      id, numero_contrat, famille, prix_achat, mbm_autorise, prix_transport_prevu,
      produit:produits(id,nom),
      transporteur:transporteurs(id,nom),
      fournisseur:fournisseurs(nom),
      contrats_vente(id, numero_contrat, destination_silo, prix_vente, agriculteur:agriculteurs(id,civilite,nom))
    )
  `

  const dans30j = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]

  // Toutes les requêtes partent en même temps (elles ne dépendent pas les unes des autres) :
  // le temps de réponse est celui de la plus lente, pas la somme des 8.
  const [
    { data: contrats },
    livraisonsPlanifiees,
    { data: toutesLivraisons },
    { data: livraisonsAFacturerRaw },
    { data: majorationsRaw },
    { data: rfManquants },
    { data: contratsAlerte },
    { data: contratsPrixRaw },
  ] = await Promise.all([
    // Contrats de l'année agricole
    supabase
      .from('contrats_achat')
      .select('id,famille,statut,quantite_totale,produit:produits(nom),livraisons(type,quantite_reelle)')
      .or(`date_debut.gte.${debut},date_fin.lte.${fin}`),
    // Livraisons à organiser (filtrées dans la fonction partagée)
    chargerLivraisonsAOrganiser(supabase, moisFin),
    supabase
      .from('livraisons')
      .select(cmrSelect)
      .order('date_reelle', { ascending: true }),
    supabase
      .from('livraisons')
      .select(facturationSelect)
      .order('date_reelle', { ascending: false }),
    supabase
      .from('majorations_negoce')
      .select('produit_id,date_debut,valeur')
      .order('date_debut', { ascending: true }),
    // RF à récupérer : factures fournisseur sans numéro RF
    supabase
      .from('factures_fournisseur')
      .select(`
        *,
        contrat_achat:contrats_achat(id, numero_contrat, famille, produit:produits(nom), fournisseur:fournisseurs(nom))
      `)
      .is('numero_rf', null)
      .not('numero_facture', 'is', null)
      .order('date_facture', { ascending: false }),
    // Contrats en alerte (date_fin < 30j avec reliquat)
    supabase
      .from('contrats_achat')
      .select('*,produit:produits(nom),fournisseur:fournisseurs(nom),livraisons(type,quantite_reelle),contrats_vente(id,quantite,agriculteur:agriculteurs(nom))')
      .eq('statut', 'en_cours')
      .lte('date_fin', dans30j),
    supabase
      .from('contrats_achat')
      .select('id,numero_contrat,famille,date_debut,quantite_totale,prix_achat,produit:produits(nom),fournisseur:fournisseurs(nom)')
      .eq('statut', 'en_cours'),
  ])


  // CMR en attente :
  // 1. Réalisées depuis > 14j sans lettre de voiture
  // 2. Planifiées dont la date_prevue est dépassée (livraison probable, CMR à récupérer)
  const cutoff14 = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  const today = now.toISOString().split('T')[0]


  // Tous les filtres critiques sont faits en JS — les filtres PostgREST sont peu fiables sur Vercel
  // (is.null, eq.false, eq.true, lte.date sont tous ignorés silencieusement)

  // Vente liée à une livraison : seul un lien direct (contrat_vente_id) fait foi.
  // Piocher une vente "silo" quelconque du même contrat d'achat a déjà produit un
  // faux positif (CA.0401326 : livraison négoce cochée "silo" à la volée, mais
  // l'unique vente silo du contrat était nommée par erreur "Silo gare") — sans
  // lien exact, on retombe directement sur la convention par famille ci-dessous.
  function getCvSilo(l: any) {
    return (l.contrat_achat?.contrats_vente ?? []).find((cv: any) => cv.id === l.contrat_vente_id)
  }

  // Silo (pas silo gare) : pas de CMR/LC requis, seulement poids + BA (piece_fournisseur_numero)
  function estSiloSansGare(l: any) {
    const cv = getCvSilo(l)
    const estSilo = l.destination_silo || cv?.destination_silo
    if (!estSilo) return false
    // Pas de vente liée pour préciser le silo (cas "silo" coché sans "Affecter au silo") :
    // par convention, appro = silo gare (CMR requis), négoce = silo simple (BA seulement).
    const gare = cv?.silo_nom ? cv.silo_nom.toLowerCase().includes('gare') : l.contrat_achat?.famille === 'appro'
    return !gare
  }

  const cmrRealisees = (toutesLivraisons ?? []).filter((l: any) => {
    if (l.type !== 'realisee' || l.solde_ouverture) return false
    if (estSiloSansGare(l)) return !l.piece_fournisseur_numero  // BA manquant
    return !l.numero_lettre_voiture
  })
  // Dès que la demande d'exécution (PDF) est envoyée au transporteur, le CMR est
  // attendu — le transporteur peut effectuer le transport sans jamais passer par
  // la case "confirmé", donc on n'attend pas cette confirmation pour l'inclure ici.
  const cmrPlanifiees = (toutesLivraisons ?? []).filter(
    (l: any) => l.type === 'planifiee' && (!!l.pdf_envoye || !!l.transporteur_contacte) && !l.solde_ouverture
  )

  // Fusion + dédoublonnage + tri : plus vieille date en premier
  const cmrMap = new Map<string, any>()
  for (const l of [...cmrRealisees, ...cmrPlanifiees]) {
    cmrMap.set(l.id, l)
  }
  const cmrEnAttente = Array.from(cmrMap.values()).sort((a, b) => {
    const da = a.date_prevue || a.date_souhaitee || a.date_reelle || a.mois_prevu || ''
    const db = b.date_prevue || b.date_souhaitee || b.date_reelle || b.mois_prevu || ''
    return da < db ? -1 : da > db ? 1 : 0
  })

  const cutoff7 = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  const cmrEnRetard = cmrEnAttente.filter((l: any) => {
    const dateRef = l.type === 'realisee' ? l.date_reelle : l.date_prevue
    return dateRef && dateRef <= cutoff7
  })

  // Facturation en attente : réalisées sans facture transport ou fournisseur
  const livraisonsRealisees = (livraisonsAFacturerRaw ?? []).filter(
    (l: any) => l.type === 'realisee' && !l.solde_ouverture
  )

  // Majoration bi-mensuelle (MBM) : prime qui augmente par quinzaine sur la campagne,
  // appliquée si le contrat d'achat négoce l'autorise (contrat_achat.mbm_autorise).
  const majorationsParProduit = new Map<string, { date_debut: string; valeur: number }[]>()
  for (const m of majorationsRaw ?? []) {
    const arr = majorationsParProduit.get(m.produit_id) ?? []
    arr.push({ date_debut: m.date_debut, valeur: Number(m.valeur) })
    majorationsParProduit.set(m.produit_id, arr)
  }
  function calcMajoration(l: any): number {
    const ca = l.contrat_achat
    if (!ca?.mbm_autorise || ca.famille !== 'negoce' || !l.date_reelle) return 0
    const produitId = ca.produit?.id
    if (!produitId) return 0
    const paliers = majorationsParProduit.get(produitId)
    if (!paliers) return 0
    let valeur = 0
    for (const p of paliers) {
      if (p.date_debut > l.date_reelle) break
      valeur = p.valeur
    }
    return valeur
  }
  for (const l of livraisonsRealisees) {
    ;(l as any).majoration_unitaire = calcMajoration(l)
  }

  const livraisonsAFacturer = livraisonsRealisees.filter(
    // Pas de contrat d'achat (vente départ silo) → pas de fournisseur à facturer
    (l: any) => !l.transport_facture || (l.contrat_achat_id && !l.facture_fournisseur_id)
  )

  // Facturation client : livraisons réalisées non-silo, par étape de workflow
  const livraisonsClientBase = livraisonsRealisees.filter((l: any) => {
    const cv = l.contrat_achat?.contrats_vente?.find((v: any) => v.id === l.contrat_vente_id) ?? l.contrat_vente
    return cv && !cv.destination_silo
  })
  const livraisonsAVerifierClient = livraisonsClientBase.filter(
    (l: any) => !l.verifie_client && !l.facture_client_saisie
  )
  const livraisonsAFacturerClient = livraisonsClientBase.filter(
    (l: any) => l.verifie_client && !l.facture_client_saisie
  )

  // Contrats sans prix d'achat défini — à fixer avant leur date de début
  // (filtre is.null peu fiable sur Vercel, on filtre en JS comme ailleurs dans ce fichier)
  const contratsSansPrix = (contratsPrixRaw ?? [])
    .filter((c: any) => c.prix_achat == null)
    .sort((a: any, b: any) => (a.date_debut ?? '9999-99-99').localeCompare(b.date_debut ?? '9999-99-99'))

  return NextResponse.json({
    contrats: contrats ?? [],
    livraisonsPlanifiees: livraisonsPlanifiees,
    cmrEnAttente: cmrEnAttente ?? [],
    cmrEnRetard: cmrEnRetard ?? [],
    livraisonsAFacturer: livraisonsAFacturer ?? [],
    rfManquants: rfManquants ?? [],
    livraisonsAVerifierClient,
    livraisonsAFacturerClient,
    contratsAlerte: contratsAlerte ?? [],
    contratsSansPrix,
    annee: { debut, fin },
    moisCourant,
    moisSuivant,
  }, {
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Pragma': 'no-cache',
    }
  })
}
