// L'année agricole va du 01/07 au 30/06

export function getAnneeAgricole(date: Date = new Date()) {
  const month = date.getMonth() + 1 // 1-12
  const year = date.getFullYear()
  if (month >= 7) {
    return { debut: new Date(year, 6, 1), fin: new Date(year + 1, 5, 30) }
  }
  return { debut: new Date(year - 1, 6, 1), fin: new Date(year, 5, 30) }
}

export function getAnneeAgricoleLabel(date: Date = new Date()) {
  const { debut, fin } = getAnneeAgricole(date)
  return `${debut.getFullYear()}/${fin.getFullYear()}`
}

export function isInAnneeAgricole(dateStr: string, anneeDebut?: Date): boolean {
  const date = new Date(dateStr)
  const { debut, fin } = anneeDebut ? { debut: anneeDebut, fin: new Date(anneeDebut.getFullYear() + 1, 5, 30) } : getAnneeAgricole()
  return date >= debut && date <= fin
}

export function getAnneeAgricoleISO(date: Date = new Date()) {
  const { debut, fin } = getAnneeAgricole(date)
  return {
    debut: debut.toISOString().split('T')[0],
    fin: fin.toISOString().split('T')[0],
  }
}

export function formatMois(dateStr: string): string {
  const d = new Date(dateStr)
  return d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
}

export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('fr-FR')
}

export function formatTonnes(n?: number | null): string {
  if (n == null) return '—'
  return n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' t'
}

export function formatEuros(n?: number | null): string {
  if (n == null) return '—'
  return n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'
}

export function formatEurosParTonne(n?: number | null): string {
  if (n == null) return '—'
  return n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €/t'
}

/** Nombre de jours avant le début du contrat, ou null s'il a déjà démarré (ou pas de date). */
export function joursAvantDebut(dateDebut?: string | null): number | null {
  if (!dateDebut) return null
  const auj = new Date()
  const today = Date.UTC(auj.getFullYear(), auj.getMonth(), auj.getDate())
  const [a, m, j] = dateDebut.slice(0, 10).split('-').map(Number)
  const debut = Date.UTC(a, m - 1, j)
  const diff = Math.round((debut - today) / 86400000)
  return diff > 0 ? diff : null
}

export type StatutAffiche = 'clos' | 'en_retard' | 'pas_demarre' | 'en_cours'

/** Statut réel d'un contrat (même règle pour le badge et pour le filtre). */
export function statutAffiche(statut: string, dateDebut?: string | null, enRetard?: boolean): StatutAffiche {
  if (statut === 'clos') return 'clos'
  if (enRetard) return 'en_retard'
  if (joursAvantDebut(dateDebut) != null) return 'pas_demarre'
  return 'en_cours'
}

/** Options du filtre « Statut » des listes de contrats. */
export const OPTIONS_FILTRE_STATUT = [
  { value: 'pas_demarre', label: 'Pas démarré' },
  { value: 'en_cours', label: 'En cours' },
  { value: 'en_retard', label: 'En retard' },
  { value: 'alerte', label: 'Échéance sous 30 j ou dépassée' },
]
