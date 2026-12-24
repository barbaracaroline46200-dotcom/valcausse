// Côté navigateur : le menu latéral et l'en-tête affichent tous deux des compteurs
// tirés de /api/dashboard et se rechargent au même moment (changement de page).
// On partage un seul appel entre eux au lieu d'en lancer deux identiques.

let enCours: Promise<any> | null = null
let dernier: { at: number; data: any } | null = null
const REUTILISATION_MS = 5_000

export function chargerDashboard(): Promise<any> {
  if (dernier && Date.now() - dernier.at < REUTILISATION_MS) return Promise.resolve(dernier.data)
  if (enCours) return enCours
  enCours = fetch('/api/dashboard')
    .then(r => r.json())
    .then(data => { dernier = { at: Date.now(), data }; return data })
    .finally(() => { enCours = null })
  return enCours
}
