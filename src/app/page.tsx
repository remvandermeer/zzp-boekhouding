'use client'

import Card from '@/components/Card'
import { useInvoices, useExpenses, useTaxAssessments, useMileageEntries, useLeaseContracts } from '@/hooks/useSupabase'
import { format } from 'date-fns'
import { nl } from 'date-fns/locale'
import { Car } from 'lucide-react'
import Link from 'next/link'

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
  }).format(amount)
}

function getCurrentQuarter(): string {
  const now = new Date()
  const quarter = Math.floor(now.getMonth() / 3) + 1
  return `Q${quarter} ${now.getFullYear()}`
}

export default function Dashboard() {
  const { data: invoices, loading: loadingInvoices } = useInvoices()
  const { data: expenses } = useExpenses()
  const { data: taxAssessments } = useTaxAssessments()
  const { data: mileageEntries } = useMileageEntries()
  const { data: leaseContracts } = useLeaseContracts()

  const openTax = taxAssessments.filter(t => t.status !== 'paid').reduce((sum, t) => sum + (t.totalAmount - t.paidAmount), 0)
  const yearMileage = mileageEntries.filter(m => m.date.startsWith(new Date().getFullYear().toString()))
  const totalKm = yearMileage.reduce((sum, m) => sum + m.kilometers, 0)

  // Lease & bijtelling berekening
  const activeContracts = leaseContracts.filter(c => c.active)
  const totalMonthlyLease = activeContracts.reduce((sum, c) => sum + c.monthlyAmount * (1 + c.vatRate / 100), 0)
  const calculateBijtelling = (catalogValue: number, isElectric: boolean) => {
    if (!catalogValue) return 0
    if (isElectric) {
      return Math.min(catalogValue, 30000) * 0.16 + Math.max(0, catalogValue - 30000) * 0.22
    }
    return catalogValue * 0.22
  }
  const totalBijtellingYear = activeContracts.reduce((sum, c) => {
    return sum + (c.catalogValue ? calculateBijtelling(c.catalogValue, c.isElectric) : 0)
  }, 0)

  const currentYear = new Date().getFullYear()
  const yearInvoices = invoices.filter(i => i.date.startsWith(currentYear.toString()))
  const yearExpenses = expenses.filter(e => e.date.startsWith(currentYear.toString()))

  const totalIncome = yearInvoices.reduce((sum, i) => sum + i.amount, 0)
  const totalExpenses = yearExpenses.reduce((sum, e) => sum + e.amount, 0)
  const profit = totalIncome - totalExpenses

  const vatReceived = yearInvoices.reduce((sum, i) => sum + i.vatAmount, 0)
  const vatPaid = yearExpenses.reduce((sum, e) => sum + e.vatAmount, 0)
  const vatDue = vatReceived - vatPaid

  const unpaidInvoices = invoices.filter(i => !i.paid)

  if (loadingInvoices) {
    return <div className="text-center py-8">Laden...</div>
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card 
          title="Omzet dit jaar" 
          value={formatCurrency(totalIncome)} 
          color="green"
        />
        <Card 
          title="Uitgaven dit jaar" 
          value={formatCurrency(totalExpenses)} 
          color="red"
        />
        <Card 
          title="Winst dit jaar" 
          value={formatCurrency(profit)} 
          color={profit >= 0 ? 'blue' : 'red'}
        />
        <Card 
          title="BTW verschuldigd" 
          value={formatCurrency(vatDue)} 
          subtitle={getCurrentQuarter()}
          color="orange"
        />
      </div>

      {/* Maandelijkse omzet grafiek */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 mb-6">
        <h2 className="text-lg font-semibold mb-4">Omzet per maand {currentYear}</h2>
        <div className="flex items-end gap-2 h-40">
          {Array.from({ length: 12 }, (_, i) => {
            const monthInvoices = yearInvoices.filter(inv => new Date(inv.date).getMonth() === i)
            const monthTotal = monthInvoices.reduce((sum, inv) => sum + inv.amount, 0)
            const maxMonth = Math.max(...Array.from({ length: 12 }, (_, j) => 
              yearInvoices.filter(inv => new Date(inv.date).getMonth() === j).reduce((sum, inv) => sum + inv.amount, 0)
            ), 1)
            const height = (monthTotal / maxMonth) * 100
            const monthNames = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
            return (
              <div key={i} className="flex-1 flex flex-col items-center">
                <div 
                  className="w-full bg-blue-500 rounded-t transition-all hover:bg-blue-600"
                  style={{ height: `${Math.max(height, 2)}%` }}
                  title={`${monthNames[i]}: ${formatCurrency(monthTotal)}`}
                />
                <span className="text-xs text-gray-500 mt-1">{monthNames[i]}</span>
              </div>
            )
          })}
        </div>
      </div>

      {openTax > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-800 font-medium">Openstaande belasting</p>
              <p className="text-red-600 text-sm">Nog te betalen aan de Belastingdienst</p>
            </div>
            <div className="text-2xl font-bold text-red-700">{formatCurrency(openTax)}</div>
          </div>
        </div>
      )}

      {activeContracts.length > 0 && (
        <Link href="/auto" className="block mb-6">
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 hover:bg-blue-100 transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Car className="text-blue-600" size={24} />
                </div>
                <div>
                  <p className="text-blue-800 font-medium">Zakelijke Auto</p>
                  <p className="text-blue-600 text-sm">
                    {activeContracts.length} contract{activeContracts.length > 1 ? 'en' : ''} actief
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-blue-700">{formatCurrency(totalMonthlyLease)}/mnd</p>
                {totalBijtellingYear > 0 && (
                  <p className="text-sm text-red-600">Bijtelling: {formatCurrency(totalBijtellingYear)}/jaar</p>
                )}
              </div>
            </div>
          </div>
        </Link>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold mb-4">Openstaande facturen</h2>
          {unpaidInvoices.length === 0 ? (
            <p className="text-gray-500">Geen openstaande facturen</p>
          ) : (
            <div className="space-y-3">
              {unpaidInvoices.slice(0, 5).map(invoice => (
                <div key={invoice.id} className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0">
                  <div>
                    <p className="font-medium">{invoice.client}</p>
                    <p className="text-sm text-gray-500">{invoice.number}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{formatCurrency(invoice.total)}</p>
                    <p className="text-sm text-gray-500">
                      {format(new Date(invoice.date), 'd MMM yyyy', { locale: nl })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold mb-4">Recente uitgaven</h2>
          {yearExpenses.length === 0 ? (
            <p className="text-gray-500">Geen uitgaven dit jaar</p>
          ) : (
            <div className="space-y-3">
              {yearExpenses.slice(-5).reverse().map(expense => (
                <div key={expense.id} className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0">
                  <div>
                    <p className="font-medium">{expense.description}</p>
                    <p className="text-sm text-gray-500">{expense.category}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-red-600">-{formatCurrency(expense.total)}</p>
                    <p className="text-sm text-gray-500">
                      {format(new Date(expense.date), 'd MMM yyyy', { locale: nl })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
