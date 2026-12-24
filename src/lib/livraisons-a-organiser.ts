import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Fenêtre des livraisons à organiser :
 * - tous les mois passés non encore livrés (retard)
 * - le mois en cours
 * - à partir du 20 du mois : le mois prochain aussi
 */
export function fenetreAOrganiser(now = new Date()) {
  const nbMoisSup = now.getDate() >= 20 ? 2 : 1
  return {
    moisFin: new Date(now.getFullYear(), now.getMonth() + nbMoisSup, 0).toISOString().split('T')[0],
    moisCourant: new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0],
    moisSuivant: new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString().split('T')[0],
  }
}

/**
 * « À organiser » = planifiées dont le PDF n'a pas encore été envoyé au transporteur (étape 2),
 * dans la fenêtre temporelle, hors contrats gérés par le silo.
 * Partagé entre le tableau de bord (compteurs) et la page Livraisons à organiser.
 */
export async function chargerLivraisonsAOrganiser(supabase: SupabaseClient, moisFin: string) {
  const { data } = await supabase
    .from('livraisons')
    .select(`
      *,
      transporteur:transporteurs(id,nom,telephone),
      contrat_vente:contrats_vente(id,numero_contrat,produit:produits(nom,famille),agriculteur:agriculteurs(civilite,nom,ville_livraison,telephone)),
      contrat_achat:contrats_achat(
        id,numero_contrat,statut,famille,gere_par_silo,
        produit:produits(nom),
        fournisseur:fournisseurs(nom),
        transporteur:transporteurs(id,nom,telephone),
        contrats_vente(id,agriculteur:agriculteurs(civilite,nom,ville_livraison,telephone))
      )
    `)
    .eq('type', 'planifiee')
    .order('mois_prevu', { ascending: true })

  // Filtrer en JS (les filtres PostgREST sur booléens et dates sont peu fiables sur Vercel)
  return (data ?? []).filter(
    (l: any) =>
      !l.pdf_envoye && !l.transporteur_contacte &&              // pas encore à l'étape 2 (PDF envoyé) ni 3 (confirmé)
      l.mois_prevu && l.mois_prevu.slice(0, 10) <= moisFin && // dans la fenêtre temporelle
      !l.contrat_achat?.gere_par_silo                          // exclure les contrats gérés par le silo
  )
}
