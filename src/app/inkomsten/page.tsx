'use client'

import { useState } from 'react'
import { Plus, Trash2, FileDown, Mail } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'
import { format } from 'date-fns'
import { nl } from 'date-fns/locale'
import Button from '@/components/Button'
import Modal from '@/components/Modal'
import { Invoice, VAT_RATES, InvoiceLine } from '@/lib/types'
import { useInvoices, useClients, useSettings, getClientById } from '@/hooks/useSupabase'
import { generateInvoicePDF } from '@/lib/pdf'

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
  }).format(amount)
}

export default function InkomstenPage() {
  const { data: invoices, loading: loadingInvoices, save: saveInvoice, remove: deleteInvoice } = useInvoices()
  const { data: clients } = useClients()
  const { settings } = useSettings()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null)

  const [formData, setFormData] = useState({
    clientId: '',
    client: '',
    subject: '',
    date: format(new Date(), 'yyyy-MM-dd'),
  })

  const [lines, setLines] = useState<InvoiceLine[]>([
    { description: '', quantity: 1, unitPrice: 0, vatRate: 21, total: 0 }
  ])

  const resetForm = () => {
    setFormData({
      clientId: '',
      client: '',
      subject: '',
      date: format(new Date(), 'yyyy-MM-dd'),
    })
    setLines([{ description: '', quantity: 1, unitPrice: 0, vatRate: 21, total: 0 }])
    setEditingInvoice(null)
  }

  const openModal = (invoice?: Invoice) => {
    if (invoice) {
      setEditingInvoice(invoice)
      setFormData({
        clientId: invoice.clientId || '',
        client: invoice.client,
        subject: invoice.subject || '',
        date: invoice.date,
      })
      setLines(invoice.lines?.length > 0 ? invoice.lines : [
        { description: invoice.description, quantity: 1, unitPrice: invoice.amount, vatRate: invoice.vatRate, total: invoice.amount }
      ])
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const totals = calculateTotals()
    const avgVatRate = lines.length > 0 ? lines[0].vatRate : 21

    const invoiceDate = formData.date || format(new Date(), 'yyyy-MM-dd')
    const dueDate = new Date(invoiceDate)
    dueDate.setDate(dueDate.getDate() + (settings?.paymentTermDays || 14))

    const client = clients.find(c => c.id === formData.clientId)
    const clientCode = client?.name?.substring(0, 3).toUpperCase() || 'XXX'
    const year = new Date(invoiceDate).getFullYear().toString().slice(-2)
    const invoiceCount = invoices.filter((i: Invoice) => i.date.startsWith(new Date(invoiceDate).getFullYear().toString())).length + 1

    const invoice: Invoice = {
      id: editingInvoice?.id || uuidv4(),
      number: editingInvoice?.number || `${String(invoiceCount).padStart(2, '0')}-${year} ${clientCode}`,
      clientId: formData.clientId,
      client: formData.client,
      subject: formData.subject,
      description: lines.map(l => l.description).filter(Boolean).join(', '),
      amount: totals.amount,
      vatRate: avgVatRate,
      vatAmount: totals.vatAmount,
      total: totals.total,
      date: invoiceDate,
      dueDate: format(dueDate, 'yyyy-MM-dd'),
      paid: editingInvoice?.paid || false,
      lines: lines.filter(l => l.description),
    }

    await saveInvoice(invoice)
    setIsModalOpen(false)
    resetForm()
  }

  const handleDelete = async (id: string) => {
    if (confirm('Weet je zeker dat je deze factuur wilt verwijderen?')) {
      await deleteInvoice(id)
    }
  }

  const togglePaid = async (invoice: Invoice) => {
    const updated = { ...invoice, paid: !invoice.paid }
    await saveInvoice(updated)
  }

  const handleDownloadPDF = async (invoice: Invoice) => {
    const client = invoice.clientId ? await getClientById(invoice.clientId) : undefined
    if (settings) {
      generateInvoicePDF(invoice, settings, client)
    }
  }

  const handleEmailInvoice = async (invoice: Invoice) => {
    const client = invoice.clientId ? await getClientById(invoice.clientId) : undefined
    const email = client?.email || ''
    const subjectText = encodeURIComponent(`Factuur ${invoice.number} - ${settings?.companyName || 'REMMAC'}`)
    const body = encodeURIComponent(
`Beste ${client?.name || invoice.client},

Hierbij stuur ik u factuur ${invoice.number} voor ${invoice.subject || invoice.description}.

Factuurnummer: ${invoice.number}
Bedrag: €${invoice.total.toFixed(2)}
Vervaldatum: ${invoice.dueDate ? format(new Date(invoice.dueDate), 'd MMMM yyyy', { locale: nl }) : 'n.v.t.'}

Graag het bedrag overmaken naar:
IBAN: ${settings?.iban || ''}
T.n.v.: ${settings?.companyName || ''}
O.v.v.: ${invoice.number}

Met vriendelijke groet,
${settings?.companyName || ''}
${settings?.phone || ''}
${settings?.email || ''}
`)
    window.open(`mailto:${email}?subject=${subjectText}&body=${body}`, '_blank')
  }

  const sortedInvoices = [...invoices].sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  )

  if (loadingInvoices) {
    return <div className="text-center py-8">Laden...</div>
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Inkomsten / Facturen</h1>
        <Button onClick={() => openModal()}>
          <Plus size={18} className="inline mr-1" />
          Nieuwe factuur
        </Button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="text-left p-4 font-medium text-gray-600">Nummer</th>
              <th className="text-left p-4 font-medium text-gray-600">Klant</th>
              <th className="text-left p-4 font-medium text-gray-600">Datum</th>
              <th className="text-right p-4 font-medium text-gray-600">Bedrag</th>
              <th className="text-right p-4 font-medium text-gray-600">BTW</th>
              <th className="text-right p-4 font-medium text-gray-600">Totaal</th>
              <th className="text-center p-4 font-medium text-gray-600">Status</th>
              <th className="text-right p-4 font-medium text-gray-600">Acties</th>
            </tr>
          </thead>
          <tbody>
            {sortedInvoices.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-gray-500">
                  Nog geen facturen. Klik op &quot;Nieuwe factuur&quot; om te beginnen.
                </td>
              </tr>
            ) : (
              sortedInvoices.map(invoice => (
                <tr 
                  key={invoice.id} 
                  className="border-b border-gray-50 hover:bg-gray-50 cursor-pointer"
                  onClick={() => openModal(invoice)}
                >
                  <td className="p-4 font-mono text-sm">{invoice.number}</td>
                  <td className="p-4">{invoice.client}</td>
                  <td className="p-4 text-gray-600">
                    {format(new Date(invoice.date), 'd MMM yyyy', { locale: nl })}
                  </td>
                  <td className="p-4 text-right">{formatCurrency(invoice.amount)}</td>
                  <td className="p-4 text-right text-gray-600">
                    {formatCurrency(invoice.vatAmount)} ({invoice.vatRate}%)
                  </td>
                  <td className="p-4 text-right font-medium">{formatCurrency(invoice.total)}</td>
                  <td className="p-4 text-center" onClick={e => e.stopPropagation()}>
                    <button
                      onClick={() => togglePaid(invoice)}
                      className={`px-3 py-1 rounded-full text-sm font-medium ${
                        invoice.paid 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {invoice.paid ? 'Betaald' : 'Open'}
                    </button>
                  </td>
                  <td className="p-4 text-right" onClick={e => e.stopPropagation()}>
                    <button
                      onClick={() => handleEmailInvoice(invoice)}
                      className="p-2 text-green-600 hover:bg-green-50 rounded"
                      title="Verstuur per e-mail"
                    >
                      <Mail size={18} />
                    </button>
                    <button
                      onClick={() => handleDownloadPDF(invoice)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                      title="Download PDF"
                    >
                      <FileDown size={18} />
                    </button>
                    <button
                      onClick={() => handleDelete(invoice.id)}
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
        title={editingInvoice ? 'Factuur bewerken' : 'Nieuwe factuur'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Klant
            </label>
            {clients.length > 0 ? (
              <select
                required
                value={formData.clientId}
                onChange={e => {
                  const client = clients.find(c => c.id === e.target.value)
                  setFormData({ 
                    ...formData, 
                    clientId: e.target.value,
                    client: client?.name || ''
                  })
                }}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Selecteer klant...</option>
                {clients.map(client => (
                  <option key={client.id} value={client.id}>{client.name}</option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                required
                value={formData.client}
                onChange={e => setFormData({ ...formData, client: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Voeg eerst klanten toe via het Klanten menu"
              />
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Betreft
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
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Datum
            </label>
            <input
              type="date"
              required
              value={formData.date}
              onChange={e => setFormData({ ...formData, date: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Werkzaamheden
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
              <span>{formatCurrency(calculateTotals().amount)}</span>
            </div>
            <div className="flex justify-between text-sm mb-1">
              <span>BTW</span>
              <span>{formatCurrency(calculateTotals().vatAmount)}</span>
            </div>
            <div className="flex justify-between font-bold text-lg border-t border-gray-200 pt-2 mt-2">
              <span>Totaal</span>
              <span>{formatCurrency(calculateTotals().total)}</span>
            </div>
          </div>
          <div className="flex gap-3 pt-4">
            <Button type="submit" className="flex-1">
              {editingInvoice ? 'Opslaan' : 'Toevoegen'}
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
