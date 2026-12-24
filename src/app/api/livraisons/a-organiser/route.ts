import { NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { fenetreAOrganiser, chargerLivraisonsAOrganiser } from '@/lib/livraisons-a-organiser'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

/** Données de la page « Livraisons à organiser » seules (bien plus léger que /api/dashboard). */
export async function GET() {
  const { moisFin, moisCourant, moisSuivant } = fenetreAOrganiser()
  const livraisonsPlanifiees = await chargerLivraisonsAOrganiser(getServiceClient(), moisFin)
  return NextResponse.json({ livraisonsPlanifiees, moisCourant, moisSuivant }, {
    headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate', 'Pragma': 'no-cache' },
  })
}
