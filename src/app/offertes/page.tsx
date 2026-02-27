'use client'

import { useState } from 'react'
import { Plus, Trash2, FileText, Copy } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'
import { format } from 'date-fns'
import { nl } from 'date-fns/locale'
import Button from '@/components/Button'
import Modal from '@/components/Modal'
import { Quote, InvoiceLine, VAT_RATES } from '@/lib/types'
import { useQuotes, useClients, useInvoices, useSettings } from '@/hooks/useSupabase'

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
  }).format(amount)
}

export default function OffertesPage() {
  const { data: quotes, loading: loadingQuotes, save: saveQuote, remove: deleteQuote } = useQuotes()
  const { data: clients } = useClients()
  const { data: invoices, save: saveInvoice } = useInvoices()
  const { settings } = useSettings()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingQuote, setEditingQuote] = useState<Quote | null>(null)

  const [formData, setFormData] = useState({
    clientId: '',
    subject: '',
    validDays: 30,
    date: format(new Date(), 'yyyy-MM-dd'),
  })

  const [lines, setLines] = useState<InvoiceLine[]>([
    { description: '', quantity: 1, unitPrice: 0, vatRate: 21, total: 0 }
  ])

  if (loadingQuotes) {
    return <div className="text-center py-8">Laden...</div>
  }

  const resetForm = () => {
    setFormData({
      clientId: '',
      subject: '',
      validDays: 30,
      date: format(new Date(), 'yyyy-MM-dd'),
    })
    setLines([{ description: '', quantity: 1, unitPrice: 0, vatRate: 21, total: 0 }])
    setEditingQuote(null)
  }

  const openModal = (quote?: Quote) => {
    if (quote) {
      setEditingQuote(quote)
      setFormData({
        clientId: quote.clientId,
        subject: quote.subject,
        validDays: 30,
        date: quote.date,
      })
      setLines(quote.lines.length > 0 ? quote.lines : [{ description: '', quantity: 1, unitPrice: 0, vatRate: 21, total: 0 }])
    } else {
      resetForm()
    }
    setIsModalOpen(true)
  }

  const updateLine = (index: number, field: keyof InvoiceLine, value: string | number) => {
    const newLines = [...lines]
    newLines[index] = { ...newLines[index], [field]: value }
    newLines[index].total = newLines[index].quantity * newLines[index].unitPrice
    setLines(newLines)
  }

  const addLine = () => {
    setLines([...lines, { description: '', quantity: 1, unitPrice: 0, vatRate: 21, total: 0 }])
  }

  const removeLine = (index: number) => {
    if (lines.length > 1) {
      setLines(lines.filter((_, i) => i !== index))
    }
  }

  const calculateTotals = () => {
    const amount = lines.reduce((sum, line) => sum + line.total, 0)
    const vatAmount = lines.reduce((sum, line) => sum + (line.total * line.vatRate / 100), 0)
    return { amount, vatAmount, total: amount + vatAmount }
  }

  const getNextQuoteNumber = () => {
    const year = new Date().getFullYear().toString().slice(-2)
    const count = quotes.filter(q => q.date.startsWith(new Date().getFullYear().toString())).length + 1
    return `OFF-${year}-${String(count).padStart(3, '0')}`
  }

  const getNextInvoiceNumber = () => {
    const year = new Date().getFullYear().toString().slice(-2)
    const count = invoices.filter(i => i.date.startsWith(new Date().getFullYear().toString())).length + 1
    return `${String(count).padStart(2, '0')}-${year}`
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const client = clients.find(c => c.id === formData.clientId)
    const totals = calculateTotals()
    const validUntil = new Date(formData.date)
    validUntil.setDate(validUntil.getDate() + formData.validDays)

    const quote: Quote = {
      id: editingQuote?.id || uuidv4(),
      number: editingQuote?.number || getNextQuoteNumber(),
      clientId: formData.clientId,
      client: client?.name || '',
      subject: formData.subject,
      lines: lines.filter(l => l.description),
      amount: totals.amount,
      vatAmount: totals.vatAmount,
      total: totals.total,
      date: formData.date,
      validUntil: format(validUntil, 'yyyy-MM-dd'),
      status: editingQuote?.status || 'draft',
      convertedToInvoiceId: editingQuote?.convertedToInvoiceId,
    }

    await saveQuote(quote)
    setIsModalOpen(false)
    resetForm()
  }

  const handleDelete = async (id: string) => {
    if (confirm('Weet je zeker dat je deze offerte wilt verwijderen?')) {
      await deleteQuote(id)
    }
  }

  const updateStatus = async (quote: Quote, status: Quote['status']) => {
    const updated = { ...quote, status }
    await saveQuote(updated)
  }

  const convertToInvoice = async (quote: Quote) => {
    if (confirm('Wil je deze offerte omzetten naar een factuur?')) {
      const dueDate = new Date()
      dueDate.setDate(dueDate.getDate() + (settings?.paymentTermDays || 14))

      const invoice = {
        id: uuidv4(),
        number: getNextInvoiceNumber(),
        clientId: quote.clientId,
        client: quote.client,
        subject: quote.subject,
        description: quote.lines.map(l => l.description).join(', '),
        amount: quote.amount,
        vatRate: 21,
        vatAmount: quote.vatAmount,
        total: quote.total,
        date: format(new Date(), 'yyyy-MM-dd'),
        dueDate: format(dueDate, 'yyyy-MM-dd'),
        paid: false,
        lines: quote.lines,
      }

      await saveInvoice(invoice)
      
      const updatedQuote = { ...quote, status: 'accepted' as const, convertedToInvoiceId: invoice.id }
      await saveQuote(updatedQuote)
      alert(`Factuur ${invoice.number} aangemaakt!`)
    }
  }

  const statusColors = {
    'draft': 'bg-gray-100 text-gray-700',
    'sent': 'bg-blue-100 text-blue-700',
    'accepted': 'bg-green-100 text-green-700',
    'rejected': 'bg-red-100 text-red-700',
  }

  const statusLabels = {
    'draft': 'Concept',
    'sent': 'Verzonden',
    'accepted': 'Geaccepteerd',
    'rejected': 'Afgewezen',
  }

  const sortedQuotes = [...quotes].sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  )

  const totals = calculateTotals()

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Offertes</h1>
        <Button onClick={() => openModal()}>
          <Plus size={18} className="inline mr-1" />
          Nieuwe offerte
        </Button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="text-left p-4 font-medium text-gray-600">Nummer</th>
              <th className="text-left p-4 font-medium text-gray-600">Klant</th>
              <th className="text-left p-4 font-medium text-gray-600">Betreft</th>
              <th className="text-left p-4 font-medium text-gray-600">Datum</th>
              <th className="text-left p-4 font-medium text-gray-600">Geldig tot</th>
              <th className="text-right p-4 font-medium text-gray-600">Totaal</th>
              <th className="text-center p-4 font-medium text-gray-600">Status</th>
              <th className="text-right p-4 font-medium text-gray-600">Acties</th>
            </tr>
          </thead>
          <tbody>
            {sortedQuotes.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-gray-500">
                  Nog geen offertes. Klik op &quot;Nieuwe offerte&quot; om te beginnen.
                </td>
              </tr>
            ) : (
              sortedQuotes.map(quote => (
                <tr 
                  key={quote.id} 
                  className="border-b border-gray-50 hover:bg-gray-50 cursor-pointer"
                  onClick={() => openModal(quote)}
                >
                  <td className="p-4 font-mono text-sm">{quote.number}</td>
                  <td className="p-4">{quote.client}</td>
                  <td className="p-4 text-gray-600 max-w-xs truncate">{quote.subject}</td>
                  <td className="p-4 text-gray-600">
                    {format(new Date(quote.date), 'd MMM yyyy', { locale: nl })}
                  </td>
                  <td className="p-4 text-gray-600">
                    {format(new Date(quote.validUntil), 'd MMM yyyy', { locale: nl })}
                  </td>
                  <td className="p-4 text-right font-medium">{formatCurrency(quote.total)}</td>
                  <td className="p-4 text-center" onClick={e => e.stopPropagation()}>
                    <select
                      value={quote.status}
                      onChange={e => updateStatus(quote, e.target.value as Quote['status'])}
                      className={`px-2 py-1 rounded-full text-xs font-medium border-0 cursor-pointer ${statusColors[quote.status]}`}
                    >
                      <option value="draft">Concept</option>
                      <option value="sent">Verzonden</option>
                      <option value="accepted">Geaccepteerd</option>
                      <option value="rejected">Afgewezen</option>
                    </select>
                  </td>
                  <td className="p-4 text-right" onClick={e => e.stopPropagation()}>
                    {quote.status !== 'accepted' && (
                      <button
                        onClick={() => convertToInvoice(quote)}
                        className="p-2 text-green-600 hover:bg-green-50 rounded"
                        title="Omzetten naar factuur"
                      >
                        <FileText size={18} />
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(quote.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); resetForm(); }}
        title={editingQuote ? 'Offerte bewerken' : 'Nieuwe offerte'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Klant *
              </label>
              <select
                required
                value={formData.clientId}
                onChange={e => setFormData({ ...formData, clientId: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Selecteer klant...</option>
                {clients.map(client => (
                  <option key={client.id} value={client.id}>{client.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Datum
              </label>
              <input
                type="date"
                value={formData.date}
                onChange={e => setFormData({ ...formData, date: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Betreft *
            </label>
            <input
              type="text"
              required
              value={formData.subject}
              onChange={e => setFormData({ ...formData, subject: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="bijv. Website ontwikkeling"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Regels
            </label>
            <div className="space-y-2">
              {lines.map((line, index) => (
                <div key={index} className="flex gap-2 items-start">
                  <input
                    type="text"
                    placeholder="Omschrijving"
                    value={line.description}
                    onChange={e => updateLine(index, 'description', e.target.value)}
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <input
                    type="number"
                    placeholder="Aantal"
                    min="1"
                    value={line.quantity}
                    onChange={e => updateLine(index, 'quantity', parseFloat(e.target.value) || 0)}
                    className="w-20 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <input
                    type="number"
                    placeholder="Prijs"
                    step="0.01"
                    min="0"
                    value={line.unitPrice || ''}
                    onChange={e => updateLine(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                    className="w-24 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <select
                    value={line.vatRate}
                    onChange={e => updateLine(index, 'vatRate', parseInt(e.target.value))}
                    className="w-20 border border-gray-300 rounded-lg px-2 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {VAT_RATES.map(rate => (
                      <option key={rate} value={rate}>{rate}%</option>
                    ))}
                  </select>
                  <span className="w-24 py-2 text-right text-sm font-medium">
                    {formatCurrency(line.total)}
                  </span>
                  {lines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeLine(index)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={addLine}
              className="mt-2 text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              + Regel toevoegen
            </button>
          </div>

          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex justify-between text-sm mb-1">
              <span>Subtotaal</span>
              <span>{formatCurrency(totals.amount)}</span>
            </div>
            <div className="flex justify-between text-sm mb-1">
              <span>BTW</span>
              <span>{formatCurrency(totals.vatAmount)}</span>
            </div>
            <div className="flex justify-between font-bold text-lg border-t border-gray-200 pt-2 mt-2">
              <span>Totaal</span>
              <span>{formatCurrency(totals.total)}</span>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="submit" className="flex-1">
              {editingQuote ? 'Opslaan' : 'Toevoegen'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => { setIsModalOpen(false); resetForm(); }}
            >
              Annuleren
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
