// Thèmes de saison et couleurs fixes des céréales.

export type Saison = 'printemps' | 'ete' | 'automne' | 'hiver'
export type ChoixTheme = Saison | 'auto'

export const SAISONS: { id: Saison; label: string; periode: string }[] = [
  { id: 'printemps', label: 'Printemps', periode: 'mars → mai' },
  { id: 'ete', label: 'Été', periode: 'juin → août' },
  { id: 'automne', label: 'Automne', periode: 'sept. → nov.' },
  { id: 'hiver', label: 'Hiver', periode: 'déc. → fév.' },
]

export const THEME_STORAGE_KEY = 'valcausse_theme'

/** Saison du calendrier pour une date (mois 0-11). */
export function saisonDuMois(mois: number): Saison {
  if (mois >= 2 && mois <= 4) return 'printemps'
  if (mois >= 5 && mois <= 7) return 'ete'
  if (mois >= 8 && mois <= 10) return 'automne'
  return 'hiver'
}

export function resoudreTheme(choix: ChoixTheme, date = new Date()): Saison {
  return choix === 'auto' ? saisonDuMois(date.getMonth()) : choix
}

/** Script exécuté avant l'affichage pour éviter un flash de mauvais thème. */
export const THEME_INIT_SCRIPT = `(function(){try{var c=localStorage.getItem('${THEME_STORAGE_KEY}')||'auto';var m=new Date().getMonth();var s=c==='auto'?(m>=2&&m<=4?'printemps':m>=5&&m<=7?'ete':m>=8&&m<=10?'automne':'hiver'):c;document.documentElement.setAttribute('data-theme',s);}catch(e){}})();`

// ── Céréales : une couleur fixe par produit (onglets, points, barres) ──

export type CouleurCereale = { dot: string; bg: string; fg: string; border: string }

const NEUTRE: CouleurCereale = { dot: '#A39B92', bg: '#F3F0EB', fg: '#44403C', border: '#E7E2DA' }

const PALETTE: { match: RegExp; c: CouleurCereale }[] = [
  { match: /ma[iï]s/i,      c: { dot: '#E3A912', bg: '#FCF1CF', fg: '#765400', border: '#EAD9A6' } },
  { match: /triticale/i,    c: { dot: '#8E5C86', bg: '#F2E6F0', fg: '#693F62', border: '#E2CBDD' } },
  { match: /bl[eé]/i,       c: { dot: '#B9822C', bg: '#F5E8D3', fg: '#74501A', border: '#E8D3AE' } },
  { match: /orge/i,         c: { dot: '#8F8B3A', bg: '#EEEDD8', fg: '#57541C', border: '#DCDAB3' } },
  { match: /avoine/i,       c: { dot: '#6F8FA0', bg: '#E5EDF1', fg: '#3C5664', border: '#CCDCE4' } },
  { match: /soja/i,         c: { dot: '#4F7A3A', bg: '#E5EEDD', fg: '#3A5C2A', border: '#CADDBC' } },
  { match: /tournesol/i,    c: { dot: '#D9741C', bg: '#FBE7D3', fg: '#874310', border: '#F2CDA6' } },
  { match: /colza/i,        c: { dot: '#A0A82A', bg: '#F1F3D2', fg: '#5C6214', border: '#DFE3A8' } },
  { match: /tourteau/i,     c: { dot: '#9C7B5B', bg: '#F1EAE2', fg: '#5E4630', border: '#E2D5C6' } },
]

export function couleurCereale(nomProduit?: string | null): CouleurCereale {
  if (!nomProduit) return NEUTRE
  // « Triticale » contient « blé » ? non, mais on teste dans l'ordre déclaré
  return PALETTE.find(p => p.match.test(nomProduit))?.c ?? NEUTRE
}

/** Libellé court pour les onglets (« Tourteau de soja 47,5 » → « T. soja 47,5 »). */
export function libelleCourtProduit(nom: string): string {
  return nom.replace(/^Tourteau de\s+/i, 'T. ').replace(/HightPro|HighPro/i, 'HighPro')
}
