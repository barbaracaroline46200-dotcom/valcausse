'use client'
import { Search, Bell, Truck, FileWarning, Receipt, AlertTriangle, X, ChevronDown, Check } from 'lucide-react'
import { useTheme } from './ThemeProvider'
import { MotifSaison } from './MotifSaison'
import { SAISONS, saisonDuMois } from '@/lib/theme'
import { useAdmin } from './AdminProvider'
import { useState, useEffect, useRef } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { chargerDashboard } from '@/lib/dashboard-client'

type AlertItem = { href: string; label: string; count: number; icon: React.ReactNode; color: string }

export default function Header() {
  const { role } = useAdmin()
  const [search, setSearch] = useState('')
  const router = useRouter()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [alerts, setAlerts] = useState<AlertItem[]>([])
  const [total, setTotal] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const profilRef = useRef<HTMLDivElement>(null)
  const [profilOpen, setProfilOpen] = useState(false)
  const { choix, setChoix } = useTheme()
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  // Fermer au clic extérieur
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
      if (profilRef.current && !profilRef.current.contains(e.target as Node)) setProfilOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Fermer en changeant de page
  useEffect(() => { setOpen(false); setProfilOpen(false) }, [pathname])

  // Charger les alertes depuis /api/dashboard
  useEffect(() => {
    async function load() {
      try {
        const d = await chargerDashboard()
        const livraisons  = (d.livraisonsPlanifiees ?? []).length
        const cmr         = (d.cmrEnAttente ?? []).length
        const facturation = (d.livraisonsAFacturer ?? []).length + (d.livraisonsAVerifierClient ?? []).length + (d.livraisonsAFacturerClient ?? []).length
        const rf          = (d.rfManquants ?? []).length
        const alerte      = (d.contratsAlerte ?? []).filter((c: any) => {
          const rel = (c.quantite_totale ?? 0) - (c.livraisons ?? []).filter((l: any) => l.type === 'realisee').reduce((s: number, l: any) => s + (l.quantite_reelle ?? 0), 0)
          return rel > 0
        }).length

        const items: AlertItem[] = [
          { href: '/livraisons',  label: 'Livraisons à organiser',  count: livraisons,  icon: <Truck size={15} />,        color: 'var(--accent)' },
          { href: '/cmr',         label: 'CMR en attente',          count: cmr,         icon: <FileWarning size={15} />,   color: '#A8281E' },
          { href: '/facturation', label: 'Facturation en attente',  count: facturation, icon: <Receipt size={15} />,       color: '#2D5B78' },
          { href: '/rf',          label: 'RF à récupérer',          count: rf,          icon: <FileWarning size={15} />,   color: '#A8281E' },
          { href: '/contrats',    label: 'Contrats en alerte',      count: alerte,      icon: <AlertTriangle size={15} />, color: '#A86F10' },
        ].filter(i => i.count > 0)

        setAlerts(items)
        setTotal(items.reduce((s, i) => s + i.count, 0))
      } catch {}
    }
    load()
    // Rafraîchir toutes les 2 minutes
    const interval = setInterval(load, 120_000)
    return () => clearInterval(interval)
  }, [pathname])

  // Pages qui supportent la recherche contextuelle (filtrage local)
  const PAGES_CONTEXTUELLES = ['/contrats', '/ventes', '/archives', '/livraisons', '/cmr', '/facturation', '/rf']
  const pageContextuelle = PAGES_CONTEXTUELLES.find(p => pathname === p || pathname.startsWith(p + '/'))

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    if (!search.trim()) return
    const dest = pageContextuelle
      ? `${pageContextuelle}?q=${encodeURIComponent(search.trim())}`
      : `/recherche?q=${encodeURIComponent(search.trim())}`
    router.push(dest)
    setSearch('')
  }

  // Placeholder selon la page
  const placeholder = pageContextuelle
    ? `Rechercher dans cette page…`
    : 'Rechercher un contrat, agriculteur, fournisseur…'

  const saisonAuto = SAISONS.find(x => x.id === saisonDuMois(now.getMonth()))!

  return (
    <header className="fixed top-0 left-64 right-0 h-[60px] z-30 flex items-center justify-between px-8 border-b border-line bg-white">
      {/* Recherche */}
      <form onSubmit={handleSearch} className="flex-1 max-w-lg">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={placeholder}
            aria-label="Recherche"
            className="input pl-9 pr-14 bg-gray-50 border-gray-200 focus:bg-white"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 hidden sm:flex items-center text-[11px] text-gray-500 font-medium border border-gray-300 rounded px-1.5 py-px bg-white pointer-events-none">
            ⌘K
          </span>
        </div>
      </form>

      <div className="flex items-center gap-2 ml-4">
        <span className="hidden md:block text-[13px] text-gray-500 tabular-nums mr-2 capitalize">
          {now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
          <span className="text-gray-400"> · </span>
          {now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
        </span>

        {/* Cloche (admin uniquement — pointe vers des pages hors périmètre visiteur) */}
        {role === 'admin' && (
        <div className="relative" ref={ref}>
          <button
            onClick={() => setOpen(o => !o)}
            aria-label={`Alertes${total > 0 ? ` (${total})` : ''}`}
            aria-expanded={open}
            className="relative w-9 h-9 flex items-center justify-center rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <Bell size={16} />
            {total > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center px-1 tabular-nums ring-2 ring-white">
                {total > 99 ? '99+' : total}
              </span>
            )}
          </button>

          {open && (
            <div className="absolute right-0 top-11 w-80 rounded-xl shadow-xl border border-gray-200 bg-white overflow-hidden z-50">
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                <span className="text-sm font-semibold text-gray-900">Alertes en cours</span>
                <button onClick={() => setOpen(false)} aria-label="Fermer" className="text-gray-500 hover:text-gray-800">
                  <X size={14} />
                </button>
              </div>
              {alerts.length === 0 ? (
                <div className="px-4 py-6 text-center text-sm text-gray-500">Tout est à jour</div>
              ) : (
                <div className="py-1">
                  {alerts.map(item => (
                    <Link key={item.href} href={item.href} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 transition-colors">
                      <span className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 bg-gray-100" style={{ color: item.color }}>
                        {item.icon}
                      </span>
                      <span className="flex-1 text-sm text-gray-700">{item.label}</span>
                      <span className="min-w-[24px] h-5 px-1.5 rounded-full bg-gray-100 text-gray-800 text-xs font-semibold flex items-center justify-center tabular-nums">
                        {item.count}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
              <div className="px-4 py-2 border-t border-gray-100 text-xs text-gray-500 text-center">Mis à jour à chaque navigation</div>
            </div>
          )}
        </div>
        )}

        {/* Profil + choix du thème de saison */}
        <div className="relative" ref={profilRef}>
          <button
            onClick={() => setProfilOpen(o => !o)}
            aria-expanded={profilOpen}
            aria-haspopup="menu"
            className="flex items-center gap-2.5 h-10 pl-1 pr-2 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <span className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-accent text-white text-xs font-bold">VC</span>
            <span className="hidden sm:block text-left">
              <span className="block text-[13px] font-semibold text-gray-900 leading-tight">Coopérative Valcausse</span>
              <span className="block text-xs leading-tight text-gray-500">{role === 'admin' ? 'Administrateur' : 'Visiteur'}</span>
            </span>
            <ChevronDown size={14} className="text-gray-500" />
          </button>

          {profilOpen && (
            <div role="menu" className="absolute right-0 top-12 w-72 rounded-xl shadow-xl border border-gray-200 bg-white z-50 p-2">
              <p className="px-2.5 pt-1.5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Thème de saison</p>
              <button
                role="menuitemradio"
                aria-checked={choix === 'auto'}
                onClick={() => setChoix('auto')}
                className="w-full flex items-center gap-2.5 px-2.5 h-10 rounded-lg hover:bg-gray-50 text-left"
              >
                <MotifSaison saison={saisonAuto.id} className="text-gray-500" />
                <span className="flex-1">
                  <span className="block text-sm text-gray-900">Suivre le calendrier</span>
                  <span className="block text-xs text-gray-500">en ce moment : {saisonAuto.label.toLowerCase()}</span>
                </span>
                {choix === 'auto' && <Check size={15} className="text-accent" />}
              </button>
              <div className="h-px bg-gray-100 my-1" />
              {SAISONS.map(x => (
                <button
                  key={x.id}
                  role="menuitemradio"
                  aria-checked={choix === x.id}
                  onClick={() => setChoix(x.id)}
                  className="w-full flex items-center gap-2.5 px-2.5 h-9 rounded-lg hover:bg-gray-50 text-left"
                >
                  <span data-theme={x.id} className="w-5 h-5 rounded-full bg-accent flex items-center justify-center text-white">
                    <MotifSaison saison={x.id} size={12} />
                  </span>
                  <span className="flex-1 text-sm text-gray-900">{x.label}</span>
                  <span className="text-xs text-gray-500">{x.periode}</span>
                  {choix === x.id && <Check size={15} className="text-accent" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
