'use client'

import { useState } from 'react'
import { Download, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import Button from '@/components/Button'
import { useInvoices, useExpenses } from '@/hooks/useSupabase'
import { CATEGORIES } from '@/lib/types'

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
  }).format(amount)
}

export default function WinstVerliesPage() {
  const { data: invoices, loading: loadingInvoices } = useInvoices()
  const { data: expenses, loading: loadingExpenses } = useExpenses()
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())

  if (loadingInvoices || loadingExpenses) {
    return <div className="text-center py-8">Laden...</div>
  }

  const years = [2026, 2025, 2024, 2023]

  const yearInvoices = invoices.filter(i => i.date.startsWith(selectedYear.toString()))
  const yearExpenses = expenses.filter(e => e.date.startsWith(selectedYear.toString()))

  const totalRevenue = yearInvoices.reduce((sum, i) => sum + i.amount, 0)

  const expensesByCategory = CATEGORIES.map(cat => {
    const catExpenses = yearExpenses.filter(e => e.category === cat.value)
    const total = catExpenses.reduce((sum, e) => sum + e.amount, 0)
    return { ...cat, total, count: catExpenses.length }
  }).filter(c => c.total > 0).sort((a, b) => b.total - a.total)

  const totalExpenses = yearExpenses.reduce((sum, e) => sum + e.amount, 0)
  const grossProfit = totalRevenue - totalExpenses

  // Fiscale aftrekposten
  const zelfstandigenaftrek = 2470
  const mkbVrijstelling = Math.max(0, grossProfit - zelfstandigenaftrek) * 0.14
  const netProfit = grossProfit - zelfstandigenaftrek - mkbVrijstelling

  // BTW
  const vatReceived = yearInvoices.reduce((sum, i) => sum + i.vatAmount, 0)
  const vatPaid = yearExpenses.reduce((sum, e) => sum + e.vatAmount, 0)
  const netVat = vatReceived - vatPaid

  // Vorig jaar vergelijking
  const prevYearInvoices = invoices.filter(i => i.date.startsWith((selectedYear - 1).toString()))
  const prevYearExpenses = expenses.filter(e => e.date.startsWith((selectedYear - 1).toString()))
  const prevRevenue = prevYearInvoices.reduce((sum, i) => sum + i.amount, 0)
  const prevExpenses = prevYearExpenses.reduce((sum, e) => sum + e.amount, 0)
  const prevProfit = prevRevenue - prevExpenses

  const revenueGrowth = prevRevenue > 0 ? ((totalRevenue - prevRevenue) / prevRevenue) * 100 : 0
  const profitGrowth = prevProfit !== 0 ? ((grossProfit - prevProfit) / Math.abs(prevProfit)) * 100 : 0

  const exportCSV = () => {
    const lines = [
      [`WINST & VERLIESREKENING ${selectedYear}`],
      ['REMMAC'],
      [''],
      ['OMZET'],
      ['Facturen', formatCurrency(totalRevenue)],
      ['TOTAAL OMZET', formatCurrency(totalRevenue)],
      [''],
      ['KOSTEN'],
      ...expensesByCategory.map(c => [c.label, formatCurrency(c.total)]),
      ['TOTAAL KOSTEN', formatCurrency(totalExpenses)],
      [''],
      ['RESULTAAT'],
      ['Bruto winst', formatCurrency(grossProfit)],
      ['Zelfstandigenaftrek', `-${formatCurrency(zelfstandigenaftrek)}`],
      ['MKB-winstvrijstelling (14%)', `-${formatCurrency(mkbVrijstelling)}`],
      ['Netto winst (belastbaar)', formatCurrency(netProfit)],
      [''],
      ['BTW'],
      ['BTW ontvangen', formatCurrency(vatReceived)],
      ['BTW betaald', formatCurrency(vatPaid)],
      ['BTW af te dragen', formatCurrency(netVat)],
    ]

    const csv = lines.map(row => row.join(';')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `winst-verlies-${selectedYear}.csv`
    a.click()
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Winst & Verliesrekening</h1>
          <p className="text-gray-500 text-sm">Volledig financieel overzicht</p>
        </div>
        <div className="flex gap-3">
          <select
            value={selectedYear}
            onChange={e => setSelectedYear(parseInt(e.target.value))}
            className="border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
          >
            {years.map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
          <Button onClick={exportCSV}>
            <Download size={18} className="inline mr-1" />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <p className="text-sm text-gray-500 mb-1">Totale Omzet</p>
          <p className="text-2xl font-bold text-green-600">{formatCurrency(totalRevenue)}</p>
          {revenueGrowth !== 0 && (
            <div className={`flex items-center gap-1 text-sm mt-1 ${revenueGrowth > 0 ? 'text-green-600' : 'text-red-600'}`}>
              {revenueGrowth > 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
              {revenueGrowth > 0 ? '+' : ''}{revenueGrowth.toFixed(1)}% vs {selectedYear - 1}
            </div>
          )}
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <p className="text-sm text-gray-500 mb-1">Totale Kosten</p>
          <p className="text-2xl font-bold text-red-600">{formatCurrency(totalExpenses)}</p>
          <p className="text-sm text-gray-400 mt-1">{yearExpenses.length} uitgaven</p>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <p className="text-sm text-gray-500 mb-1">Bruto Winst</p>
          <p className={`text-2xl font-bold ${grossProfit >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
            {formatCurrency(grossProfit)}
          </p>
          {profitGrowth !== 0 && (
            <div className={`flex items-center gap-1 text-sm mt-1 ${profitGrowth > 0 ? 'text-green-600' : 'text-red-600'}`}>
              {profitGrowth > 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
              {profitGrowth > 0 ? '+' : ''}{profitGrowth.toFixed(1)}% vs {selectedYear - 1}
            </div>
          )}
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <p className="text-sm text-gray-500 mb-1">Netto Winst</p>
          <p className={`text-2xl font-bold ${netProfit >= 0 ? 'text-purple-600' : 'text-red-600'}`}>
            {formatCurrency(netProfit)}
          </p>
          <p className="text-sm text-gray-400 mt-1">Na aftrekposten</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Omzet */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 bg-green-50 border-b border-green-100">
            <h2 className="font-semibold text-lg text-green-800">Omzet</h2>
          </div>
          <div className="p-4">
            <table className="w-full">
              <tbody>
                <tr className="border-b border-gray-100">
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 bg-blue-500 rounded-full"></span>
                      Facturen
                    </div>
                  </td>
                  <td className="py-3 text-right font-medium">{formatCurrency(totalRevenue)}</td>
                </tr>
                <tr className="bg-green-50">
                  <td className="py-4 font-bold text-green-700">Totaal Omzet</td>
                  <td className="py-4 text-right font-bold text-green-700">{formatCurrency(totalRevenue)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Kosten */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 bg-red-50 border-b border-red-100">
            <h2 className="font-semibold text-lg text-red-800">Kosten</h2>
          </div>
          <div className="p-4">
            <table className="w-full">
              <tbody>
                {expensesByCategory.slice(0, 6).map(cat => (
                  <tr key={cat.value} className="border-b border-gray-100">
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 bg-red-400 rounded-full"></span>
                        {cat.label}
                      </div>
                      <span className="text-xs text-gray-400">{cat.count} items</span>
                    </td>
                    <td className="py-3 text-right font-medium">{formatCurrency(cat.total)}</td>
                  </tr>
                ))}
                {expensesByCategory.length > 6 && (
                  <tr className="border-b border-gray-100">
                    <td className="py-3 text-gray-500">Overige categorieën</td>
                    <td className="py-3 text-right font-medium">
                      {formatCurrency(expensesByCategory.slice(6).reduce((sum, c) => sum + c.total, 0))}
                    </td>
                  </tr>
                )}
                <tr className="bg-red-50">
                  <td className="py-4 font-bold text-red-700">Totaal Kosten</td>
                  <td className="py-4 text-right font-bold text-red-700">{formatCurrency(totalExpenses)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Resultaatberekening */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 bg-blue-50 border-b border-blue-100">
            <h2 className="font-semibold text-lg text-blue-800">Resultaatberekening</h2>
          </div>
          <div className="p-4">
            <table className="w-full">
              <tbody>
                <tr className="border-b border-gray-100">
                  <td className="py-3">Omzet</td>
                  <td className="py-3 text-right font-medium text-green-600">{formatCurrency(totalRevenue)}</td>
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="py-3">Kosten</td>
                  <td className="py-3 text-right font-medium text-red-600">-{formatCurrency(totalExpenses)}</td>
                </tr>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <td className="py-3 font-semibold">Bruto winst</td>
                  <td className={`py-3 text-right font-semibold ${grossProfit >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
                    {formatCurrency(grossProfit)}
                  </td>
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="py-3 text-gray-600">
                    <span className="flex items-center gap-1">
                      <Minus size={14} /> Zelfstandigenaftrek
                    </span>
                  </td>
                  <td className="py-3 text-right text-gray-600">-{formatCurrency(zelfstandigenaftrek)}</td>
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="py-3 text-gray-600">
                    <span className="flex items-center gap-1">
                      <Minus size={14} /> MKB-winstvrijstelling (14%)
                    </span>
                  </td>
                  <td className="py-3 text-right text-gray-600">-{formatCurrency(mkbVrijstelling)}</td>
                </tr>
                <tr className="bg-purple-50">
                  <td className="py-4 font-bold text-purple-700">Belastbaar inkomen</td>
                  <td className={`py-4 text-right font-bold ${netProfit >= 0 ? 'text-purple-700' : 'text-red-600'}`}>
                    {formatCurrency(netProfit)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* BTW Overzicht */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 bg-orange-50 border-b border-orange-100">
            <h2 className="font-semibold text-lg text-orange-800">BTW Overzicht</h2>
          </div>
          <div className="p-4">
            <table className="w-full">
              <tbody>
                <tr className="border-b border-gray-100">
                  <td className="py-3">BTW ontvangen</td>
                  <td className="py-3 text-right font-medium">{formatCurrency(vatReceived)}</td>
                </tr>
                <tr className="border-b border-gray-200">
                  <td className="py-3">BTW betaald op inkoop</td>
                  <td className="py-3 text-right font-medium text-green-600">-{formatCurrency(vatPaid)}</td>
                </tr>
                <tr className="bg-orange-50">
                  <td className="py-4 font-bold text-orange-700">BTW af te dragen</td>
                  <td className={`py-4 text-right font-bold ${netVat >= 0 ? 'text-orange-700' : 'text-green-600'}`}>
                    {formatCurrency(netVat)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
