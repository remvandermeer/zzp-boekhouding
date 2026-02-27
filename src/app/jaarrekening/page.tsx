'use client'

import { useState, useEffect, useCallback } from 'react'
import { Download, Building2, Wallet, TrendingUp } from 'lucide-react'
import Button from '@/components/Button'
import { useInvoices, useExpenses } from '@/hooks/useSupabase'

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
  }).format(amount)
}

export default function JaarrekeningPage() {
  const { data: invoices, loading: loadingInvoices } = useInvoices()
  const { data: expenses, loading: loadingExpenses } = useExpenses()
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())

  const calculateBalanceData = useCallback(() => {
    const yearInvoices = invoices.filter(i => i.date.startsWith(selectedYear.toString()))
    const unpaidInvoices = yearInvoices.filter(i => !i.paid)
    const receivables = unpaidInvoices.reduce((sum: number, i: any) => sum + i.total, 0)

    const yearExpenses = expenses.filter(e => e.date.startsWith(selectedYear.toString()))
    const vatReceived = yearInvoices.reduce((sum: number, i: any) => sum + i.vatAmount, 0)
    const vatPaid = yearExpenses.reduce((sum: number, e: any) => sum + e.vatAmount, 0)
    const vatPayable = Math.max(0, vatReceived - vatPaid)

    const payables = yearExpenses.reduce((sum: number, e: any) => sum + e.total, 0) * 0.3

    return {
      bankBalance: 0,
      cashBalance: 0,
      inventory: 0,
      equipment: 0,
      depreciation: 0,
      receivables,
      payables,
      vatPayable,
      equity: 0,
    }
  }, [invoices, expenses, selectedYear])

  const [balanceData, setBalanceData] = useState(calculateBalanceData())

  useEffect(() => {
    setBalanceData(calculateBalanceData())
  }, [calculateBalanceData])

  if (loadingInvoices || loadingExpenses) {
    return <div className="text-center py-8">Laden...</div>
  }

  const years = [2026, 2025, 2024, 2023]

  const yearInvoices = invoices.filter(i => i.date.startsWith(selectedYear.toString()))
  const yearExpenses = expenses.filter(e => e.date.startsWith(selectedYear.toString()))

  const totalRevenue = yearInvoices.reduce((sum, i) => sum + i.amount, 0)
  const totalExpenses = yearExpenses.reduce((sum, e) => sum + e.amount, 0)
  const netProfit = totalRevenue - totalExpenses

  const currentAssets = balanceData.bankBalance + balanceData.cashBalance + balanceData.receivables + balanceData.inventory
  const fixedAssets = balanceData.equipment - balanceData.depreciation
  const totalAssets = currentAssets + fixedAssets

  const currentLiabilities = balanceData.payables + balanceData.vatPayable
  const totalEquity = balanceData.equity + netProfit
  const totalLiabilities = currentLiabilities + totalEquity

  const exportJaarrekening = () => {
    const lines = [
      [`JAARREKENING ${selectedYear}`],
      ['REMMAC'],
      [''],
      ['=== BALANS ==='],
      [''],
      ['ACTIVA'],
      ['Vlottende activa:'],
      ['  Bank', formatCurrency(balanceData.bankBalance)],
      ['  Kas', formatCurrency(balanceData.cashBalance)],
      ['  Debiteuren', formatCurrency(balanceData.receivables)],
      ['  Subtotaal vlottende activa', formatCurrency(currentAssets)],
      [''],
      ['Vaste activa:'],
      ['  Bedrijfsmiddelen', formatCurrency(balanceData.equipment)],
      ['  Afschrijvingen', `-${formatCurrency(balanceData.depreciation)}`],
      ['  Subtotaal vaste activa', formatCurrency(fixedAssets)],
      [''],
      ['TOTAAL ACTIVA', formatCurrency(totalAssets)],
      [''],
      ['PASSIVA'],
      ['Kortlopende schulden:'],
      ['  Crediteuren', formatCurrency(balanceData.payables)],
      ['  BTW af te dragen', formatCurrency(balanceData.vatPayable)],
      ['  Subtotaal kortlopende schulden', formatCurrency(currentLiabilities)],
      [''],
      ['Eigen vermogen:'],
      ['  Kapitaal', formatCurrency(balanceData.equity)],
      ['  Winst boekjaar', formatCurrency(netProfit)],
      ['  Totaal eigen vermogen', formatCurrency(totalEquity)],
      [''],
      ['TOTAAL PASSIVA', formatCurrency(totalLiabilities)],
      [''],
      ['=== WINST & VERLIESREKENING ==='],
      [''],
      ['Omzet', formatCurrency(totalRevenue)],
      ['Kosten', `-${formatCurrency(totalExpenses)}`],
      ['Netto resultaat', formatCurrency(netProfit)],
    ]

    const csv = lines.map(row => row.join(';')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `jaarrekening-${selectedYear}.csv`
    a.click()
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Jaarrekening</h1>
          <p className="text-gray-500 text-sm">Balans en resultatenrekening</p>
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
          <Button onClick={exportJaarrekening}>
            <Download size={18} className="inline mr-1" />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Building2 className="text-blue-600" size={20} />
            </div>
            <p className="text-sm text-gray-500">Totaal Activa</p>
          </div>
          <p className="text-2xl font-bold text-blue-600">{formatCurrency(totalAssets)}</p>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-green-100 rounded-lg">
              <Wallet className="text-green-600" size={20} />
            </div>
            <p className="text-sm text-gray-500">Eigen Vermogen</p>
          </div>
          <p className="text-2xl font-bold text-green-600">{formatCurrency(totalEquity)}</p>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-purple-100 rounded-lg">
              <TrendingUp className="text-purple-600" size={20} />
            </div>
            <p className="text-sm text-gray-500">Winst {selectedYear}</p>
          </div>
          <p className={`text-2xl font-bold ${netProfit >= 0 ? 'text-purple-600' : 'text-red-600'}`}>
            {formatCurrency(netProfit)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Activa */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 bg-blue-50 border-b border-blue-100">
            <h2 className="font-semibold text-lg text-blue-800">Activa</h2>
            <p className="text-sm text-blue-600">Bezittingen per 31 december {selectedYear}</p>
          </div>
          <div className="p-4">
            <div className="mb-4">
              <h3 className="font-medium text-gray-700 mb-2">Vlottende activa</h3>
              <table className="w-full ml-4">
                <tbody>
                  <tr className="border-b border-gray-100">
                    <td className="py-2 text-gray-600">Bank</td>
                    <td className="py-2 text-right">{formatCurrency(balanceData.bankBalance)}</td>
                  </tr>
                  <tr className="border-b border-gray-100">
                    <td className="py-2 text-gray-600">Kas</td>
                    <td className="py-2 text-right">{formatCurrency(balanceData.cashBalance)}</td>
                  </tr>
                  <tr className="border-b border-gray-200">
                    <td className="py-2 text-gray-600">Debiteuren (openstaand)</td>
                    <td className="py-2 text-right">{formatCurrency(balanceData.receivables)}</td>
                  </tr>
                  <tr className="bg-blue-50/50">
                    <td className="py-2 font-medium">Subtotaal</td>
                    <td className="py-2 text-right font-medium">{formatCurrency(currentAssets)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="mb-4">
              <h3 className="font-medium text-gray-700 mb-2">Vaste activa</h3>
              <table className="w-full ml-4">
                <tbody>
                  <tr className="border-b border-gray-100">
                    <td className="py-2 text-gray-600">Bedrijfsmiddelen</td>
                    <td className="py-2 text-right">{formatCurrency(balanceData.equipment)}</td>
                  </tr>
                  <tr className="border-b border-gray-200">
                    <td className="py-2 text-gray-600">Af: Afschrijvingen</td>
                    <td className="py-2 text-right text-red-600">-{formatCurrency(balanceData.depreciation)}</td>
                  </tr>
                  <tr className="bg-indigo-50/50">
                    <td className="py-2 font-medium">Subtotaal</td>
                    <td className="py-2 text-right font-medium">{formatCurrency(fixedAssets)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="border-t-2 border-blue-200 pt-3">
              <div className="flex justify-between items-center">
                <span className="font-bold text-blue-800 text-lg">TOTAAL ACTIVA</span>
                <span className="font-bold text-blue-800 text-lg">{formatCurrency(totalAssets)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Passiva */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 bg-green-50 border-b border-green-100">
            <h2 className="font-semibold text-lg text-green-800">Passiva</h2>
            <p className="text-sm text-green-600">Schulden en eigen vermogen per 31 december {selectedYear}</p>
          </div>
          <div className="p-4">
            <div className="mb-4">
              <h3 className="font-medium text-gray-700 mb-2">Kortlopende schulden</h3>
              <table className="w-full ml-4">
                <tbody>
                  <tr className="border-b border-gray-100">
                    <td className="py-2 text-gray-600">Crediteuren</td>
                    <td className="py-2 text-right">{formatCurrency(balanceData.payables)}</td>
                  </tr>
                  <tr className="border-b border-gray-200">
                    <td className="py-2 text-gray-600">BTW af te dragen</td>
                    <td className="py-2 text-right">{formatCurrency(balanceData.vatPayable)}</td>
                  </tr>
                  <tr className="bg-red-50/50">
                    <td className="py-2 font-medium">Subtotaal</td>
                    <td className="py-2 text-right font-medium">{formatCurrency(currentLiabilities)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="mb-4">
              <h3 className="font-medium text-gray-700 mb-2">Eigen vermogen</h3>
              <table className="w-full ml-4">
                <tbody>
                  <tr className="border-b border-gray-100">
                    <td className="py-2 text-gray-600">Kapitaal</td>
                    <td className="py-2 text-right">{formatCurrency(balanceData.equity)}</td>
                  </tr>
                  <tr className="border-b border-gray-200">
                    <td className="py-2 text-gray-600">Winst boekjaar {selectedYear}</td>
                    <td className={`py-2 text-right ${netProfit >= 0 ? '' : 'text-red-600'}`}>
                      {formatCurrency(netProfit)}
                    </td>
                  </tr>
                  <tr className="bg-green-50/50">
                    <td className="py-2 font-medium">Totaal eigen vermogen</td>
                    <td className="py-2 text-right font-medium">{formatCurrency(totalEquity)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="border-t-2 border-green-200 pt-3">
              <div className="flex justify-between items-center">
                <span className="font-bold text-green-800 text-lg">TOTAAL PASSIVA</span>
                <span className="font-bold text-green-800 text-lg">{formatCurrency(totalLiabilities)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Balance check */}
        <div className="lg:col-span-2">
          <div className={`rounded-xl p-4 ${Math.abs(totalAssets - totalLiabilities) < 1 ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`font-medium ${Math.abs(totalAssets - totalLiabilities) < 1 ? 'text-green-800' : 'text-red-800'}`}>
                  {Math.abs(totalAssets - totalLiabilities) < 1 ? '✓ Balans klopt' : '⚠ Balans klopt niet'}
                </p>
                <p className={`text-sm ${Math.abs(totalAssets - totalLiabilities) < 1 ? 'text-green-600' : 'text-red-600'}`}>
                  Activa: {formatCurrency(totalAssets)} | Passiva: {formatCurrency(totalLiabilities)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-xl p-4">
        <p className="text-yellow-800 font-medium">💡 Let op</p>
        <p className="text-yellow-700 text-sm">
          Dit is een vereenvoudigde jaarrekening. Voor officiële doeleinden (KvK, belasting) 
          raadpleeg een accountant.
        </p>
      </div>
    </div>
  )
}
