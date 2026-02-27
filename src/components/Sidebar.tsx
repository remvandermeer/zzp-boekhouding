'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, FileText, Receipt, Users, Clock, Settings, FileCheck, FolderKanban, Landmark, Car, Download, RefreshCw, CreditCard, LogOut, FolderOpen, FileSpreadsheet, TrendingUp, ClipboardList } from 'lucide-react'
import { useAuth } from '@/lib/auth'

const navGroups = [
  {
    label: 'Dagelijks',
    items: [
      { href: '/', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/inkomsten', label: 'Facturen', icon: FileText },
      { href: '/recurring', label: 'Terugkerend', icon: RefreshCw },
      { href: '/uitgaven', label: 'Uitgaven', icon: Receipt },
      { href: '/uren', label: 'Urenregistratie', icon: Clock },
      { href: '/bank', label: 'Bankimport', icon: CreditCard },
    ]
  },
  {
    label: 'Relaties',
    items: [
      { href: '/klanten', label: 'Klanten', icon: Users },
      { href: '/projecten', label: 'Projecten', icon: FolderKanban },
      { href: '/offertes', label: 'Offertes', icon: FileCheck },
    ]
  },
  {
    label: 'Zakelijk',
    items: [
      { href: '/kilometers', label: 'Kilometers', icon: Car },
      { href: '/auto', label: 'Zakelijke Auto', icon: Car },
      { href: '/documenten', label: 'Documenten', icon: FolderOpen },
    ]
  },
  {
    label: 'Rapportages',
    items: [
      { href: '/btw-aangifte', label: 'BTW Aangifte', icon: ClipboardList },
      { href: '/winst-verlies', label: 'Winst & Verlies', icon: TrendingUp },
      { href: '/jaarrekening', label: 'Jaarrekening', icon: FileSpreadsheet },
      { href: '/belasting', label: 'Belasting', icon: Landmark },
    ]
  },
  {
    label: 'Overig',
    items: [
      { href: '/export', label: 'Export & Backup', icon: Download },
      { href: '/instellingen', label: 'Instellingen', icon: Settings },
    ]
  },
]

export default function Sidebar() {
  const pathname = usePathname()
  const { user, signOut } = useAuth()

  return (
    <aside className="w-64 bg-white border-r border-gray-200 min-h-screen flex flex-col">
      <div className="p-6">
        <h1 className="text-xl font-bold text-blue-600">ZZP Boekhouding</h1>
      </div>
      <nav className="px-4 flex-1 overflow-y-auto">
        {navGroups.map((group) => (
          <div key={group.label} className="mb-4">
            <p className="px-4 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">
              {group.label}
            </p>
            {group.items.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-lg mb-0.5 transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <Icon size={18} />
                  <span className="font-medium text-sm">{item.label}</span>
                </Link>
              )
            })}
          </div>
        ))}
      </nav>
      {user && (
        <div className="p-4 border-t border-gray-200">
          <p className="text-xs text-gray-500 mb-2 truncate">{user.email}</p>
          <button
            onClick={() => signOut()}
            className="flex items-center gap-2 text-gray-600 hover:text-red-600 text-sm"
          >
            <LogOut size={16} />
            Uitloggen
          </button>
        </div>
      )}
    </aside>
  )
}
