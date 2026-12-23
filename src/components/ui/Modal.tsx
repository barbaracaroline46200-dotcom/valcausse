'use client'
import { useEffect } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ModalProps {
  title: string
  subtitle?: React.ReactNode
  onClose: () => void
  children: React.ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
}

const sizes = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
}

export default function Modal({ title, subtitle, onClose, children, size = 'md' }: ModalProps) {
  // Échap ferme la fenêtre
  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 bg-gray-900/45 z-50 flex items-start justify-center p-4 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn('bg-white rounded-2xl shadow-2xl w-full my-6 flex flex-col max-h-[calc(100vh-3rem)] overflow-hidden', sizes[size])}
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-gray-100 flex-shrink-0">
          <div className="min-w-0">
            <h2 className="font-bold text-gray-900 text-lg leading-snug">{title}</h2>
            {subtitle && <div className="text-[13px] text-gray-500 mt-0.5">{subtitle}</div>}
          </div>
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="p-1.5 -mr-1.5 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-gray-800 flex-shrink-0"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  )
}
