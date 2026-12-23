import type { Metadata } from 'next'
import './globals.css'
import Sidebar from '@/components/ui/Sidebar'
import Header from '@/components/ui/Header'
import AdminProvider from '@/components/ui/AdminProvider'
import AuthGate from '@/components/ui/AuthGate'
import ThemeProvider from '@/components/ui/ThemeProvider'
import { THEME_INIT_SCRIPT } from '@/lib/theme'

export const metadata: Metadata = {
  title: 'Valcausse — Gestion des contrats céréales',
  description: 'Application de gestion des contrats d\'achat et de vente de céréales pour la coopérative Valcausse',
  icons: { icon: '/logo.png' },
  themeColor: 'var(--accent)',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" data-theme="automne" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-cream">
        <ThemeProvider>
        <AdminProvider>
          <AuthGate>
            <div className="flex min-h-screen">
              <Sidebar />
              <div className="flex-1 ml-64 flex flex-col min-h-screen min-w-0">
                <Header />
                <main className="flex-1 px-8 pb-10 pt-[88px] max-w-full overflow-x-hidden min-w-0">
                  {children}
                </main>
              </div>
            </div>
          </AuthGate>
        </AdminProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
