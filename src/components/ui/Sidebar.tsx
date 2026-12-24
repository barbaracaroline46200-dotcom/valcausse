'use client'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, FileText, ShoppingCart, Truck, BookOpen, Search, LogOut, ShieldCheck, Eye, BarChart2, CalendarDays, FileWarning, Receipt, Archive, CreditCard, Printer, AlertTriangle, Warehouse
} from 'lucide-react'
import { useAdmin } from './AdminProvider'
import { cn } from '@/lib/utils'
import { useEffect, useState } from 'react'
import { useTheme } from './ThemeProvider'
import { MotifSaison } from './MotifSaison'
import { chargerDashboard } from '@/lib/dashboard-client'

export default function Sidebar() {
  const pathname = usePathname()
  const { isAdmin, role, logout } = useAdmin()
  const { saison } = useTheme()
  const [counts, setCounts] = useState({ livraisons: 0, cmr: 0, facturation: 0, rf: 0, prixADefinir: 0 })

  useEffect(() => {
    async function fetchCounts() {
      try {
        const d = await chargerDashboard()
        setCounts({
          livraisons: (d.livraisonsPlanifiees ?? []).length,
          cmr: (d.cmrEnAttente ?? []).length,
          facturation: (d.livraisonsAFacturer ?? []).length + (d.livraisonsAVerifierClient ?? []).length + (d.livraisonsAFacturerClient ?? []).length,
          rf: (d.rfManquants ?? []).length,
          prixADefinir: (d.contratsSansPrix ?? []).length,
        })
      } catch {}
    }
    fetchCounts()
  }, [pathname])

  function active(href: string) {
    return pathname === href || (href !== '/' && pathname.startsWith(href + '/'))
  }

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-white border-r border-line flex flex-col z-40">

      {/* Logo */}
      <div className="px-5 pt-5 pb-4">
        <Link href="/" className="flex items-center gap-2">
          <Image
            src="/logo.png"
            alt="Valcausse — Coopérative agricole"
            width={180}
            height={54}
            priority
            className="w-auto h-10 object-contain"
          />
          <MotifSaison saison={saison} className="text-accent flex-shrink-0" />
        </Link>
        <p className="text-xs mt-2 text-gray-500">Gestion des contrats céréales</p>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 pb-4 space-y-0.5 overflow-y-auto">

        {/* PILOTAGE (admin uniquement) */}
        {isAdmin && (
          <>
            <SectionLabel label="Pilotage" />
            <NavItem href="/"              label="Tableau de bord"   icon={<LayoutDashboard size={18} />} active={active('/')} />
            <NavItem href="/stats"         label="Statistiques"      icon={<BarChart2 size={18} />}       active={active('/stats')} />
            <NavItem href="/recherche"     label="Recherche globale" icon={<Search size={18} />}          active={active('/recherche')} />
          </>
        )}

        {/* CONTRATS */}
        <SectionLabel label="Contrats" />
        <NavItem href="/contrats"      label="Contrats achat"    icon={<FileText size={18} />}        active={active('/contrats')} badge={counts.prixADefinir > 0 ? counts.prixADefinir : undefined} urgent />
        <NavItem href="/ventes"        label="Contrats vente"    icon={<ShoppingCart size={18} />}    active={active('/ventes')} />
        <NavItem href="/archives"      label="Archives"          icon={<Archive size={18} />}         active={active('/archives')} />

        {/* LIVRAISONS */}
        <SectionLabel label="Livraisons" />
        {isAdmin && (
          <>
            <NavItem href="/livraisons"    label="À organiser"       icon={<Truck size={18} />}           active={active('/livraisons')} badge={counts.livraisons > 0 ? counts.livraisons : undefined} />
            <NavItem href="/cmr"           label="CMR en attente"    icon={<FileWarning size={18} />}     active={active('/cmr')}        badge={counts.cmr > 0 ? counts.cmr : undefined}               urgent />
          </>
        )}
        <NavItem href="/planning"      label="Planning"          icon={<LayoutDashboard size={18} />} active={active('/planning')} />
        {isAdmin && (
          <>
            <NavItem href="/rapport-transports" label="Rapport imprimable" icon={<Printer size={18} />} active={active('/rapport-transports')} />
            <NavItem href="/rapport-silo"       label="Rapport silo"       icon={<Warehouse size={18} />} active={active('/rapport-silo')} />
          </>
        )}

        {/* FACTURATION */}
        <SectionLabel label="Facturation" />
        {isAdmin && (
          <>
            <NavItem href="/facturation"   label="En attente"        icon={<CreditCard size={18} />}      active={active('/facturation')} badge={counts.facturation > 0 ? counts.facturation : undefined} />
            <NavItem href="/rf"            label="RF à récupérer"    icon={<FileWarning size={18} />}     active={active('/rf')}          badge={counts.rf > 0 ? counts.rf : undefined}                   urgent />
          </>
        )}
        <NavItem href="/controle-facturation" label="Contrôle facturation" icon={<AlertTriangle size={18} />} active={active('/controle-facturation')} />

        {/* TRANSPORT */}
        <SectionLabel label="Transport" />
        {isAdmin && (
          <NavItem href="/transporteurs/factures" label="Transport & Factures" icon={<Truck size={18} />}     active={active('/transporteurs/factures')} />
        )}
        <NavItem href="/tarifs-transport"       label="Tarifs transport"     icon={<CreditCard size={18} />} active={active('/tarifs-transport')} />

        {/* ADMINISTRATION (admin uniquement) */}
        {isAdmin && (
          <>
            <SectionLabel label="Administration" />
            <NavItem href="/agenda"       label="Agenda"        icon={<CalendarDays size={18} />} active={active('/agenda')} />
            <NavItem href="/referentiels" label="Référentiels"  icon={<BookOpen size={18} />}    active={active('/referentiels')} />
            <NavItem href="/attestations/capital-social" label="Attestation capital" icon={<Receipt size={18} />} active={active('/attestations/capital-social')} />
          </>
        )}
      </nav>

      {/* Statut connexion */}
      <div className="px-3 py-3 border-t border-gray-100 flex items-center gap-2">
        <div className="flex items-center gap-2 px-2 py-1.5 flex-1 min-w-0">
          {role === 'admin'
            ? <ShieldCheck size={15} className="text-accent flex-shrink-0" />
            : <Eye size={15} className="text-green-600 flex-shrink-0" />
          }
          <span className="text-xs font-semibold text-gray-700 truncate">
            {role === 'admin' ? 'Administrateur' : 'Visiteur (lecture seule)'}
          </span>
        </div>
        <button
          onClick={logout}
          title="Se déconnecter"
          aria-label="Se déconnecter"
          className="flex items-center justify-center w-8 h-8 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <LogOut size={15} />
        </button>
      </div>
    </aside>
  )
}

function SectionLabel({ label }: { label: string }) {
  return (
    <div className="pt-4 pb-1.5 px-3">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">{label}</p>
    </div>
  )
}

function NavItem({
  href, label, icon, active, badge, urgent,
}: {
  href: string
  label: string
  icon: React.ReactNode
  active: boolean
  badge?: number
  /** Pastille rouge : demande une action rapide. Sinon gris neutre. */
  urgent?: boolean
}) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex items-center gap-2.5 h-9 px-3 rounded-lg text-sm transition-colors',
        active ? 'bg-accent-soft text-accent font-semibold' : 'text-gray-700 hover:text-gray-900 hover:bg-gray-50'
      )}
    >
      <span className={cn('flex-shrink-0 [&>svg]:w-4 [&>svg]:h-4', active ? 'text-accent' : 'text-gray-500')}>
        {icon}
      </span>
      <span className="flex-1 leading-tight truncate">{label}</span>
      {badge !== undefined && (
        <span
          className={cn(
            'min-w-[22px] h-5 px-1.5 rounded-full text-xs font-semibold flex items-center justify-center flex-shrink-0 tabular-nums',
            urgent ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-700'
          )}
        >
          {badge}
        </span>
      )}
    </Link>
  )
}
