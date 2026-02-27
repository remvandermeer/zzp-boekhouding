'use client'

import { useState } from 'react'
import { Download, FileText, AlertTriangle, Info } from 'lucide-react'
import Button from '@/components/Button'
import { useInvoices, useExpenses } from '@/hooks/useSupabase'

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
  }).format(amount)
}

function formatAmount(amount: number): string {
  return Math.round(amount).toString()
}

export default function BtwAangiftePage() {
  const { data: invoices, loading: loadingInvoices } = useInvoices()
  const { data: expenses, loading: loadingExpenses } = useExpenses()
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [selectedQuarter, setSelectedQuarter] = useState(Math.ceil((new Date().getMonth() + 1) / 3))

  if (loadingInvoices || loadingExpenses) {
    return <div className="text-center py-8">Laden...</div>
  }

  const years = [2026, 2025, 2024, 2023]
  const quarters = [
    { value: 1, label: 'Q1 (jan-mrt)', months: [0, 1, 2] },
    { value: 2, label: 'Q2 (apr-jun)', months: [3, 4, 5] },
    { value: 3, label: 'Q3 (jul-sep)', months: [6, 7, 8] },
    { value: 4, label: 'Q4 (okt-dec)', months: [9, 10, 11] },
  ]

  const currentQuarter = quarters.find(q => q.value === selectedQuarter)!
  
  const quarterInvoices = invoices.filter(i => {
    const date = new Date(i.date)
    return date.getFullYear() === selectedYear && currentQuarter.months.includes(date.getMonth())
  })

  const quarterExpenses = expenses.filter(e => {
    const date = new Date(e.date)
    return date.getFullYear() === selectedYear && currentQuarter.months.includes(date.getMonth())
  })

  // Rubriek 1a: Leveringen/diensten belast met hoog tarief (21%)
  const invoices21 = quarterInvoices.filter(i => i.vatRate === 21)
  const omzet21 = invoices21.reduce((sum, i) => sum + i.amount, 0)
  const btw21 = invoices21.reduce((sum, i) => sum + i.vatAmount, 0)

  // Rubriek 1b: Leveringen/diensten belast met laag tarief (9%)
  const invoices9 = quarterInvoices.filter(i => i.vatRate === 9)
  const omzet9 = invoices9.reduce((sum, i) => sum + i.amount, 0)
  const btw9 = invoices9.reduce((sum, i) => sum + i.vatAmount, 0)

  // Rubriek 1c: Leveringen/diensten belast met overige tarieven (0%)
  const invoices0 = quarterInvoices.filter(i => i.vatRate === 0)
  const omzet0 = invoices0.reduce((sum, i) => sum + i.amount, 0)

  // Rubriek 5a: Verschuldigde omzetbelasting (subtotaal)
  const totalVatDue = btw21 + btw9

  // Rubriek 5b: Voorbelasting
  const inputVat = quarterExpenses.reduce((sum, e) => sum + e.vatAmount, 0)

  // Rubriek 5c: Subtotaal
  const subtotal = totalVatDue - inputVat

  // Rubriek 5g: Totaal
  const totalToPay = subtotal

  const generateXML = () => {
    const periodStart = `${selectedYear}-${String(currentQuarter.months[0] + 1).padStart(2, '0')}-01`
    const lastMonth = currentQuarter.months[2] + 1
    const lastDay = new Date(selectedYear, lastMonth, 0).getDate()
    const periodEnd = `${selectedYear}-${String(lastMonth).padStart(2, '0')}-${lastDay}`

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<OB_Aangifte xmlns="http://www.belastingdienst.nl/OB_Aangifte/1.0">
  <Aangifte>
    <Periode>
      <DatumVan>${periodStart}</DatumVan>
      <DatumTot>${periodEnd}</DatumTot>
    </Periode>
    <OmzetBinnenland>
      <HoogTarief>
        <Omzet>${formatAmount(omzet21)}</Omzet>
        <Belasting>${formatAmount(btw21)}</Belasting>
      </HoogTarief>
      <LaagTarief>
        <Omzet>${formatAmount(omzet9)}</Omzet>
        <Belasting>${formatAmount(btw9)}</Belasting>
      </LaagTarief>
      <OverigeTarieven>
        <Omzet>${formatAmount(omzet0)}</Omzet>
      </OverigeTarieven>
    </OmzetBinnenland>
    <VerschuldigdeBTW>${formatAmount(totalVatDue)}</VerschuldigdeBTW>
    <Voorbelasting>${formatAmount(inputVat)}</Voorbelasting>
    <Subtotaal>${formatAmount(subtotal)}</Subtotaal>
    <TotaalTeBetalen>${formatAmount(Math.max(0, totalToPay))}</TotaalTeBetalen>
    <TotaalTeOntvangen>${formatAmount(Math.max(0, -totalToPay))}</TotaalTeOntvangen>
  </Aangifte>
</OB_Aangifte>`

    const blob = new Blob([xml], { type: 'application/xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `btw-aangifte-${selectedYear}-Q${selectedQuarter}.xml`
    a.click()
  }

  const exportCSV = () => {
    const lines = [
      [`BTW AANGIFTE ${selectedYear} Q${selectedQuarter}`],
      [''],
      ['RUBRIEK', 'OMSCHRIJVING', 'OMZET', 'BTW'],
      ['1a', 'Leveringen/diensten 21%', formatAmount(omzet21), formatAmount(btw21)],
      ['1b', 'Leveringen/diensten 9%', formatAmount(omzet9), formatAmount(btw9)],
      ['1c', 'Leveringen/diensten 0%', formatAmount(omzet0), '0'],
      [''],
      ['5a', 'Verschuldigde BTW', '', formatAmount(totalVatDue)],
      ['5b', 'Voorbelasting (aftrekbaar)', '', formatAmount(inputVat)],
      ['5c', 'Subtotaal', '', formatAmount(subtotal)],
      [''],
      ['5g', totalToPay >= 0 ? 'TE BETALEN' : 'TE ONTVANGEN', '', formatAmount(Math.abs(totalToPay))],
    ]

    const csv = lines.map(row => row.join(';')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `btw-aangifte-${selectedYear}-Q${selectedQuarter}.csv`
    a.click()
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">BTW Aangifte</h1>
          <p className="text-gray-500 text-sm">Exporteer je BTW aangifte voor de Belastingdienst</p>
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
          <select
            value={selectedQuarter}
            onChange={e => setSelectedQuarter(parseInt(e.target.value))}
            className="border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
          >
            {quarters.map(q => (
              <option key={q.value} value={q.value}>{q.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
        <div className="flex items-start gap-3">
          <Info className="text-blue-600 mt-0.5" size={20} />
          <div>
            <p className="text-blue-800 font-medium">BTW Aangifte Q{selectedQuarter} {selectedYear}</p>
            <p className="text-blue-600 text-sm">
              Periode: {currentQuarter.months[0] + 1}/{selectedYear} - {currentQuarter.months[2] + 1}/{selectedYear}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <p className="text-sm text-gray-500 mb-1">Verschuldigde BTW</p>
          <p className="text-2xl font-bold text-orange-600">{formatCurrency(totalVatDue)}</p>
          <p className="text-xs text-gray-400 mt-1">Rubriek 5a</p>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <p className="text-sm text-gray-500 mb-1">Voorbelasting (aftrek)</p>
          <p className="text-2xl font-bold text-green-600">{formatCurrency(inputVat)}</p>
          <p className="text-xs text-gray-400 mt-1">Rubriek 5b</p>
        </div>
        <div className={`rounded-xl p-5 shadow-sm border ${totalToPay >= 0 ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'}`}>
          <p className="text-sm text-gray-500 mb-1">{totalToPay >= 0 ? 'Te betalen' : 'Te ontvangen'}</p>
          <p className={`text-2xl font-bold ${totalToPay >= 0 ? 'text-red-600' : 'text-green-600'}`}>
            {formatCurrency(Math.abs(totalToPay))}
          </p>
          <p className="text-xs text-gray-400 mt-1">Rubriek 5g</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mb-6">
        <div className="p-4 bg-gray-50 border-b border-gray-100">
          <h2 className="font-semibold text-lg">Aangifte Details</h2>
        </div>
        <div className="p-4">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-2 text-gray-500 text-sm font-medium">Rubriek</th>
                <th className="text-left py-2 text-gray-500 text-sm font-medium">Omschrijving</th>
                <th className="text-right py-2 text-gray-500 text-sm font-medium">Omzet</th>
                <th className="text-right py-2 text-gray-500 text-sm font-medium">BTW</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-gray-100">
                <td className="py-3 text-gray-600">1a</td>
                <td className="py-3">Leveringen/diensten 21%</td>
                <td className="py-3 text-right">{formatCurrency(omzet21)}</td>
                <td className="py-3 text-right font-medium">{formatCurrency(btw21)}</td>
              </tr>
              <tr className="border-b border-gray-100">
                <td className="py-3 text-gray-600">1b</td>
                <td className="py-3">Leveringen/diensten 9%</td>
                <td className="py-3 text-right">{formatCurrency(omzet9)}</td>
                <td className="py-3 text-right font-medium">{formatCurrency(btw9)}</td>
              </tr>
              <tr className="border-b border-gray-100">
                <td className="py-3 text-gray-600">1c</td>
                <td className="py-3">Leveringen/diensten 0%</td>
                <td className="py-3 text-right">{formatCurrency(omzet0)}</td>
                <td className="py-3 text-right font-medium">€ 0</td>
              </tr>
              <tr className="border-b border-gray-200 bg-gray-50">
                <td className="py-3 font-medium">5a</td>
                <td className="py-3 font-medium">Verschuldigde BTW</td>
                <td className="py-3 text-right"></td>
                <td className="py-3 text-right font-bold text-orange-600">{formatCurrency(totalVatDue)}</td>
              </tr>
              <tr className="border-b border-gray-100">
                <td className="py-3 text-gray-600">5b</td>
                <td className="py-3">Voorbelasting</td>
                <td className="py-3 text-right"></td>
                <td className="py-3 text-right font-medium text-green-600">-{formatCurrency(inputVat)}</td>
              </tr>
              <tr className="border-b border-gray-100">
                <td className="py-3 text-gray-600">5c</td>
                <td className="py-3">Subtotaal</td>
                <td className="py-3 text-right"></td>
                <td className="py-3 text-right font-medium">{formatCurrency(subtotal)}</td>
              </tr>
              <tr className={`${totalToPay >= 0 ? 'bg-red-50' : 'bg-green-50'}`}>
                <td className="py-4 font-bold">5g</td>
                <td className="py-4 font-bold">{totalToPay >= 0 ? 'Te betalen' : 'Te ontvangen'}</td>
                <td className="py-4 text-right"></td>
                <td className={`py-4 text-right font-bold text-lg ${totalToPay >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {formatCurrency(Math.abs(totalToPay))}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mb-6">
        <div className="p-4 bg-gray-50 border-b border-gray-100">
          <h2 className="font-semibold text-lg">Brongegevens dit kwartaal</h2>
        </div>
        <div className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-600 mb-1">Facturen</p>
              <p className="text-xl font-bold text-blue-700">{quarterInvoices.length}</p>
              <p className="text-xs text-blue-500 mt-1">
                Omzet: {formatCurrency(quarterInvoices.reduce((sum, i) => sum + i.amount, 0))}
              </p>
            </div>
            <div className="p-4 bg-red-50 rounded-lg">
              <p className="text-sm text-red-600 mb-1">Uitgaven</p>
              <p className="text-xl font-bold text-red-700">{quarterExpenses.length}</p>
              <p className="text-xs text-red-500 mt-1">
                BTW aftrek: {formatCurrency(inputVat)}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-4">
        <Button onClick={generateXML} className="flex-1">
          <FileText size={18} className="inline mr-2" />
          Download XML (voor Belastingdienst)
        </Button>
        <Button onClick={exportCSV} variant="secondary" className="flex-1">
          <Download size={18} className="inline mr-2" />
          Download CSV
        </Button>
      </div>

      <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="text-yellow-600 mt-0.5" size={20} />
          <div>
            <p className="text-yellow-800 font-medium">Belangrijk</p>
            <p className="text-yellow-700 text-sm">
              Deze aangifte is een hulpmiddel. Controleer alle bedragen voordat je de aangifte 
              daadwerkelijk indient bij de Belastingdienst.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
